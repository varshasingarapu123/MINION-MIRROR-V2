import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TalkingMinionRig } from './TalkingMinionRig';
import { BananaIllustration } from './MinionDecorations';
import {
  normalizeEmotion,
  resolveExpressionState,
  type MinionAnimationKey,
  type MinionEmotion,
} from '../modules/MinionExpressionController';
import {
  MinionAudioController,
  type AudioPipelineState,
  type MinionSpeechSyncPayload,
} from '../modules/MinionAudioController';

const BOB_NAME = 'Bob' as const;

const EMOTION_BACKDROP: Record<MinionEmotion, string> = {
  happy: 'from-[#FFD900]/75 via-[#FEF08A] to-[#F9B900]/35',
  excited: 'from-[#FFD900]/85 via-[#FEF08A] to-[#22C55E]/25',
  sad: 'from-[#93C5FD]/45 via-[#EFF6FF] to-[#1769AA]/25',
  angry: 'from-[#FCA5A5]/55 via-[#FEE2E2] to-[#DC2626]/30',
  funny: 'from-[#FFD900]/70 via-[#FEF9C3] to-[#F59E0B]/30',
  surprised: 'from-[#FCA5A5]/50 via-[#FFF7D6] to-[#EF4444]/25',
  confused: 'from-[#DDD6FE]/45 via-[#FFF7D6] to-[#2469A0]/20',
  curious: 'from-[#BAE6FD]/50 via-[#FFF7D6] to-[#1769AA]/20',
  scared: 'from-[#CBD5E1]/60 via-[#F1F5F9] to-[#475569]/25',
  neutral: 'from-[#FFD900]/40 via-[#FFF7D6] to-[#2469A0]/15',
};

type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unknown';

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) || '';
}

async function queryMicPermissionState(): Promise<MicPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    return status.state as MicPermissionState;
  } catch {
    return 'unknown';
  }
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '');
  }
  return `minion_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio clip.'));
    reader.readAsDataURL(blob);
  });
}

async function encodeCapturedBlobToWav16k(
  blob: Blob,
  fallbackMime: string,
  decodeCtx: AudioContext | null
): Promise<{ audioBase64: string; audioMimeType: string }> {
  try {
    if (decodeCtx && typeof OfflineAudioContext !== 'undefined') {
      const arrBuf = await blob.arrayBuffer();
      const decoded = await decodeCtx.decodeAudioData(arrBuf.slice(0));
      const targetRate = 16000;
      const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
      const offline = new OfflineAudioContext(1, frameCount, targetRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      const samples = rendered.getChannelData(0);
      const wavBuf = new ArrayBuffer(44 + samples.length * 2);
      const view = new DataView(wavBuf);
      const writeAscii = (offset: number, s: string) => {
        for (let i = 0; i < s.length; i += 1) view.setUint8(offset + i, s.charCodeAt(i));
      };
      writeAscii(0, 'RIFF');
      view.setUint32(4, 36 + samples.length * 2, true);
      writeAscii(8, 'WAVE');
      writeAscii(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, targetRate, true);
      view.setUint32(28, targetRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeAscii(36, 'data');
      view.setUint32(40, samples.length * 2, true);
      let offset = 44;
      for (let i = 0; i < samples.length; i += 1) {
        const clamped = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
        offset += 2;
      }
      const bytes = new Uint8Array(wavBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return {
        audioBase64: window.btoa(binary),
        audioMimeType: 'audio/wav',
      };
    }
  } catch (err) {
    console.warn('[TalkingMinion][Mic] WAV resample skipped, using original format:', err);
  }
  const audioBase64 = await blobToBase64(blob);
  return { audioBase64, audioMimeType: fallbackMime };
}

function checkIsDeveloperDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const flag = params.get('debug');
  return flag === '1' || flag === 'true' || flag === 'minion';
}

export const TalkToBobSection: React.FC = () => {
  // Unified expression & response state driven by Central Expression Controller (Bob only)
  const [emotion, setEmotion] = useState<MinionEmotion>('neutral');
  const [confidence, setConfidence] = useState<number>(1.0);
  const [requestedAnim, setRequestedAnim] = useState<MinionAnimationKey>('relaxed_idle');
  const [vocalDelivery, setVocalDelivery] = useState<string>(
    'High-pitched, energetic playful cartoon mascot greeting'
  );
  const [pitchFactor, setPitchFactor] = useState<number>(1.36);
  const [reactionBurstActive, setReactionBurstActive] = useState<boolean>(false);

  const [speechBubbleText, setSpeechBubbleText] = useState<string>('Bello!');
  const [textInput, setTextInput] = useState<string>('');

  const [micActive, setMicActive] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [mouthOpen, setMouthOpen] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('unknown');
  const [statusNotice, setStatusNotice] = useState<string>('');

  // Developer-only diagnostic fields (rendered ONLY when ?debug=1)
  const isDevDebug = useMemo(() => checkIsDeveloperDebugMode(), []);
  const [audioPhase, setAudioPhase] = useState<AudioPipelineState>('IDLE');
  const [audioGenStatus, setAudioGenStatus] = useState<string>('idle');
  const [audioPlayStatus, setAudioPlayStatus] = useState<string>('idle');
  const [lastTtsScript, setLastTtsScript] = useState<string>('');
  const [spokenWordIndex, setSpokenWordIndex] = useState<number>(-1);
  const [hasBlockedAudio, setHasBlockedAudio] = useState<boolean>(false);

  const sessionIdRef = useRef<string>(createSessionId());

  const micActiveRef = useRef<boolean>(false);
  const isListeningRef = useRef<boolean>(false);
  const isThinkingRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const speechDisabledRef = useRef<boolean>(false);
  const permissionStateRef = useRef<MicPermissionState>(permissionState);
  micActiveRef.current = micActive;
  isListeningRef.current = isListening;
  isThinkingRef.current = isThinking;
  isSpeakingRef.current = isSpeaking;
  permissionStateRef.current = permissionState;

  const audioControllerRef = useRef<MinionAudioController | null>(null);
  const rearmTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);

  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micRafRef = useRef<number | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const vadRafRef = useRef<number | null>(null);
  const discardRecordingRef = useRef<boolean>(false);
  const lastTextSubmitRef = useRef<{ text: string; atMs: number }>({ text: '', atMs: 0 });

  // Central Expression Controller resolves facial rig, body animation, & Bob's vocal shaping
  const expression = useMemo(
    () =>
      resolveExpressionState({
        minionName: BOB_NAME,
        emotion,
        confidence,
        animation: requestedAnim,
        vocalDelivery,
        pitchFactor,
        isThinking,
        isListening,
        isSpeaking,
        reactionBurstActive,
      }),
    [
      emotion,
      confidence,
      requestedAnim,
      vocalDelivery,
      pitchFactor,
      isThinking,
      isListening,
      isSpeaking,
      reactionBurstActive,
    ]
  );

  // Passive read-only permission observer (never prompts before user click)
  useEffect(() => {
    let active = true;
    let statusObj: PermissionStatus | null = null;
    let onPermChange: (() => void) | null = null;

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          if (!active) return;
          statusObj = status;
          const initialState = status.state as MicPermissionState;
          console.info('[TalkingMinion][Mic] Initial browser permission state:', initialState);
          setPermissionState(initialState);
          permissionStateRef.current = initialState;

          onPermChange = () => {
            const next = status.state as MicPermissionState;
            console.info('[TalkingMinion][Mic] Permission state changed:', next);
            setPermissionState(next);
            permissionStateRef.current = next;
            if (next === 'granted') {
              setStatusNotice('');
            }
          };
          status.addEventListener('change', onPermChange);
        })
        .catch((err) => {
          console.info('[TalkingMinion][Mic] Permissions API query unsupported:', err);
        });
    }

    return () => {
      active = false;
      if (statusObj && onPermChange) {
        statusObj.removeEventListener('change', onPermChange);
      }
    };
  }, []);

  const ensureMicAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!micAudioCtxRef.current || micAudioCtxRef.current.state === 'closed') {
      micAudioCtxRef.current = new AudioCtx();
    }
    if (micAudioCtxRef.current.state === 'suspended') {
      void micAudioCtxRef.current.resume().catch(() => {});
    }
    return micAudioCtxRef.current;
  }, []);

  const getAudioController = useCallback((): MinionAudioController => {
    if (!audioControllerRef.current) {
      audioControllerRef.current = new MinionAudioController();
    }
    return audioControllerRef.current;
  }, []);

  const stopActiveCaptureSession = useCallback((discard = true) => {
    if (rearmTimerRef.current !== null) {
      window.clearTimeout(rearmTimerRef.current);
      rearmTimerRef.current = null;
    }
    if (vadRafRef.current !== null) {
      cancelAnimationFrame(vadRafRef.current);
      vadRafRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      discardRecordingRef.current = discard;
      try {
        if (discard) {
          mediaRecorderRef.current.ondataavailable = null;
          mediaRecorderRef.current.onstop = null;
        }
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      if (discard) {
        mediaRecorderRef.current = null;
      }
    }
    setIsListening(false);
    isListeningRef.current = false;
  }, []);

  const stopMicHardware = useCallback(() => {
    stopActiveCaptureSession(true);

    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      micSourceRef.current = null;
    }
    if (micAnalyserRef.current) {
      try {
        micAnalyserRef.current.disconnect();
      } catch {
        // ignore
      }
      micAnalyserRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => {
        t.stop();
      });
      micStreamRef.current = null;
    }
    setMicLevel(0);
  }, [stopActiveCaptureSession]);

  useEffect(() => {
    return () => {
      micActiveRef.current = false;
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      stopMicHardware();
      audioControllerRef.current?.closeContext();
      if (micAudioCtxRef.current && micAudioCtxRef.current.state !== 'closed') {
        void micAudioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopMicHardware]);

  // Synchronize mute state immediately through central playback controller
  useEffect(() => {
    getAudioController().setMuted(isMuted);
  }, [getAudioController, isMuted]);

  const startMicMeter = useCallback(
    (stream: MediaStream) => {
      const ctx = ensureMicAudioContext();
      if (!ctx) return;

      if (micRafRef.current !== null) {
        cancelAnimationFrame(micRafRef.current);
        micRafRef.current = null;
      }
      if (micSourceRef.current) {
        try {
          micSourceRef.current.disconnect();
        } catch {
          // ignore
        }
      }

      try {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.35;
        source.connect(analyser);
        micSourceRef.current = source;
        micAnalyserRef.current = analyser;

        const buf = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          if (!micAnalyserRef.current || !micStreamRef.current?.active) {
            setMicLevel(0);
            return;
          }
          micAnalyserRef.current.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i += 1) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / buf.length);
          setMicLevel(Math.min(1, rms * 6.5));
          micRafRef.current = requestAnimationFrame(tickMeter);
        };
        micRafRef.current = requestAnimationFrame(tickMeter);
      } catch (err) {
        console.warn('[TalkingMinion][Mic] Mic analyser setup failed:', err);
      }
    },
    [ensureMicAudioContext]
  );

  const armListeningRef = useRef<() => void>(() => {});

  const scheduleReactionReset = useCallback(() => {
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
    }
    reactionTimerRef.current = window.setTimeout(() => {
      setReactionBurstActive(false);
    }, 1800);
  }, []);

  const rearmMicIfActive = useCallback(() => {
    if (!micActiveRef.current) return;
    if (rearmTimerRef.current !== null) {
      window.clearTimeout(rearmTimerRef.current);
    }
    rearmTimerRef.current = window.setTimeout(() => {
      rearmTimerRef.current = null;
      if (micActiveRef.current && !isThinkingRef.current && !isSpeakingRef.current) {
        armListeningRef.current();
      }
    }, 750);
  }, []);

  // Keep central controller event handlers synchronized with React state setters
  getAudioController().updateEvents({
    onStateChange: (nextState, genStatus, playStatus) => {
      setAudioPhase(nextState);
      setAudioGenStatus(genStatus);
      setAudioPlayStatus(playStatus);
    },
    onSpeakingChange: (speaking) => {
      setIsSpeaking(speaking);
      isSpeakingRef.current = speaking;
    },
    onMouthOpen: (level) => {
      setMouthOpen(level);
    },
    onSpokenWordIndex: (idx) => {
      setSpokenWordIndex(idx);
    },
    onPlaybackActivated: () => {
      setHasBlockedAudio(false);
      setStatusNotice('');
      setSpokenWordIndex(0);
    },
    onPlaybackBlocked: (reqId) => {
      if (!getAudioController().isCurrent(reqId)) return;
      setHasBlockedAudio(true);
      setIsThinking(false);
      isThinkingRef.current = false;
      setStatusNotice(
        `Browser paused autoplay — tap "Play ${BOB_NAME}'s Voice" below!`
      );
    },
    onPlaybackCompleted: (reqId) => {
      if (!getAudioController().isCurrent(reqId)) return;
      scheduleReactionReset();
      rearmMicIfActive();
    },
  });

  /**
   * Unified streaming turn pipeline managed by MinionAudioController:
   * GENERATING (AI emotion + reply)
   * -> Plan arrives: clear "Thinking..." IMMEDIATELY, trigger facial reaction + bubble, enter BUFFERING
   * -> First audio chunk arrives: enter PLAYING with live RMS lip-sync & word highlighting
   * -> COMPLETED (or explicit BLOCKED / ERROR state). Never allows overlapping audio.
   */
  const runMinionTurn = useCallback(
    async (payload: {
      transcript?: string;
      audioBase64?: string;
      audioMimeType?: string;
    }) => {
      const controller = getAudioController();
      const { requestId, signal } = controller.beginTurn();

      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      stopActiveCaptureSession(true);
      setHasBlockedAudio(false);
      setStatusNotice('');
      setIsThinking(true);
      isThinkingRef.current = true;

      let speechPayload: MinionSpeechSyncPayload | null = null;
      let streamModelUsed = 'gemini-3.8-live';

      const turnTimer = window.setTimeout(() => {
        if (controller.isCurrent(requestId)) {
          controller.cancelAll('ERROR');
        }
      }, 28000);

      try {
        const resp = await fetch('/api/minion-turn-stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            minionName: BOB_NAME,
            ...payload,
          }),
        });

        if (!resp.ok || !resp.body) {
          const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `Turn stream failed (${resp.status}).`);
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let lineBuffer = '';

        const processNdjsonLine = async (line: string) => {
          const trimmed = line.trim();
          if (!trimmed || !controller.isCurrent(requestId)) return;
          const ev = JSON.parse(trimmed) as {
            type?: string;
            emotion?: string;
            confidence?: number;
            response_text?: string;
            tts_script?: string;
            vocal_delivery?: string;
            animation?: string;
            pitch_factor?: number;
            pcmBase64?: string;
            sampleRate?: number;
            audioBase64?: string;
            audioMimeType?: string;
            ttsModel?: string;
            totalBytes?: number;
            error?: string;
          };

          if (ev.type === 'plan' && ev.response_text) {
            const nextEmotion = normalizeEmotion(ev.emotion);
            const nextConfidence = typeof ev.confidence === 'number' ? ev.confidence : 0.85;
            const nextDisplayText = ev.response_text.trim();
            const nextTtsScript = (ev.tts_script || nextDisplayText).trim();
            const nextVocalDelivery =
              ev.vocal_delivery?.trim() || 'Expressive animated Minion speech';
            const nextAnim = (ev.animation as MinionAnimationKey) || 'big_smile_bounce';
            const nextPitch = typeof ev.pitch_factor === 'number' ? ev.pitch_factor : 1.18;

            const resolvedExpr = resolveExpressionState({
              minionName: BOB_NAME,
              emotion: nextEmotion,
              confidence: nextConfidence,
              animation: nextAnim,
              vocalDelivery: nextVocalDelivery,
              pitchFactor: nextPitch,
              isThinking: false,
              isListening: false,
              isSpeaking: false,
              reactionBurstActive: true,
            });

            speechPayload = {
              responseText: nextDisplayText,
              expr: resolvedExpr,
            };

            // Clear Thinking IMMEDIATELY once emotion + text plan arrives, react face, show bubble
            setIsThinking(false);
            isThinkingRef.current = false;
            setEmotion(resolvedExpr.emotion);
            setConfidence(resolvedExpr.confidence);
            setRequestedAnim(resolvedExpr.animation);
            setVocalDelivery(resolvedExpr.vocalDelivery);
            setPitchFactor(resolvedExpr.pitchFactor);
            setLastTtsScript(nextTtsScript);
            setReactionBurstActive(true);
            setSpeechBubbleText(nextDisplayText);
            setSpokenWordIndex(-1);

            if (resolvedExpr.emotion === 'excited') {
              const prefersReduced =
                typeof window !== 'undefined' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              if (!prefersReduced) {
                try {
                  confetti({
                    particleCount: 42,
                    spread: 68,
                    origin: { y: 0.55 },
                    colors: ['#FFD900', '#1769AA', '#22C55E', '#FFFDF3'],
                  });
                } catch {
                  // ignore
                }
              }
            }

            controller.markBuffering(requestId, 'preparing character voice...');
          } else if (ev.type === 'audio_chunk' && ev.pcmBase64 && speechPayload) {
            await controller.enqueuePcmChunk(
              requestId,
              ev.pcmBase64,
              ev.sampleRate || 24000,
              speechPayload,
              streamModelUsed
            );
          } else if (ev.type === 'audio_wav' && ev.audioBase64 && speechPayload) {
            streamModelUsed = ev.ttsModel || streamModelUsed;
            await controller.playUnaryWav(
              requestId,
              ev.audioBase64,
              ev.audioMimeType || 'audio/wav',
              speechPayload,
              streamModelUsed
            );
          } else if (ev.type === 'done') {
            streamModelUsed = ev.ttsModel || streamModelUsed;
            controller.markStreamDone(requestId, streamModelUsed, ev.totalBytes || 'wav');
          } else if (ev.type === 'error') {
            throw new Error(ev.error || 'Voice stream failed.');
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (!controller.isCurrent(requestId)) {
            void reader.cancel().catch(() => {});
            return;
          }
          if (value) {
            lineBuffer += decoder.decode(value, { stream: true });
            let nlIdx = lineBuffer.indexOf('\n');
            while (nlIdx >= 0) {
              const line = lineBuffer.slice(0, nlIdx);
              lineBuffer = lineBuffer.slice(nlIdx + 1);
              await processNdjsonLine(line);
              if (!controller.isCurrent(requestId)) {
                void reader.cancel().catch(() => {});
                return;
              }
              nlIdx = lineBuffer.indexOf('\n');
            }
          }
          if (done) {
            if (lineBuffer.trim()) {
              await processNdjsonLine(lineBuffer);
            }
            break;
          }
        }

        if (!controller.isCurrent(requestId)) return;
        if (
          !controller.hasPlaybackActivated() &&
          !controller.wasBlocked() &&
          !controller.hasActiveSources()
        ) {
          throw new Error('No playable audio was received from the voice stream.');
        }
      } catch (err) {
        if (!controller.isCurrent(requestId)) {
          // Superseded by a newer turn, companion switch, or reset — ignore silently
          return;
        }
        const isAbort = err instanceof DOMException && err.name === 'AbortError';
        const message = isAbort
          ? 'Bob took too long to respond — please try again!'
          : err instanceof Error
          ? err.message
          : "Could not reach Bob's voice engine.";
        console.error('[TalkToBob][TurnStream] Failed:', message);

        setIsThinking(false);
        isThinkingRef.current = false;
        setEmotion('confused');
        setConfidence(0);
        setRequestedAnim('head_tilt_puzzled');
        setVocalDelivery('Puzzled pause (upstream error)');
        setReactionBurstActive(true);
        setSpeechBubbleText('Huh?! Papoy... bello?');
        setStatusNotice(message);
        controller.markError(requestId, message);
        scheduleReactionReset();
        rearmMicIfActive();
      } finally {
        window.clearTimeout(turnTimer);
      }
    },
    [getAudioController, rearmMicIfActive, scheduleReactionReset, stopActiveCaptureSession]
  );

  const armMediaStreamRecorder = useCallback(() => {
    const stream = micStreamRef.current;
    if (!micActiveRef.current || isThinkingRef.current || isSpeakingRef.current) {
      return;
    }
    if (!stream || !stream.active || stream.getAudioTracks().length === 0) {
      micActiveRef.current = false;
      setMicActive(false);
      setIsListening(false);
      isListeningRef.current = false;
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setStatusNotice('Audio recording is not supported in this browser.');
      micActiveRef.current = false;
      setMicActive(false);
      stopMicHardware();
      return;
    }

    stopActiveCaptureSession(true);

    try {
      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recordedChunksRef.current = [];
      discardRecordingRef.current = false;

      let hasSpoken = false;
      let speechDurationMs = 0;
      let lastSpeechMs = 0;
      let onstopHandled = false;
      const startedAtMs = performance.now();
      let lastFrameMs = startedAtMs;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = (ev) => {
        console.error('[TalkingMinion][MediaRecorder] Error:', ev);
      };

      recorder.onstop = () => {
        if (onstopHandled) return;
        onstopHandled = true;
        if (vadRafRef.current !== null) {
          cancelAnimationFrame(vadRafRef.current);
          vadRafRef.current = null;
        }
        const shouldDiscard = discardRecordingRef.current;
        const chunks = recordedChunksRef.current.slice();
        recordedChunksRef.current = [];
        mediaRecorderRef.current = null;

        if (shouldDiscard || !hasSpoken || chunks.length === 0) {
          if (micActiveRef.current && !isThinkingRef.current && !isSpeakingRef.current) {
            window.setTimeout(() => armListeningRef.current(), 200);
          }
          return;
        }

        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalMime });
        if (blob.size < 800) {
          if (micActiveRef.current && !isThinkingRef.current && !isSpeakingRef.current) {
            window.setTimeout(() => armListeningRef.current(), 200);
          }
          return;
        }

        console.info('[TalkingMinion][MediaRecorder] Captured utterance:', {
          bytes: blob.size,
          mimeType: finalMime,
          speechDurationMs: Math.round(speechDurationMs),
        });

        void encodeCapturedBlobToWav16k(blob, finalMime, ensureMicAudioContext())
          .then(({ audioBase64, audioMimeType }) =>
            runMinionTurn({ audioBase64, audioMimeType })
          )
          .catch((err) => {
            console.error('[TalkingMinion][MediaRecorder] Encode failed:', err);
          });
      };

      recorder.start(250);
      setIsListening(true);
      isListeningRef.current = true;
      console.info('[TalkingMinion][Mic] Direct MediaStream recorder listening (VAD active)');

      const buf = micAnalyserRef.current
        ? new Uint8Array(micAnalyserRef.current.frequencyBinCount)
        : null;

      const monitorVad = () => {
        if (
          !micActiveRef.current ||
          !isListeningRef.current ||
          mediaRecorderRef.current !== recorder ||
          recorder.state !== 'recording'
        ) {
          return;
        }

        const now = performance.now();
        const dt = now - lastFrameMs;
        lastFrameMs = now;

        let rms = 0;
        if (micAnalyserRef.current && buf) {
          micAnalyserRef.current.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i += 1) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          rms = Math.sqrt(sum / buf.length);
        }

        if (rms > 0.028) {
          if (!hasSpoken) {
            hasSpoken = true;
          }
          speechDurationMs += dt;
          lastSpeechMs = now;
        }

        if (hasSpoken && speechDurationMs >= 260 && now - lastSpeechMs >= 1000) {
          discardRecordingRef.current = false;
          recorder.stop();
          return;
        }

        if (hasSpoken && now - startedAtMs >= 10000) {
          discardRecordingRef.current = false;
          recorder.stop();
          return;
        }

        if (!hasSpoken && now - startedAtMs >= 8000) {
          discardRecordingRef.current = true;
          recorder.stop();
          return;
        }

        vadRafRef.current = requestAnimationFrame(monitorVad);
      };

      vadRafRef.current = requestAnimationFrame(monitorVad);
    } catch (err) {
      console.error('[TalkingMinion][MediaRecorder] Start failed:', err);
      setIsListening(false);
      isListeningRef.current = false;
      setStatusNotice('Could not start microphone recording in this browser.');
    }
  }, [ensureMicAudioContext, runMinionTurn, stopActiveCaptureSession, stopMicHardware]);

  const armSpeechRecognition = useCallback(() => {
    if (!micActiveRef.current || isThinkingRef.current || isSpeakingRef.current) {
      return;
    }

    const stream = micStreamRef.current;
    if (!stream || !stream.active) {
      console.error('[TalkingMinion][Mic] No active microphone stream available');
      return;
    }

    setIsListening(true);
    isListeningRef.current = true;

    if (typeof MediaRecorder !== 'undefined') {
      speechDisabledRef.current = true;
      armMediaStreamRecorder();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || speechDisabledRef.current) {
      armMediaStreamRecorder();
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim() || '';
        setIsListening(false);
        isListeningRef.current = false;
        if (spoken) {
          void runMinionTurn({ transcript: spoken });
        } else if (micActiveRef.current && !isThinkingRef.current && !isSpeakingRef.current) {
          window.setTimeout(() => armListeningRef.current(), 250);
        }
      };

      rec.onerror = (event) => {
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed' ||
          event.error === 'audio-capture' ||
          event.error === 'network' ||
          event.error === 'language-not-supported'
        ) {
          speechDisabledRef.current = true;
          recognitionRef.current = null;
          if (micStreamRef.current?.active || permissionStateRef.current === 'granted') {
            setStatusNotice('');
            armMediaStreamRecorder();
          }
          return;
        }
        if (
          (event.error === 'no-speech' || event.error === 'aborted') &&
          micActiveRef.current &&
          !isThinkingRef.current &&
          !isSpeakingRef.current
        ) {
          window.setTimeout(() => armListeningRef.current(), 280);
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (
          micActiveRef.current &&
          !isThinkingRef.current &&
          !isSpeakingRef.current &&
          !speechDisabledRef.current
        ) {
          window.setTimeout(() => armListeningRef.current(), 250);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      speechDisabledRef.current = true;
      armMediaStreamRecorder();
    }
  }, [armMediaStreamRecorder, runMinionTurn]);

  armListeningRef.current = armSpeechRecognition;

  const handleToggleMicrophone = async () => {
    const outCtx = getAudioController().ensureAudioGraph();
    ensureMicAudioContext();
    setStatusNotice('');

    if (micActiveRef.current) {
      console.info('[TalkingMinion][Mic] User stopped microphone');
      const rec = mediaRecorderRef.current;
      if (rec && rec.state === 'recording' && recordedChunksRef.current.length > 0) {
        micActiveRef.current = false;
        setMicActive(false);
        setIsListening(false);
        isListeningRef.current = false;
        discardRecordingRef.current = false;
        rec.stop();
        window.setTimeout(() => {
          if (!micActiveRef.current && !isThinkingRef.current) stopMicHardware();
        }, 350);
        return;
      }

      micActiveRef.current = false;
      setMicActive(false);
      stopMicHardware();
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setStatusNotice('Microphone access requires HTTPS or localhost.');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatusNotice('This browser does not support microphone audio input.');
      return;
    }

    const prePerm = await queryMicPermissionState();
    setPermissionState(prePerm);
    permissionStateRef.current = prePerm;
    console.info('[TalkingMinion][Mic] Permission state before getUserMedia:', prePerm);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioTracks = stream.getAudioTracks();
      console.info('[TalkingMinion][Mic] getUserMedia succeeded:', {
        streamId: stream.id,
        active: stream.active,
        trackCount: audioTracks.length,
      });

      if (!stream.active || audioTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        setStatusNotice('No active microphone audio track was found.');
        return;
      }

      if (outCtx && outCtx.state === 'suspended') {
        await outCtx.resume().catch(() => {});
      }

      micStreamRef.current = stream;
      setPermissionState('granted');
      permissionStateRef.current = 'granted';
      setStatusNotice('');

      startMicMeter(stream);
      micActiveRef.current = true;
      setMicActive(true);
      setIsListening(true);
      isListeningRef.current = true;

      if (!isSpeakingRef.current && !isThinkingRef.current) {
        armSpeechRecognition();
      }
    } catch (rawErr) {
      const err = rawErr instanceof Error ? rawErr : new Error(String(rawErr));
      const postPerm = await queryMicPermissionState();
      setPermissionState(postPerm);
      permissionStateRef.current = postPerm;

      console.error('[TalkingMinion][Mic] getUserMedia failed:', {
        name: err.name,
        message: err.message,
        prePerm,
        postPerm,
      });

      stopMicHardware();
      micActiveRef.current = false;
      setMicActive(false);

      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setStatusNotice('No microphone was found. Please connect a mic and try again.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setStatusNotice('Microphone is busy in another app or browser tab.');
      } else if (err.name === 'SecurityError') {
        setStatusNotice('Microphone access requires a secure HTTPS connection.');
      } else if (postPerm === 'granted') {
        setStatusNotice(
          'Browser permission is granted, but this embedded frame or host blocked audio capture.'
        );
      } else if (postPerm === 'prompt') {
        setStatusNotice(
          'Microphone prompt was dismissed — tap the mic button again and select Allow.'
        );
      } else {
        setStatusNotice(
          'Microphone permission is blocked in browser site settings for this page.'
        );
      }
    }
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;

    const now = performance.now();
    if (
      lastTextSubmitRef.current.text === trimmed &&
      now - lastTextSubmitRef.current.atMs < 350
    ) {
      return;
    }
    lastTextSubmitRef.current = { text: trimmed, atMs: now };

    getAudioController().ensureAudioGraph();
    setTextInput('');
    void runMinionTurn({ transcript: trimmed });
  };



  const handleResetSession = () => {
    const oldSessionId = sessionIdRef.current;
    sessionIdRef.current = createSessionId();
    getAudioController().cancelAll('IDLE');
    setIsThinking(false);
    isThinkingRef.current = false;
    setHasBlockedAudio(false);
    setEmotion('neutral');
    setConfidence(1);
    setRequestedAnim('relaxed_idle');
    setVocalDelivery('Playful relaxed cartoon greeting');
    setReactionBurstActive(false);
    setSpeechBubbleText('Bello!');
    setStatusNotice('');
    void fetch('/api/minion-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: oldSessionId }),
    }).catch(() => {});

    if (micActiveRef.current && micStreamRef.current?.active) {
      if (rearmTimerRef.current !== null) {
        window.clearTimeout(rearmTimerRef.current);
      }
      rearmTimerRef.current = window.setTimeout(() => {
        rearmTimerRef.current = null;
        if (micActiveRef.current && !isThinkingRef.current && !isSpeakingRef.current) {
          armListeningRef.current();
        }
      }, 150);
    }
  };

  const visualStateLabel = isSpeaking
    ? isMuted
      ? 'Speaking (Muted)'
      : 'Speaking...'
    : audioPhase === 'BUFFERING'
    ? 'Preparing voice...'
    : isThinking
    ? 'Thinking...'
    : isListening
    ? 'Listening to you...'
    : micActive
    ? 'Ready to listen...'
    : permissionState === 'granted'
    ? 'Mic Ready — Speak or Type'
    : 'Speak or Type Below';

  const backdropGrad = EMOTION_BACKDROP[expression.emotion] || EMOTION_BACKDROP.neutral;

  return (
    <section
      id="talk-to-bob-section"
      className="bg-[#FFF7D6] halftone-dots border-b-4 border-[#171717] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
    >
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Comic Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-9">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-xl bg-[#FFD900] border-2 border-[#171717] font-display font-bold text-xs uppercase tracking-wider text-[#171717] cartoon-shadow-sm mb-3">
            <BananaIllustration className="w-4 h-4" />
            <span>Voice &amp; Text · Talk to Bob</span>
            <BananaIllustration className="w-4 h-4" flip />
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#171717] leading-tight">
            TALK TO BOB! 🍌
          </h2>
          <p className="text-sm sm:text-base text-[#171717]/80 font-semibold mt-2">
            Speak into your mic or type a message — {BOB_NAME} understands how you feel and talks right back!
          </p>
        </div>

        {/* Main Interactive Talk to Bob Stage */}
        <div className="bg-[#FFFDF3] border-4 border-[#171717] rounded-[32px] p-4 sm:p-7 comic-panel-3d">
          <div
            className={`relative rounded-[24px] border-3 border-[#171717] bg-gradient-to-b ${backdropGrad} min-h-[430px] sm:min-h-[490px] flex flex-col items-center justify-between p-4 sm:p-6 overflow-hidden transition-colors duration-300`}
          >
            {/* Listening / Thinking / Speaking Status Bar & Audio Visualizer */}
            <div className="w-full flex items-center justify-between gap-3 relative z-10">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#171717] text-[#FFFDF3] border-2 border-[#171717] shadow-sm">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isSpeaking
                      ? 'bg-[#FFD900] animate-ping'
                      : isThinking
                      ? 'bg-amber-400 animate-pulse'
                      : isListening
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-400'
                  }`}
                />
                <span className="font-display font-bold text-xs sm:text-sm tracking-wide">
                  {visualStateLabel}
                </span>
              </div>

              <div
                aria-hidden="true"
                className="flex items-end gap-1 h-7 px-3 py-1.5 rounded-xl bg-[#FFFDF3]/85 border-2 border-[#171717]"
              >
                {[0.55, 0.9, 1.0, 0.75, 0.5].map((weight, idx) => {
                  const amp = isSpeaking ? mouthOpen : isListening ? micLevel : 0;
                  const heightPct = Math.max(20, Math.min(100, 20 + amp * 80 * weight));
                  return (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full transition-all duration-75 ${
                        isSpeaking
                          ? 'bg-[#1769AA]'
                          : isListening
                          ? 'bg-emerald-600'
                          : 'bg-[#171717]/25'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Comic Speech Bubble Positioned Above Minion's Head */}
            <div className="w-full flex flex-col items-center mt-4 mb-1 relative z-20">
              <div
                data-testid="minion-speech-bubble"
                aria-live="polite"
                className="relative inline-block max-w-md px-5 py-3 rounded-3xl bg-[#FFFDF3] border-3 border-[#171717] cartoon-shadow-sm text-center transition-all duration-200"
              >
                {isThinking ? (
                  <div
                    className="flex items-center justify-center gap-1.5 py-1 px-2"
                    aria-label={`${BOB_NAME} is thinking`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#171717] animate-bounce [animation-delay:-0.25s]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1769AA] animate-bounce [animation-delay:-0.12s]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFD900] border border-[#171717] animate-bounce" />
                  </div>
                ) : (
                  <p className="font-display font-bold text-lg sm:text-2xl text-[#171717] leading-snug break-words">
                    {(() => {
                      let wordCursor = 0;
                      return (speechBubbleText || 'Bello!')
                        .split(/(\s+)/)
                        .map((token, idx) => {
                          if (!token.trim()) return token;
                          const wordIdx = wordCursor++;
                          const isActiveWord =
                            isSpeaking && spokenWordIndex >= 0 && wordIdx === spokenWordIndex;
                          const isUpcomingWord =
                            isSpeaking && spokenWordIndex >= 0 && wordIdx > spokenWordIndex;
                          return (
                            <span
                              key={idx}
                              className={
                                isActiveWord
                                  ? 'text-[#1769AA] inline-block scale-[1.04] transition-all duration-100'
                                  : isUpcomingWord
                                  ? 'text-[#171717]/60 transition-colors duration-100'
                                  : 'text-[#171717] transition-colors duration-100'
                              }
                            >
                              {token}
                            </span>
                          );
                        });
                    })()}
                  </p>
                )}

                <span
                  aria-hidden="true"
                  className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 w-4 h-4 bg-[#FFFDF3] border-r-3 border-b-3 border-[#171717] rotate-45"
                />
              </div>

              {/* Large Animated Bob Rig Driven by Central Expression Controller */}
              <div className="mt-1 flex items-center justify-center">
                <TalkingMinionRig
                  minionName={BOB_NAME}
                  expression={expression}
                  isListening={isListening}
                  isThinking={isThinking}
                  isSpeaking={isSpeaking}
                  mouthOpen={mouthOpen}
                />
              </div>
            </div>

            {/* Voice, Sound & Text Input Controls */}
            <div className="w-full flex flex-col items-center gap-3 relative z-10 pt-2">
              <div className="w-full flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleToggleMicrophone()}
                  disabled={isThinking}
                  className={`inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl border-3 border-[#171717] font-display font-bold text-sm sm:text-base comic-btn-3d cursor-pointer disabled:opacity-50 ${
                    micActive || isListening
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-[#FFD900] hover:bg-[#F9B900] text-[#171717]'
                  }`}
                >
                  {micActive || isListening ? (
                    <>
                      <MicOff className="w-5 h-5 shrink-0" />
                      <span>Stop Microphone</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5 shrink-0" />
                      <span>Talk to {BOB_NAME}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-pressed={isMuted}
                  aria-label={isMuted ? 'Unmute Bob audio' : 'Mute Bob audio'}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border-3 border-[#171717] font-display font-bold text-sm sm:text-base comic-btn-3d cursor-pointer ${
                    isMuted
                      ? 'bg-[#171717] text-[#FFD900]'
                      : 'bg-[#FFFDF3] hover:bg-[#FFF7D6] text-[#171717]'
                  }`}
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="w-5 h-5 shrink-0" />
                      <span>Muted</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5 shrink-0" />
                      <span>Sound On</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetSession}
                  aria-label="Start fresh voice session"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-[#1769AA] hover:bg-[#13558A] text-[#FFFDF3] border-3 border-[#171717] font-display font-bold text-sm sm:text-base comic-btn-3d cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Fresh Start</span>
                </button>
              </div>

              {/* Text Input Form Below Bob */}
              <form
                onSubmit={handleSubmitText}
                className="w-full max-w-xl flex items-center gap-2.5 mt-1"
              >
                <label htmlFor="minion-text-input" className="sr-only">
                  Message {BOB_NAME}
                </label>
                <input
                  id="minion-text-input"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  maxLength={400}
                  placeholder={`Type anything to ${BOB_NAME} (English, Telugu, etc.)...`}
                  className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-[#FFFDF3] border-3 border-[#171717] font-semibold text-sm sm:text-base text-[#171717] placeholder:text-[#171717]/45 focus:outline-none focus:ring-2 focus:ring-[#1769AA] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] border-3 border-[#171717] font-display font-bold text-sm sm:text-base comic-btn-3d cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>

          {hasBlockedAudio && (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setHasBlockedAudio(false);
                  setStatusNotice('');
                  void getAudioController().replayBlocked();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] border-2 border-[#171717] font-display font-bold text-sm comic-btn-3d cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Play {BOB_NAME}&apos;s Voice</span>
              </button>
            </div>
          )}

          {statusNotice && (
            <p
              role="status"
              className="mt-3 text-center text-xs sm:text-sm font-bold text-[#1769AA] bg-[#FFF7D6] border-2 border-[#171717]/25 rounded-xl px-4 py-2"
            >
              {statusNotice}
            </p>
          )}

          {/* Developer-Only Diagnostic Panel (hidden for normal visitors; open with ?debug=1) */}
          {isDevDebug && (
            <div
              data-testid="talking-minion-dev-diagnostics"
              className="mt-4 p-4 rounded-2xl bg-[#171717] text-[#FFFDF3] font-mono text-xs space-y-1.5 border-2 border-[#FFD900]"
            >
              <div className="font-bold text-[#FFD900] uppercase tracking-wider mb-1">
                Developer Diagnostics (?debug=1)
              </div>
              <div>
                <span className="text-slate-400">Character voice profile:</span>{' '}
                <span data-testid="diag-voice-profile" className="text-sky-300 font-bold">
                  {BOB_NAME} ({expression.characterVoice.voiceName} @ +{expression.characterVoice.pitchShiftSemitones.toFixed(1)}st / {expression.pitchFactor.toFixed(2)}x, {expression.characterVoice.contourStyle})
                </span>
              </div>
              <div>
                <span className="text-slate-400">Detected emotion:</span>{' '}
                <span data-testid="diag-emotion" className="text-emerald-300 font-bold">
                  {expression.emotion}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Emotion confidence:</span>{' '}
                <span data-testid="diag-confidence">{expression.confidence.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-400">Generated Bob utterance:</span>{' '}
                <span data-testid="diag-utterance">{speechBubbleText}</span>
                {lastTtsScript && lastTtsScript !== speechBubbleText && (
                  <span className="text-amber-300 ml-2">[TTS: {lastTtsScript}]</span>
                )}
              </div>
              <div>
                <span className="text-slate-400">Selected vocal delivery:</span>{' '}
                <span data-testid="diag-vocal">{expression.vocalDelivery}</span>
              </div>
              <div>
                <span className="text-slate-400">Selected animation:</span>{' '}
                <span data-testid="diag-animation">
                  {expression.animation} ({expression.animationCssClass})
                </span>
              </div>
              <div>
                <span className="text-slate-400">Audio pipeline phase:</span>{' '}
                <span data-testid="diag-audio-phase" className="text-amber-300 font-bold">
                  {audioPhase.toLowerCase()}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Audio generation status:</span>{' '}
                <span data-testid="diag-audio-gen">{audioGenStatus}</span>
              </div>
              <div>
                <span className="text-slate-400">Audio playback status:</span>{' '}
                <span data-testid="diag-audio-play">{audioPlayStatus}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export const TalkToMinionsSection = TalkToBobSection;
