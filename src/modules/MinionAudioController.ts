import type { ExpressionControllerOutput } from './MinionExpressionController';

export type AudioPipelineState =
  | 'IDLE'
  | 'GENERATING'
  | 'BUFFERING'
  | 'PLAYING'
  | 'COMPLETED'
  | 'BLOCKED'
  | 'ERROR';

export interface MinionSpeechSyncPayload {
  responseText: string;
  expr: ExpressionControllerOutput;
}

export interface MinionAudioControllerEvents {
  onStateChange?: (state: AudioPipelineState, genStatus: string, playStatus: string) => void;
  onSpeakingChange?: (isSpeaking: boolean) => void;
  onMouthOpen?: (level: number) => void;
  onSpokenWordIndex?: (idx: number) => void;
  onPlaybackActivated?: (requestId: number, payload: MinionSpeechSyncPayload) => void;
  onPlaybackBlocked?: (requestId: number) => void;
  onPlaybackCompleted?: (requestId: number) => void;
}

interface ActiveDspChain {
  inputNode: AudioNode;
  analyser: AnalyserNode;
  cleanup: () => void;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function validateWavBytes(audioBase64: string, audioMimeType: string): ArrayBuffer {
  if (!audioBase64 || audioBase64.trim().length < 64) {
    throw new Error('Audio response was empty.');
  }
  const cleanMime = (audioMimeType || 'audio/wav').split(';')[0].trim().toLowerCase();
  if (!cleanMime.startsWith('audio/')) {
    throw new Error(`Unsupported audio MIME type: ${cleanMime}`);
  }
  const buf = base64ToArrayBuffer(audioBase64);
  if (buf.byteLength < 256) {
    throw new Error(`Audio payload too short (${buf.byteLength} bytes).`);
  }
  if (cleanMime === 'audio/wav') {
    const hdr = new Uint8Array(buf, 0, 4);
    const sig = String.fromCharCode(hdr[0], hdr[1], hdr[2], hdr[3]);
    if (sig !== 'RIFF') {
      throw new Error('Returned WAV audio is missing a valid RIFF header.');
    }
  }
  return buf;
}

function decodePcmChunkToBuffer(
  ctx: AudioContext,
  pcmBase64: string,
  sampleRate: number,
  isFirstChunk: boolean
): AudioBuffer | null {
  const rawBuf = base64ToArrayBuffer(pcmBase64);
  const evenByteLen = rawBuf.byteLength - (rawBuf.byteLength % 2);
  if (evenByteLen < 2) return null;

  const view = new DataView(rawBuf, 0, evenByteLen);
  const totalSamples = evenByteLen / 2;
  let startOffset = 0;

  // Trim leading silence on the first chunk so speech & bubble start instantaneously together
  if (isFirstChunk) {
    const maxTrim = Math.min(
      totalSamples - Math.floor(sampleRate * 0.08),
      Math.floor(sampleRate * 0.24)
    );
    if (maxTrim > 0) {
      while (startOffset < maxTrim) {
        const val = Math.abs(view.getInt16(startOffset * 2, true)) / 32768;
        if (val >= 0.008) break;
        startOffset += 1;
      }
    }
  }

  const len = totalSamples - startOffset;
  if (len <= 0) return null;

  const audioBuffer = ctx.createBuffer(1, len, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  const fadeSamples = isFirstChunk ? Math.min(len, Math.floor(sampleRate * 0.006)) : 0;

  for (let i = 0; i < len; i += 1) {
    let s = view.getInt16((startOffset + i) * 2, true) / 32768;
    if (fadeSamples > 0 && i < fadeSamples) {
      s *= i / fadeSamples;
    }
    channelData[i] = s;
  }
  return audioBuffer;
}

interface BlockedReplayBuffer {
  requestId: number;
  payload: MinionSpeechSyncPayload;
  modelLabel: string;
  pcmChunks: Array<{ pcmBase64: string; sampleRate: number }>;
  wavPayload?: { audioBase64: string; audioMimeType: string };
}

export class MinionAudioController {
  private events: MinionAudioControllerEvents;
  private state: AudioPipelineState = 'IDLE';
  private genStatus = 'idle';
  private playStatus = 'idle';

  private activeRequestId = 0;
  private activeAbortController: AbortController | null = null;
  private isMuted = false;

  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private activeChain: ActiveDspChain | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private lastScheduledSource: AudioBufferSourceNode | null = null;
  private nextStartTime = 0;
  private playbackStartCtxTime = 0;
  private totalScheduledDuration = 0;
  private streamEnded = false;
  private playbackActivated = false;
  private blocked = false;
  private chunkCount = 0;
  private chunkQueue: Promise<void> = Promise.resolve();
  private pendingBlockedReplay: BlockedReplayBuffer | null = null;

  private activeAudioEl: HTMLAudioElement | null = null;
  private activeBlobUrl: string | null = null;

  private rafId: number | null = null;
  private guardTimerId: number | null = null;

  constructor(events: MinionAudioControllerEvents = {}) {
    this.events = events;
  }

  updateEvents(events: MinionAudioControllerEvents) {
    this.events = events;
  }

  getState(): AudioPipelineState {
    return this.state;
  }

  getActiveRequestId(): number {
    return this.activeRequestId;
  }

  isCurrent(requestId: number): boolean {
    return requestId === this.activeRequestId;
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.audioCtx.currentTime, 0.015);
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.muted = muted;
    }
    if (this.state === 'PLAYING') {
      this.emitState('PLAYING', this.genStatus, muted ? 'playing (muted)' : 'playing');
    }
  }

  ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      try {
        this.audioCtx = new AudioCtx({ sampleRate: 24000 });
      } catch {
        this.audioCtx = new AudioCtx();
      }
      const gain = this.audioCtx.createGain();
      gain.gain.value = this.isMuted ? 0 : 1;
      gain.connect(this.audioCtx.destination);
      this.masterGain = gain;
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  closeContext() {
    this.cancelAll('IDLE');
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      void this.audioCtx.close().catch(() => {});
    }
    this.audioCtx = null;
    this.masterGain = null;
  }

  private emitState(state: AudioPipelineState, genStatus: string, playStatus: string) {
    this.state = state;
    this.genStatus = genStatus;
    this.playStatus = playStatus;
    this.events.onStateChange?.(state, genStatus, playStatus);
  }

  private clearTimersAndRaf() {
    if (this.guardTimerId !== null) {
      window.clearTimeout(this.guardTimerId);
      this.guardTimerId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Immediately tear down any active WebAudio sources, DSP nodes, pitch shifters,
   * HTML audio elements, blob URLs, timers, and lip-sync animation loops.
   */
  stopPlaybackOnly() {
    this.clearTimersAndRaf();

    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources.clear();
    this.lastScheduledSource = null;
    this.nextStartTime = 0;
    this.playbackStartCtxTime = 0;
    this.totalScheduledDuration = 0;

    if (this.activeChain) {
      this.activeChain.cleanup();
      this.activeChain = null;
    }

    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.onplay = null;
        this.activeAudioEl.onended = null;
        this.activeAudioEl.onerror = null;
        this.activeAudioEl.pause();
        this.activeAudioEl.removeAttribute('src');
        this.activeAudioEl.load();
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }

    if (this.activeBlobUrl) {
      try {
        URL.revokeObjectURL(this.activeBlobUrl);
      } catch {
        // ignore
      }
      this.activeBlobUrl = null;
    }

    this.events.onSpeakingChange?.(false);
    this.events.onMouthOpen?.(0);
    this.events.onSpokenWordIndex?.(-1);
  }

  /**
   * Start a brand-new turn atomically: aborts any pending network/generation request,
   * stops any active voice immediately, assigns a unique requestId, and enters GENERATING.
   */
  beginTurn(): { requestId: number; signal: AbortSignal } {
    this.activeRequestId += 1;
    const requestId = this.activeRequestId;

    if (this.activeAbortController) {
      this.activeAbortController.abort();
    }
    const controller = new AbortController();
    this.activeAbortController = controller;

    this.stopPlaybackOnly();
    this.streamEnded = false;
    this.playbackActivated = false;
    this.blocked = false;
    this.chunkCount = 0;
    this.chunkQueue = Promise.resolve();
    this.pendingBlockedReplay = null;

    this.emitState('GENERATING', 'generating emotion & character acting...', 'idle');
    return { requestId, signal: controller.signal };
  }

  /**
   * Cancel any in-flight generation and stop playback immediately (e.g. companion switch, reset, unmount).
   */
  cancelAll(nextState: AudioPipelineState = 'IDLE') {
    this.activeRequestId += 1;
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    this.stopPlaybackOnly();
    this.streamEnded = false;
    this.playbackActivated = false;
    this.blocked = false;
    this.chunkCount = 0;
    this.chunkQueue = Promise.resolve();
    this.pendingBlockedReplay = null;
    this.emitState(nextState, 'idle', 'idle');
  }

  markBuffering(requestId: number, status = 'preparing voice stream...') {
    if (!this.isCurrent(requestId)) return;
    this.emitState('BUFFERING', status, 'idle');
  }

  markError(requestId: number, message: string) {
    if (!this.isCurrent(requestId)) return;
    this.pendingBlockedReplay = null;
    this.stopPlaybackOnly();
    this.emitState('ERROR', `error: ${message}`, `error: ${message}`);
  }

  private createCharacterAudioChain(
    ctx: AudioContext,
    expr: ExpressionControllerOutput
  ): ActiveDspChain {
    const cv = expr.characterVoice;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = cv.highpassHz;

    const f1 = ctx.createBiquadFilter();
    f1.type = 'peaking';
    f1.frequency.value = cv.formants[0].freq;
    f1.Q.value = cv.formants[0].q;
    f1.gain.value = cv.formants[0].gainDb;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'peaking';
    f2.frequency.value = cv.formants[1].freq;
    f2.Q.value = cv.formants[1].q;
    f2.gain.value = cv.formants[1].gainDb;

    const f3 = ctx.createBiquadFilter();
    f3.type = 'peaking';
    f3.frequency.value = cv.formants[2].freq;
    f3.Q.value = cv.formants[2].q;
    f3.gain.value = cv.formants[2].gainDb;

    const emotionTilt = ctx.createBiquadFilter();
    emotionTilt.type = 'peaking';
    emotionTilt.frequency.value = expr.formantCenterHz;
    emotionTilt.Q.value = 0.75;
    emotionTilt.gain.value = 0.6;

    const silkLp = ctx.createBiquadFilter();
    silkLp.type = 'lowpass';
    silkLp.frequency.value = 8200;
    silkLp.Q.value = 0.55;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 2.2;
    comp.attack.value = 0.008;
    comp.release.value = 0.14;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.35;

    hp.connect(f1);
    f1.connect(f2);
    f2.connect(f3);
    f3.connect(emotionTilt);
    emotionTilt.connect(silkLp);
    silkLp.connect(comp);
    comp.connect(analyser);
    if (this.masterGain) {
      analyser.connect(this.masterGain);
    }

    return {
      inputNode: hp,
      analyser,
      cleanup: () => {
        [hp, f1, f2, f3, emotionTilt, silkLp, comp, analyser].forEach((n) => {
          try {
            n.disconnect();
          } catch {
            // ignore
          }
        });
      },
    };
  }

  private startLiveLipSyncLoop(
    requestId: number,
    ctx: AudioContext,
    analyser: AnalyserNode,
    responseText: string
  ) {
    const words = responseText.trim().split(/\s+/).filter(Boolean);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!this.isCurrent(requestId) || this.state !== 'PLAYING' || !this.activeChain) {
        this.events.onMouthOpen?.(0);
        return;
      }
      analyser.getByteTimeDomainData(dataArray);
      let sumSq = 0;
      for (let i = 0; i < dataArray.length; i += 1) {
        const centered = (dataArray[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / dataArray.length);
      this.events.onMouthOpen?.(Math.min(1, Math.max(0.08, rms * 6.2)));

      if (words.length > 0) {
        const elapsed = Math.max(0, ctx.currentTime - this.playbackStartCtxTime);
        const estTotal = Math.max(0.35, this.totalScheduledDuration);
        const idx = Math.min(words.length - 1, Math.floor((elapsed / estTotal) * words.length));
        this.events.onSpokenWordIndex?.(idx);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private completeTurn(requestId: number) {
    if (!this.isCurrent(requestId)) return;
    if (this.state === 'COMPLETED' || this.state === 'IDLE') return;
    this.stopPlaybackOnly();
    this.emitState('COMPLETED', this.genStatus, 'ended');
    this.events.onPlaybackCompleted?.(requestId);
  }

  private attachStreamCompletionHandlers(requestId: number) {
    if (!this.isCurrent(requestId)) return;
    const ctx = this.audioCtx;
    const lastSrc = this.lastScheduledSource;
    if (!ctx || !lastSrc) return;

    const remainingMs = Math.max(
      180,
      Math.round((this.nextStartTime - ctx.currentTime) * 1000)
    );

    lastSrc.onended = () => {
      if (this.isCurrent(requestId) && this.streamEnded && this.lastScheduledSource === lastSrc) {
        this.completeTurn(requestId);
      }
    };

    if (this.guardTimerId !== null) {
      window.clearTimeout(this.guardTimerId);
    }
    this.guardTimerId = window.setTimeout(() => {
      if (this.isCurrent(requestId) && this.state === 'PLAYING') {
        this.completeTurn(requestId);
      }
    }, remainingMs + 1100);
  }

  /**
   * Enqueue a single streamed 24kHz PCM chunk exclusively for `requestId`.
   * Serialized via `chunkQueue` so concurrent async resumes can never overlap or reorder chunks.
   */
  enqueuePcmChunk(
    requestId: number,
    pcmBase64: string,
    sampleRate: number,
    payload: MinionSpeechSyncPayload,
    modelLabel: string
  ): Promise<'played' | 'blocked' | 'stale'> {
    const task = this.chunkQueue.then(() =>
      this.processPcmChunkSerialized(requestId, pcmBase64, sampleRate, payload, modelLabel)
    );
    this.chunkQueue = task.then(
      () => {},
      () => {}
    );
    return task;
  }

  private async processPcmChunkSerialized(
    requestId: number,
    pcmBase64: string,
    sampleRate: number,
    payload: MinionSpeechSyncPayload,
    modelLabel: string
  ): Promise<'played' | 'blocked' | 'stale'> {
    if (!this.isCurrent(requestId)) return 'stale';

    const ctx = this.ensureAudioGraph();
    if (!ctx) {
      throw new Error('Web Audio API is unavailable in this browser.');
    }

    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
      if (!this.isCurrent(requestId)) return 'stale';
    }

    if (ctx.state !== 'running') {
      if (!this.pendingBlockedReplay || this.pendingBlockedReplay.requestId !== requestId) {
        this.pendingBlockedReplay = {
          requestId,
          payload,
          modelLabel,
          pcmChunks: [],
        };
      }
      this.pendingBlockedReplay.pcmChunks.push({ pcmBase64, sampleRate });

      if (!this.playbackActivated && !this.blocked) {
        this.blocked = true;
        this.emitState('BLOCKED', 'ready (awaiting gesture)', 'blocked (autoplay gesture needed)');
        this.events.onPlaybackBlocked?.(requestId);
      }
      return 'blocked';
    }

    const isFirstChunk = !this.playbackActivated;
    const buf = decodePcmChunkToBuffer(ctx, pcmBase64, sampleRate, isFirstChunk);
    if (!buf) return 'stale';

    if (!this.isCurrent(requestId)) return 'stale';

    if (!this.activeChain) {
      this.activeChain = this.createCharacterAudioChain(ctx, payload.expr);
    }

    const source = ctx.createBufferSource();
    source.buffer = buf;

    const baseRate = Math.max(0.95, Math.min(1.44, payload.expr.pitchFactor));
    source.playbackRate.value = baseRate;
    const startTime = isFirstChunk
      ? ctx.currentTime + 0.035
      : Math.max(ctx.currentTime + 0.004, this.nextStartTime);
    const chunkDur = buf.duration / baseRate;
    this.chunkCount += 1;

    source.connect(this.activeChain.inputNode);

    this.activeSources.add(source);
    this.lastScheduledSource = source;
    this.nextStartTime = startTime + chunkDur;

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.isCurrent(requestId) && this.streamEnded && this.lastScheduledSource === source) {
        this.completeTurn(requestId);
      }
    };

    if (isFirstChunk) {
      this.playbackActivated = true;
      this.blocked = false;
      this.pendingBlockedReplay = null;
      this.playbackStartCtxTime = startTime;
      this.totalScheduledDuration = chunkDur;
      this.emitState(
        'PLAYING',
        `streaming (${modelLabel})`,
        this.isMuted ? 'playing (muted)' : 'playing'
      );
      this.events.onSpeakingChange?.(true);
      this.events.onPlaybackActivated?.(requestId, payload);
      this.startLiveLipSyncLoop(requestId, ctx, this.activeChain.analyser, payload.responseText);
    } else {
      this.totalScheduledDuration = Math.max(
        this.totalScheduledDuration,
        this.nextStartTime - this.playbackStartCtxTime
      );
    }

    if (!this.isCurrent(requestId)) {
      this.activeSources.delete(source);
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      return 'stale';
    }

    source.start(startTime);
    if (this.streamEnded) {
      this.attachStreamCompletionHandlers(requestId);
    }
    return 'played';
  }

  markStreamDone(requestId: number, modelLabel: string, totalBytesOrLabel: number | string) {
    if (!this.isCurrent(requestId)) return;
    this.streamEnded = true;
    void this.chunkQueue.then(() => {
      if (!this.isCurrent(requestId)) return;
      if (this.playbackActivated) {
        this.emitState(
          this.state,
          `ready (${modelLabel}, ${totalBytesOrLabel})`,
          this.playStatus
        );
        this.attachStreamCompletionHandlers(requestId);
      }
    });
  }

  hasPlaybackActivated(): boolean {
    return this.playbackActivated;
  }

  wasBlocked(): boolean {
    return this.blocked;
  }

  hasActiveSources(): boolean {
    return this.activeSources.size > 0;
  }

  async replayBlocked(): Promise<'played' | 'blocked' | 'none'> {
    const pending = this.pendingBlockedReplay;
    if (!pending || !this.isCurrent(pending.requestId)) {
      return 'none';
    }
    // Consume synchronously before awaiting ctx.resume() so rapid double-clicks cannot replay twice
    this.pendingBlockedReplay = null;
    this.blocked = false;
    this.playbackActivated = false;
    this.chunkCount = 0;

    const ctx = this.ensureAudioGraph();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
      if (!this.isCurrent(pending.requestId)) return 'none';
    }

    if (pending.wavPayload) {
      const res = await this.playUnaryWav(
        pending.requestId,
        pending.wavPayload.audioBase64,
        pending.wavPayload.audioMimeType,
        pending.payload,
        pending.modelLabel
      );
      return res === 'blocked' ? 'blocked' : 'played';
    }

    if (pending.pcmChunks.length > 0) {
      const wasEnded = this.streamEnded;
      this.streamEnded = false;
      this.stopPlaybackOnly();
      let anyBlocked = false;
      for (const ch of pending.pcmChunks) {
        const res = await this.enqueuePcmChunk(
          pending.requestId,
          ch.pcmBase64,
          ch.sampleRate,
          pending.payload,
          pending.modelLabel
        );
        if (res === 'blocked') {
          anyBlocked = true;
          break;
        }
      }
      if (!anyBlocked && wasEnded) {
        this.markStreamDone(pending.requestId, pending.modelLabel, 'replayed');
      }
      return anyBlocked ? 'blocked' : 'played';
    }

    return 'none';
  }

  /**
   * Play a complete unary WAV payload exclusively for `requestId`.
   */
  async playUnaryWav(
    requestId: number,
    audioBase64: string,
    audioMimeType: string,
    payload: MinionSpeechSyncPayload,
    modelLabel: string
  ): Promise<'played' | 'blocked' | 'stale'> {
    if (!this.isCurrent(requestId)) return 'stale';

    const rawBuf = validateWavBytes(audioBase64, audioMimeType);
    this.stopPlaybackOnly();
    if (!this.isCurrent(requestId)) return 'stale';

    const ctx = this.ensureAudioGraph();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
      if (!this.isCurrent(requestId)) return 'stale';
    }

    if (ctx && this.masterGain && ctx.state === 'running') {
      try {
        const decoded = await ctx.decodeAudioData(rawBuf.slice(0));
        if (!this.isCurrent(requestId)) return 'stale';
        if (!decoded || decoded.length === 0 || decoded.duration <= 0.05) {
          throw new Error('Decoded audio buffer was empty.');
        }

        const chain = this.createCharacterAudioChain(ctx, payload.expr);
        this.activeChain = chain;

        const source = ctx.createBufferSource();
        source.buffer = decoded;
        const baseRate = Math.max(0.95, Math.min(1.44, payload.expr.pitchFactor));
        source.playbackRate.value = baseRate;
        const startTime = ctx.currentTime + 0.015;
        const dur = Math.max(0.35, decoded.duration / baseRate);

        source.connect(chain.inputNode);
        this.activeSources.add(source);
        this.lastScheduledSource = source;
        this.playbackActivated = true;
        this.blocked = false;
        this.pendingBlockedReplay = null;
        this.streamEnded = true;
        this.playbackStartCtxTime = startTime;
        this.totalScheduledDuration = dur;

        this.emitState(
          'PLAYING',
          `ready (${modelLabel}, wav)`,
          this.isMuted ? 'playing (muted)' : 'playing'
        );
        this.events.onSpeakingChange?.(true);
        this.events.onPlaybackActivated?.(requestId, payload);
        this.startLiveLipSyncLoop(requestId, ctx, chain.analyser, payload.responseText);

        await new Promise<void>((resolve) => {
          let finished = false;
          const done = () => {
            if (finished) return;
            finished = true;
            this.completeTurn(requestId);
            resolve();
          };
          source.onended = done;
          this.guardTimerId = window.setTimeout(done, Math.round(dur * 1000) + 900);
          source.start(startTime);
        });
        return 'played';
      } catch (err) {
        if (!this.isCurrent(requestId)) return 'stale';
        console.warn('[MinionAudioController] WebAudio decode failed, using HTMLAudio:', err);
      }
    }

    // Fallback to HTML5 <audio> element
    const cleanMime = (audioMimeType || 'audio/wav').split(';')[0].trim() || 'audio/wav';
    const blob = new Blob([rawBuf], { type: cleanMime });
    const blobUrl = URL.createObjectURL(blob);
    this.activeBlobUrl = blobUrl;

    try {
      await new Promise<void>((resolve, reject) => {
        if (!this.isCurrent(requestId)) {
          resolve();
          return;
        }
        const audio = new Audio(blobUrl);
        audio.muted = this.isMuted;
        audio.preload = 'auto';
        this.activeAudioEl = audio;

        let settled = false;
        const startedAt = performance.now();
        const words = payload.responseText.trim().split(/\s+/).filter(Boolean);

        const animateMouth = () => {
          if (!this.isCurrent(requestId) || this.state !== 'PLAYING' || this.activeAudioEl !== audio) {
            this.events.onMouthOpen?.(0);
            return;
          }
          const elapsedSec = (performance.now() - startedAt) / 1000;
          this.events.onMouthOpen?.(Math.abs(Math.sin(elapsedSec * 14)) * 0.6 + 0.18);
          const estDur =
            Number.isFinite(audio.duration) && audio.duration > 0.2
              ? audio.duration
              : Math.max(1.2, words.length * 0.35);
          if (words.length > 0) {
            this.events.onSpokenWordIndex?.(
              Math.min(words.length - 1, Math.floor((elapsedSec / estDur) * words.length))
            );
          }
          this.rafId = requestAnimationFrame(animateMouth);
        };

        audio.onplay = () => {
          if (!this.isCurrent(requestId)) {
            audio.pause();
            return;
          }
          this.playbackActivated = true;
          this.blocked = false;
          this.pendingBlockedReplay = null;
          this.streamEnded = true;
          this.emitState(
            'PLAYING',
            `ready (${modelLabel}, wav)`,
            this.isMuted ? 'playing (muted)' : 'playing'
          );
          this.events.onSpeakingChange?.(true);
          this.events.onPlaybackActivated?.(requestId, payload);
          this.rafId = requestAnimationFrame(animateMouth);
        };

        audio.onended = () => {
          if (settled) return;
          settled = true;
          this.completeTurn(requestId);
          resolve();
        };

        audio.onerror = () => {
          if (settled) return;
          settled = true;
          reject(new Error('Audio element could not decode returned WAV audio.'));
        };

        this.guardTimerId = window.setTimeout(() => {
          if (!settled && this.isCurrent(requestId)) {
            settled = true;
            this.completeTurn(requestId);
            resolve();
          }
        }, 14000);

        void audio.play().catch((playErr) => {
          if (settled) return;
          settled = true;
          reject(playErr);
        });
      });
      return 'played';
    } catch (playErr) {
      const playName = playErr instanceof DOMException ? playErr.name : '';
      if (playName === 'NotAllowedError') {
        this.blocked = true;
        this.pendingBlockedReplay = {
          requestId,
          payload,
          modelLabel,
          pcmChunks: [],
          wavPayload: { audioBase64, audioMimeType },
        };
        this.stopPlaybackOnly();
        this.emitState('BLOCKED', 'ready (awaiting gesture)', 'blocked (autoplay gesture needed)');
        this.events.onPlaybackBlocked?.(requestId);
        return 'blocked';
      }
      throw playErr;
    }
  }
}
