import React, { useRef, useState } from 'react';
import { Footprints, Sparkles } from 'lucide-react';
import { useMuseum } from '../../state/MuseumContext';

export const MobileControls: React.FC = () => {
  const {
    hasEntered,
    activeModal,
    isMobileControls,
    mobileInputRef,
    interactionTarget,
    interactWithTarget,
  } = useMuseum();

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  const joyOrigin = useRef<{ x: number; y: number; id: number } | null>(null);
  const lookTouch = useRef<{ x: number; y: number; id: number } | null>(null);

  if (!hasEntered || activeModal || !isMobileControls) return null;

  const MAX_R = 44;

  const onJoyStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    joyOrigin.current = { x: t.clientX, y: t.clientY, id: t.identifier };
  };

  const onJoyMove = (e: React.TouchEvent) => {
    if (!joyOrigin.current) return;
    const t = Array.from(e.touches).find((tc) => tc.identifier === joyOrigin.current?.id);
    if (!t) return;
    const dx = t.clientX - joyOrigin.current.x;
    const dy = t.clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_R);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnob({ x: kx, y: ky });
    mobileInputRef.current.moveX = kx / MAX_R;
    mobileInputRef.current.moveY = -ky / MAX_R;
  };

  const onJoyEnd = () => {
    joyOrigin.current = null;
    setKnob({ x: 0, y: 0 });
    mobileInputRef.current.moveX = 0;
    mobileInputRef.current.moveY = 0;
  };

  const onLookStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouch.current = { x: t.clientX, y: t.clientY, id: t.identifier };
  };

  const onLookMove = (e: React.TouchEvent) => {
    if (!lookTouch.current) return;
    const t = Array.from(e.touches).find((tc) => tc.identifier === lookTouch.current?.id);
    if (!t) return;
    const dx = t.clientX - lookTouch.current.x;
    const dy = t.clientY - lookTouch.current.y;
    lookTouch.current.x = t.clientX;
    lookTouch.current.y = t.clientY;
    mobileInputRef.current.lookDeltaX += dx;
    mobileInputRef.current.lookDeltaY += dy;
  };

  const onLookEnd = () => {
    lookTouch.current = null;
  };

  const toggleSprint = () => {
    setSprinting((prev) => {
      const next = !prev;
      mobileInputRef.current.sprint = next;
      return next;
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-25">
      {/* Right-half invisible touch look surface */}
      <div
        className="pointer-events-auto fixed right-0 top-16 bottom-28 w-1/2 touch-none"
        onTouchStart={onLookStart}
        onTouchMove={onLookMove}
        onTouchEnd={onLookEnd}
        onTouchCancel={onLookEnd}
      />

      {/* Left Virtual Joystick */}
      <div
        className="pointer-events-auto fixed left-5 bottom-6 w-28 h-28 rounded-full border border-[#d8b26e]/40 bg-[#14100d]/55 backdrop-blur-md flex items-center justify-center touch-none shadow-lg"
        onTouchStart={onJoyStart}
        onTouchMove={onJoyMove}
        onTouchEnd={onJoyEnd}
        onTouchCancel={onJoyEnd}
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-11 h-11 rounded-full bg-gradient-to-br from-[#e3bc76] to-[#b58a44] shadow-lg border border-white/30"
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto fixed right-5 bottom-6 flex items-center gap-3">
        <button
          onClick={toggleSprint}
          className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md transition ${
            sprinting
              ? 'border-[#d8b26e] bg-[#d8b26e]/35 text-[#fff1d4]'
              : 'border-white/20 bg-[#14100d]/65 text-[#d6c7b4]'
          }`}
          title="Toggle Walk / Run"
        >
          <Footprints className="w-5 h-5" />
        </button>

        <button
          onClick={interactWithTarget}
          disabled={!interactionTarget}
          className={`flex h-16 w-16 items-center justify-center rounded-full border backdrop-blur-md shadow-xl transition ${
            interactionTarget
              ? 'border-[#f3cf88] bg-gradient-to-br from-[#e0b870] to-[#c49547] text-[#1a130d] scale-105'
              : 'border-white/15 bg-[#14100d]/55 text-white/35'
          }`}
          title="Interact"
        >
          <Sparkles className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

