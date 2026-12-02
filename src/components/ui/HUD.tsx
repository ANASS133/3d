import React, { useEffect, useState } from 'react';
import {
  Camera,
  DoorOpen,
  Flame,
  Heart,
  ImagePlus,
  Map,
  Maximize2,
  MessageCircle,
  Minimize2,
  Moon,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMuseum } from '../../state/MuseumContext';
import { LightingMood } from '../../types/museum';

const MOOD_META: Record<LightingMood, { label: string; next: LightingMood; icon: React.ReactNode }> = {
  golden: { label: 'Golden Hour', next: 'candlelight', icon: <Flame className="w-4 h-4 text-[#f0ba6e]" /> },
  candlelight: { label: 'Starry Night', next: 'daylight', icon: <Moon className="w-4 h-4 text-[#a9c3ff]" /> },
  daylight: { label: 'Daylight', next: 'golden', icon: <Sun className="w-4 h-4 text-[#ffe08a]" /> },
};

export const HUD: React.FC = () => {
  const {
    activeRoom,
    lightingMood,
    setLightingMood,
    cameraMode,
    toggleCameraMode,
    holdingHands,
    toggleHoldingHands,
    cinematicPost,
    toggleCinematicPost,
    guideMessage,
    askAnass,
    dismissGuideMessage,
    isSpeaking,
    speakGuide,
    stopGuide,
    interactionTarget,
    interactWithTarget,
    activeModal,
    setActiveModal,
    hasEntered,
    isPointerLocked,
    isMobileControls,
    setIsMobileControls,
    musicEnabled,
    toggleMusic,
    customizedCount,
    memories,
    requestPointerLock,
  } = useMuseum();

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!hasEntered) return;

      if (e.code === 'KeyC' && !activeModal) {
        e.preventDefault();
        setActiveModal({ type: 'curator' });
      } else if (e.code === 'KeyM' && !activeModal) {
        e.preventDefault();
        setActiveModal({ type: 'map' });
      } else if (e.code === 'KeyF' && !activeModal) {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'Escape' && activeModal) {
        setActiveModal(null);
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [hasEntered, activeModal, setActiveModal]);

  if (!hasEntered) return null;

  const moodInfo = MOOD_META[lightingMood];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Room Indicator Pill */}
        <div className="pointer-events-auto rounded-2xl border border-[#d8b26e]/25 bg-[#120e0b]/75 backdrop-blur-md px-4 py-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#e3bc76] shadow-[0_0_8px_#e3bc76]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e5c589]">
              {activeRoom.name}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2.5 text-xs text-[#cfc0ae]">
            <span className="font-serif-display italic text-sm text-[#f3e8d8]">
              {activeRoom.subtitle}
            </span>
            <span className="text-white/25">•</span>
            <span className="text-[11px] text-[#baa994]">
              {customizedCount}/{memories.length} photos
            </span>
          </div>
        </div>

        {/* Right Action Toolbar */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <button
            onClick={toggleHoldingHands}
            title="Walk Hand in Hand with Anass (H)"
            className={`inline-flex items-center gap-1.5 rounded-full border backdrop-blur-md px-3.5 py-2 text-xs font-medium transition cursor-pointer shadow-lg ${
              holdingHands
                ? 'border-[#f4a9b6] bg-[#c86a7b]/45 text-[#fff1f4] shadow-[0_0_18px_rgba(231,154,166,0.45)]'
                : 'border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 text-[#efe3d2]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${holdingHands ? 'fill-[#ffc7d0] text-[#ffc7d0]' : 'text-[#e79aa6]'}`} />
            <span className="hidden sm:inline">{holdingHands ? 'Holding Hands' : 'Hold Hands'}</span>
            <kbd className="hidden md:inline rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-[#f2bcc4]">H</kbd>
          </button>

          <button
            onClick={() => askAnass(activeRoom.id, true)}
            title="Ask Anass (Your Guide) for commentary (G)"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e79aa6]/45 bg-[#b57680]/25 hover:bg-[#b57680]/40 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-[#fde9ec] transition cursor-pointer shadow-lg"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#f2bcc4]" />
            <span className="hidden sm:inline">Ask Anass</span>
            <kbd className="hidden md:inline rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-[#f2bcc4]">G</kbd>
          </button>

          <button
            onClick={toggleCameraMode}
            title="Switch Camera: Third-Person (Mariam & Anass) / First-Person (V)"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 backdrop-blur-md px-3 py-2 text-xs font-medium text-[#efe3d2] transition cursor-pointer shadow-lg"
          >
            <Camera className="w-3.5 h-3.5 text-[#d8b26e]" />
            <span className="hidden lg:inline">{cameraMode === 'third' ? '3rd Person' : '1st Person'}</span>
            <kbd className="hidden md:inline rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-[#e6c88c]">V</kbd>
          </button>

          <button
            onClick={() => setActiveModal({ type: 'curator' })}
            title="Curator Studio — Add & Edit Your Photos (C)"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b26e]/45 bg-[#d8b26e]/20 hover:bg-[#d8b26e]/30 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-[#fae7c4] transition cursor-pointer shadow-lg"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">My Photos</span>
            <kbd className="hidden md:inline rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-[#e6c88c]">C</kbd>
          </button>

          <button
            onClick={() => setActiveModal({ type: 'map' })}
            title="Floorplan & Quick Room Jump (M)"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 backdrop-blur-md px-3 py-2 text-xs font-medium text-[#efe3d2] transition cursor-pointer shadow-lg"
          >
            <Map className="w-3.5 h-3.5 text-[#d8b26e]" />
            <span className="hidden sm:inline">Map</span>
          </button>

          <button
            onClick={() => setLightingMood(moodInfo.next)}
            title={`Lighting Mood: ${moodInfo.label} (Click to switch)`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 backdrop-blur-md px-3 py-2 text-xs font-medium text-[#efe3d2] transition cursor-pointer shadow-lg"
          >
            {moodInfo.icon}
            <span className="hidden lg:inline">{moodInfo.label}</span>
          </button>

          <button
            onClick={toggleCinematicPost}
            title={cinematicPost ? 'Cinema Bloom & SMAA: ON (Click for Performance Mode)' : 'Cinema Bloom & SMAA: OFF'}
            className={`inline-flex items-center justify-center rounded-full border backdrop-blur-md p-2 transition cursor-pointer shadow-lg ${
              cinematicPost
                ? 'border-[#d8b26e]/50 bg-[#d8b26e]/20 text-[#fae7c4]'
                : 'border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 text-[#9e8f7e]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            onClick={toggleMusic}
            title={musicEnabled ? 'Mute Ambient Music' : 'Play Ambient Music'}
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 backdrop-blur-md p-2 text-[#efe3d2] transition cursor-pointer shadow-lg"
          >
            {musicEnabled ? (
              <Volume2 className="w-4 h-4 text-[#e3bc76]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#9e8f7e]" />
            )}
          </button>

          <button
            onClick={() => setIsMobileControls(!isMobileControls)}
            title={isMobileControls ? 'Switch to Desktop Mouse Mode' : 'Enable Touch Controls Overlay'}
            className={`inline-flex items-center justify-center rounded-full border backdrop-blur-md p-2 transition cursor-pointer shadow-lg ${
              isMobileControls
                ? 'border-[#d8b26e]/50 bg-[#d8b26e]/25 text-[#fae7c4]'
                : 'border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 text-[#efe3d2]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen (F)"
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#120e0b]/75 hover:bg-[#221b15]/90 backdrop-blur-md p-2 text-[#efe3d2] transition cursor-pointer shadow-lg"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Reticle (only when no modal is open) */}
      {!activeModal && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className={`rounded-full transition-all duration-150 ${
              interactionTarget
                ? 'w-5 h-5 border-2 border-[#f2cf88] bg-[#f2cf88]/20 shadow-[0_0_12px_rgba(242,207,136,0.75)]'
                : 'w-1.5 h-1.5 bg-white/75 shadow-[0_0_6px_rgba(0,0,0,0.9)]'
            }`}
          />
        </div>
      )}

      {/* Bottom Area: Anass Guide Dialogue + Interaction Prompt & Pointer Status */}
      <div className="flex flex-col items-center gap-2.5 pb-1">
        {/* Anass Guide Commentary Banner */}
        {!activeModal && guideMessage && (
          <div className="pointer-events-auto max-w-xl w-full rounded-2xl border border-[#d8b26e]/35 bg-[#14100d]/88 backdrop-blur-md px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.65)] flex items-start gap-3">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-[#d8b26e]/80 bg-gradient-to-br from-[#d8b26e] to-[#a97d3b] flex items-center justify-center text-xs font-bold text-[#1a130d] shadow">
              <img
                src="/persons/anass.jpg"
                alt="Anass"
                className="w-full h-full object-cover object-[75%_45%]"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e5c589]">
                  {guideMessage.title}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => (isSpeaking ? stopGuide() : speakGuide(guideMessage.text))}
                    title={isSpeaking ? 'Stop Voice' : 'Hear Anass Speak'}
                    className="rounded-full p-1 text-[#d8b26e] hover:bg-white/10 transition cursor-pointer"
                  >
                    {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={dismissGuideMessage}
                    title="Dismiss"
                    className="rounded-full p-1 text-[#aa9884] hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-[#f2e8da]">
                “{guideMessage.text}”
              </p>
            </div>
          </div>
        )}

        {!activeModal && interactionTarget && (
          <button
            onClick={interactWithTarget}
            className="pointer-events-auto group flex items-center gap-3 rounded-2xl border border-[#e3bc76]/45 bg-[#14100d]/85 hover:bg-[#1e1712]/95 backdrop-blur-md px-5 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.65)] transition cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d8b26e] text-xs font-bold text-[#1a130d] shadow-inner">
              {interactionTarget.type === 'door' ? (
                <DoorOpen className="w-4 h-4" />
              ) : interactionTarget.type === 'guide' ? (
                <MessageCircle className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </span>
            <div className="text-left">
              <div className="font-serif-display text-lg font-semibold leading-tight text-[#fbf3e6]">
                {interactionTarget.label}
              </div>
              <div className="text-[11px] text-[#d6bfa0]">
                Press <span className="font-semibold text-[#f3cf88]">E</span> or Click · {interactionTarget.subtitle}
              </div>
            </div>
          </button>
        )}

        {!activeModal && !isMobileControls && !isPointerLocked && (
          <button
            onClick={requestPointerLock}
            className="pointer-events-auto rounded-full border border-white/15 bg-[#120e0b]/70 hover:bg-[#201914]/90 backdrop-blur-md px-4 py-1.5 text-[11px] text-[#d9cbb8] transition cursor-pointer"
          >
            Click to lock mouse · Drag to orbit · <span className="text-[#e6c88c]">WASD/ZQSD</span> move Mariam ·{' '}
            <span className="text-[#e6c88c]">H</span> hold hands · <span className="text-[#e6c88c]">V</span> camera ·{' '}
            <span className="text-[#e6c88c]">G</span> ask Anass
          </button>
        )}
      </div>
    </div>
  );
};

