export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export type CameraErrorCode =
  | 'PERMISSION_DENIED'
  | 'NO_CAMERA'
  | 'CAMERA_IN_USE'
  | 'UNSUPPORTED'
  | 'UNKNOWN';

export class CameraError extends Error {
  code: CameraErrorCode;
  minionMessage: string;

  constructor(code: CameraErrorCode, minionMessage: string, rawMessage?: string) {
    super(rawMessage || minionMessage);
    this.name = 'CameraError';
    this.code = code;
    this.minionMessage = minionMessage;
  }
}

export function captureVideoFrame(
  video: HTMLVideoElement | null,
  mirrored = true
): string | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  if (mirrored) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.92);
}

async function waitForNonZeroDimensions(video: HTMLVideoElement): Promise<void> {
  const start = performance.now();
  while (performance.now() - start < 3000) {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      return;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}

export class CameraManager {
  private stream: MediaStream | null = null;
  private currentDeviceId: string | null = null;

  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices !== 'undefined' &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  public async listVideoDevices(): Promise<CameraDeviceInfo[]> {
    if (!this.isSupported() || !navigator.mediaDevices.enumerateDevices) {
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Minion Goggle Cam ${idx + 1}`,
        }));
    } catch {
      return [];
    }
  }

  public async startCamera(
    videoElement: HTMLVideoElement,
    deviceId?: string
  ): Promise<{ stream: MediaStream; devices: CameraDeviceInfo[]; activeDeviceId: string | null }> {
    if (!this.isSupported()) {
      throw new CameraError(
        'UNSUPPORTED',
        'Your browser cannot access webcams on this connection (HTTPS or localhost is required).'
      );
    }

    this.stopCamera(videoElement);

    const primaryConstraints: MediaStreamConstraints = {
      audio: false,
      video: deviceId
        ? {
            deviceId: { exact: deviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }
        : {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
    };

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(primaryConstraints);
    } catch (err) {
      const domErr = err as DOMException | undefined;
      if (
        domErr?.name === 'OverconstrainedError' ||
        domErr?.name === 'ConstraintNotSatisfiedError' ||
        domErr?.name === 'NotFoundError'
      ) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: true,
          });
        } catch (fallbackErr) {
          throw this.mapMediaError(fallbackErr);
        }
      } else {
        throw this.mapMediaError(err);
      }
    }

    try {
      this.stream = stream;
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings();
      this.currentDeviceId = settings?.deviceId || deviceId || null;

      videoElement.muted = true;
      videoElement.playsInline = true;
      videoElement.autoplay = true;
      videoElement.setAttribute('playsinline', 'true');
      videoElement.setAttribute('muted', 'true');
      videoElement.srcObject = stream;

      // Play immediately so the browser decodes frames right away
      try {
        await videoElement.play();
      } catch {
        // Retry play after metadata if browser deferred
      }

      await waitForNonZeroDimensions(videoElement);

      if (videoElement.paused) {
        try {
          await videoElement.play();
        } catch {
          // Ignore if browser blocked autoplay
        }
      }

      const devices = await this.listVideoDevices();
      return {
        stream,
        devices,
        activeDeviceId: this.currentDeviceId,
      };
    } catch (err) {
      throw this.mapMediaError(err);
    }
  }

  public async switchCamera(
    videoElement: HTMLVideoElement,
    deviceId: string
  ): Promise<{ stream: MediaStream; devices: CameraDeviceInfo[]; activeDeviceId: string | null }> {
    return this.startCamera(videoElement, deviceId);
  }

  public stopCamera(videoElement?: HTMLVideoElement | null): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (videoElement) {
      videoElement.pause();
      videoElement.srcObject = null;
    }
    this.currentDeviceId = null;
  }

  public getActiveStream(): MediaStream | null {
    return this.stream;
  }

  private mapMediaError(err: unknown): CameraError {
    const domErr = err as DOMException | undefined;
    const name = domErr?.name || '';

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return new CameraError(
        'PERMISSION_DENIED',
        'Camera access was blocked! Click the camera icon in your browser address bar to allow access (or open the app in a new tab), then tap Retry Camera.',
        domErr?.message
      );
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return new CameraError(
        'NO_CAMERA',
        'No webcam detected! Connect a camera or browse the Meme Vault below.',
        domErr?.message
      );
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      return new CameraError(
        'CAMERA_IN_USE',
        'Your webcam is currently busy in another app or tab. Close other video apps and tap Retry Camera!',
        domErr?.message
      );
    }
    return new CameraError(
      'UNKNOWN',
      `Could not open camera (${name || 'unknown error'}). Try Retry Camera or open in a new browser tab.`,
      domErr?.message
    );
  }
}
