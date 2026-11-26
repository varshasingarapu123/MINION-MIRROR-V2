import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  SwitchCamera,
  X,
} from 'lucide-react';
import { MemeArtworkCard } from './MinionArtwork';
import { BananaIllustration } from './MinionDecorations';
import {
  CameraError,
  CameraManager,
  captureVideoFrame,
  type CameraDeviceInfo,
} from '../modules/CameraManager';
import {
  downloadMemePng,
  shareMemeResult,
  type ExportFormat,
} from '../modules/ShareAndDownload';
import { trackEvent } from '../modules/Analytics';
import type { MinionMeme } from '../types/minion';

interface MemeRecreateModalProps {
  meme: MinionMeme | null;
  onClose: () => void;
}

export const MemeRecreateModal: React.FC<MemeRecreateModalProps> = ({ meme, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraManagerRef = useRef<CameraManager>(new CameraManager());

  const [isRecreating, setIsRecreating] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string>('');
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>('');
  const [mirrored, setMirrored] = useState(true);

  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('portrait');
  const [captionIndex, setCaptionIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const captionOptions = useMemo(() => {
    if (!meme) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of [meme.caption, ...(meme.alternativeCaptions || [])]) {
      const clean = c.trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        list.push(clean);
      }
    }
    return list;
  }, [meme]);

  const activeCaption = captionOptions[captionIndex] || meme?.caption || '';

  const stopWebcam = useCallback(() => {
    cameraManagerRef.current.stopCamera(videoRef.current);
    setCameraStatus('idle');
  }, []);

  const startWebcam = useCallback(
    async (deviceId?: string) => {
      if (!videoRef.current) return;
      setCameraStatus('starting');
      setCameraError('');
      setActionError(null);
      try {
        const res = await cameraManagerRef.current.startCamera(videoRef.current, deviceId);
        setDevices(res.devices);
        setActiveDeviceId(res.activeDeviceId || res.devices[0]?.deviceId || '');
        setCameraStatus('active');
      } catch (err) {
        setCameraStatus('error');
        if (err instanceof CameraError) {
          setCameraError(err.minionMessage);
        } else {
          setCameraError('Could not access camera. Check browser permissions and try again.');
        }
      }
    },
    []
  );

  // Reset modal state when meme changes or closes
  useEffect(() => {
    setIsRecreating(false);
    setCapturedPhoto(null);
    setCaptionIndex(0);
    setDownloadSuccess(false);
    setShareNote(null);
    setActionError(null);
    setCameraError('');
    stopWebcam();
  }, [meme?.id, stopWebcam]);

  // Stop webcam on unmount
  useEffect(() => {
    const mgr = cameraManagerRef.current;
    return () => {
      mgr.stopCamera(videoRef.current);
    };
  }, []);

  // Start webcam automatically once Recreate Meme view renders the <video> element
  useEffect(() => {
    if (meme && isRecreating && !capturedPhoto && cameraStatus === 'idle') {
      void startWebcam(activeDeviceId || undefined);
    }
  }, [meme, isRecreating, capturedPhoto, cameraStatus, activeDeviceId, startWebcam]);

  // Close on Escape
  useEffect(() => {
    if (!meme) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopWebcam();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [meme, onClose, stopWebcam]);

  if (!meme) return null;

  const handleClose = () => {
    stopWebcam();
    onClose();
  };

  const handleStartRecreate = () => {
    setCapturedPhoto(null);
    setActionError(null);
    setDownloadSuccess(false);
    setIsRecreating(true);
    setCameraStatus('idle');
  };

  const handleTakePhoto = () => {
    const snap = captureVideoFrame(videoRef.current, mirrored);
    if (!snap) {
      setActionError('Camera frame is still warming up—wait a moment and tap Take Pic again.');
      return;
    }
    setCapturedPhoto(snap);
    setActionError(null);
    setDownloadSuccess(false);
    stopWebcam();
    trackEvent('meme_recreate_photo_captured', {
      memeId: meme.id,
      character: meme.character,
    });
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setDownloadSuccess(false);
    setActionError(null);
    setCameraStatus('idle');
  };

  const handleSwitchCamera = async (nextDeviceId: string) => {
    setActiveDeviceId(nextDeviceId);
    await startWebcam(nextDeviceId);
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    setActionError(null);
    setDownloadSuccess(false);
    try {
      await downloadMemePng({
        meme,
        caption: activeCaption,
        detectedLabel: meme.specificExpression,
        userName: userName.trim() || undefined,
        userPhotoUrl: capturedPhoto,
        format: exportFormat,
      });
      setDownloadSuccess(true);
      trackEvent('meme_recreate_downloaded', {
        memeId: meme.id,
        hasPhoto: Boolean(capturedPhoto),
        format: exportFormat,
      });
      setTimeout(() => setDownloadSuccess(false), 2600);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not download meme PNG.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    setActionError(null);
    setShareNote(null);
    try {
      const outcome = await shareMemeResult({
        meme,
        caption: activeCaption,
        detectedLabel: meme.specificExpression,
        userName: userName.trim() || undefined,
        userPhotoUrl: capturedPhoto,
        format: exportFormat,
      });
      setShareNote(outcome === 'shared' ? 'Shared!' : 'Caption copied to clipboard!');
      setTimeout(() => setShareNote(null), 2600);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setActionError(err instanceof Error ? err.message : 'Could not share meme.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="meme-recreate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#171717]/75 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-4xl bg-[#FFFDF3] border-4 border-[#171717] rounded-[28px] sm:rounded-[34px] comic-panel-3d overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="bg-[#FFD900] border-b-4 border-[#171717] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BananaIllustration className="w-7 h-7 shrink-0 -rotate-12" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1769AA] truncate">
                {meme.movie}
              </p>
              <h3
                id="meme-recreate-modal-title"
                className="font-display font-bold text-lg sm:text-2xl text-[#171717] truncate"
              >
                {meme.character} · {meme.specificExpression}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close meme modal"
            className="p-2 rounded-xl bg-[#FFFDF3] hover:bg-[#FFF7D6] text-[#171717] border-2 border-[#171717] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {!isRecreating ? (
            /* Step 1: Preview Selected Meme + Recreate Meme CTA */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 rounded-2xl border-3 border-[#171717] overflow-hidden bg-[#171717] aspect-[4/3] cartoon-shadow-sm">
                <MemeArtworkCard meme={meme} eager />
              </div>

              <div className="md:col-span-5 space-y-4">
                <div className="bg-[#FFF7D6] border-2 border-[#171717] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1769AA]">
                      Meme Caption
                    </span>
                    {captionOptions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCaptionIndex((i) => (i + 1) % captionOptions.length)}
                        className="text-xs font-bold text-[#1769AA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Swap Caption</span>
                      </button>
                    )}
                  </div>
                  <p className="font-display font-bold text-xl text-[#171717] leading-snug">
                    &ldquo;{activeCaption}&rdquo;
                  </p>
                  <p className="text-xs font-semibold text-[#171717]/65">
                    #{meme.id.toUpperCase()} · {meme.character}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleStartRecreate}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] font-display font-bold text-base border-3 border-[#171717] comic-btn-3d cursor-pointer"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>Recreate Meme (Take Pic)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769AA] hover:bg-[#13558A] text-[#FFFDF3] font-display font-bold text-sm border-2 border-[#171717] comic-btn-3d cursor-pointer disabled:opacity-60"
                  >
                    {downloadSuccess ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Meme Downloaded!</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 shrink-0" />
                        <span>{isDownloading ? 'Rendering...' : 'Download Meme Card'}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs text-[#171717]/70 leading-relaxed">
                  Want to match {meme.character}&apos;s expression? Tap{' '}
                  <strong>Recreate Meme</strong> to open your camera, snap a photo next to{' '}
                  {meme.character}, and download your custom side-by-side PNG!
                </p>
              </div>
            </div>
          ) : (
            /* Step 2: Side-by-Side Camera Capture & Download Studio */
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Panel: User Camera / Captured Pic */}
                <div className="bg-[#FFF7D6] border-3 border-[#171717] rounded-2xl overflow-hidden flex flex-col cartoon-shadow-sm">
                  <div className="bg-[#171717] text-[#FFD900] px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm">
                      {capturedPhoto ? 'YOUR RECREATION' : 'YOUR CAMERA'}
                    </span>
                    <div className="flex items-center gap-2">
                      {!capturedPhoto && cameraStatus === 'active' && (
                        <button
                          type="button"
                          onClick={() => setMirrored((m) => !m)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFFDF3]/15 hover:bg-[#FFFDF3]/25 text-[#FFFDF3] cursor-pointer"
                          title="Flip mirror preview"
                        >
                          <FlipHorizontal2 className="w-3.5 h-3.5" />
                          <span>{mirrored ? 'Mirrored' : 'Normal'}</span>
                        </button>
                      )}
                      {!capturedPhoto && devices.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const idx = devices.findIndex((d) => d.deviceId === activeDeviceId);
                            const next = devices[(idx + 1) % devices.length];
                            if (next) void handleSwitchCamera(next.deviceId);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#1769AA] text-[#FFFDF3] cursor-pointer"
                          title="Switch camera"
                        >
                          <SwitchCamera className="w-3.5 h-3.5" />
                          <span>Switch</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative aspect-[4/3] w-full bg-[#171717] overflow-hidden flex items-center justify-center">
                    {capturedPhoto ? (
                      <img
                        src={capturedPhoto}
                        alt="Your recreated Minion meme photo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          autoPlay
                          className={`w-full h-full object-cover ${
                            mirrored ? '-scale-x-100' : ''
                          } ${cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'}`}
                        />

                        {cameraStatus === 'starting' && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-[#FFFDF3] space-y-2">
                            <Sparkles className="w-8 h-8 text-[#FFD900] animate-spin" />
                            <p className="font-display font-bold text-base">
                              Warming up Minion Goggle Cam...
                            </p>
                          </div>
                        )}

                        {cameraStatus === 'error' && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#171717]/95 text-[#FFFDF3] space-y-3">
                            <p className="font-display font-bold text-base text-[#FFD900]">
                              Camera Needed to Snap Pic
                            </p>
                            <p className="text-xs text-[#FFFDF3]/80 max-w-xs leading-relaxed">
                              {cameraError}
                            </p>
                            <button
                              type="button"
                              onClick={() => void startWebcam(activeDeviceId || undefined)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD900] text-[#171717] font-display font-bold text-xs border-2 border-[#171717] cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Retry Camera</span>
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Right Panel: Target Minion Meme */}
                <div className="bg-[#FFF7D6] border-3 border-[#171717] rounded-2xl overflow-hidden flex flex-col cartoon-shadow-sm">
                  <div className="bg-[#1769AA] text-[#FFFDF3] px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#FFD900] truncate">
                      {meme.character.toUpperCase()} CAM · {meme.specificExpression.toUpperCase()}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-[#171717]/35 px-2 py-0.5 rounded-md shrink-0">
                      Reference
                    </span>
                  </div>
                  <div className="relative aspect-[4/3] w-full bg-[#171717] overflow-hidden">
                    <MemeArtworkCard meme={meme} eager />
                  </div>
                </div>
              </div>

              {/* Camera Action & Customization Controls */}
              <div className="bg-[#FFF7D6] border-3 border-[#171717] rounded-2xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-base sm:text-lg text-[#171717]">
                      &ldquo;{activeCaption}&rdquo;
                    </p>
                    {captionOptions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCaptionIndex((i) => (i + 1) % captionOptions.length)}
                        className="mt-1 text-xs font-bold text-[#1769AA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Try another caption</span>
                      </button>
                    )}
                  </div>

                  {!capturedPhoto ? (
                    <button
                      type="button"
                      onClick={handleTakePhoto}
                      disabled={cameraStatus !== 'active'}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] font-display font-bold text-base border-3 border-[#171717] comic-btn-3d cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="w-5 h-5 shrink-0" />
                      <span>Take Pic</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF3] hover:bg-[#FFD900] text-[#171717] font-display font-bold text-sm border-2 border-[#171717] cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>Retake Pic</span>
                    </button>
                  )}
                </div>

                {/* Optional Card Name & Format */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t-2 border-[#171717]/15 items-center">
                  <div className="sm:col-span-6">
                    <label
                      htmlFor="recreate-star-name"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#1769AA] mb-1"
                    >
                      Your Name on Card (Optional)
                    </label>
                    <input
                      id="recreate-star-name"
                      type="text"
                      maxLength={24}
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="e.g. Alex"
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF3] border-2 border-[#171717] text-sm font-semibold text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#1769AA]"
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1769AA] mb-1">
                      Download Layout
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setExportFormat('portrait')}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#171717] cursor-pointer ${
                          exportFormat === 'portrait'
                            ? 'bg-[#1769AA] text-[#FFFDF3]'
                            : 'bg-[#FFFDF3] text-[#171717] hover:bg-[#FFD900]/40'
                        }`}
                      >
                        Portrait (4:5)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat('landscape')}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#171717] cursor-pointer ${
                          exportFormat === 'landscape'
                            ? 'bg-[#1769AA] text-[#FFFDF3]'
                            : 'bg-[#FFFDF3] text-[#171717] hover:bg-[#FFD900]/40'
                        }`}
                      >
                        Landscape (16:9)
                      </button>
                    </div>
                  </div>
                </div>

                {actionError && (
                  <p role="alert" className="text-xs font-bold text-[#DC2626]">
                    {actionError}
                  </p>
                )}

                {/* Download & Share Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      stopWebcam();
                      setIsRecreating(false);
                      setCapturedPhoto(null);
                    }}
                    className="text-xs font-bold text-[#171717]/70 hover:text-[#171717] underline cursor-pointer"
                  >
                    &larr; Back to Meme Details
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleShare}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF3] hover:bg-[#FFD900]/50 text-[#171717] font-display font-bold text-sm border-2 border-[#171717] cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 shrink-0" />
                      <span>{shareNote || 'Share'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] hover:bg-[#13558A] text-[#FFFDF3] font-display font-bold text-sm border-3 border-[#171717] comic-btn-3d cursor-pointer disabled:opacity-60"
                    >
                      {downloadSuccess ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Downloaded PNG!</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4 shrink-0" />
                          <span>
                            {isDownloading
                              ? 'Saving PNG...'
                              : capturedPhoto
                              ? 'Download Recreated Meme'
                              : 'Download Meme'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
