import React from 'react';
import { Compass, Heart, ImagePlus, Keyboard, Mouse, Sparkles } from 'lucide-react';
import { useMuseum } from '../../state/MuseumContext';

export const WelcomeScreen: React.FC = () => {
  const { settings, hasEntered, enterMuseum, setActiveModal, customizedCount, memories } = useMuseum();

  if (hasEntered) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-gradient-to-b from-[#0e0b09]/70 via-[#120e0b]/65 to-[#0b0807]/85 backdrop-blur-sm p-4">
      <div className="relative max-w-xl w-full rounded-3xl border border-[#d8b26e]/30 bg-[#14100d]/88 shadow-[0_30px_90px_rgba(0,0,0,0.75)] px-7 py-9 sm:px-11 sm:py-11 text-center overflow-hidden">
        {/* Subtle top champagne glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-[#e3b973]/15 blur-3xl" />

        {/* Overlapping Mariam & Anass Portrait Medallions */}
        <div className="flex items-center justify-center -space-x-3 mb-4">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#e3bc76] shadow-[0_8px_24px_rgba(0,0,0,0.6)] bg-[#231a15]">
            <img
              src="/persons/mariam.jpg"
              alt="Mariam"
              className="w-full h-full object-cover object-top"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#e3bc76] shadow-[0_8px_24px_rgba(0,0,0,0.6)] bg-[#231a15]">
            <img
              src="/persons/anass.jpg"
              alt="Anass"
              className="w-full h-full object-cover object-[78%_48%]"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#d8b26e]/30 bg-[#d8b26e]/10 px-3.5 py-1 text-[11px] uppercase tracking-[0.22em] text-[#e6c88c] mb-4">
          <Heart className="w-3.5 h-3.5 fill-[#e6c88c]/40" />
          Mariam &amp; Anass · Guided 3D Exhibition
        </div>

        <h1 className="font-serif-display text-4xl sm:text-5xl font-semibold tracking-[0.12em] text-[#fbf4e9] mb-2">
          {settings.museumTitle}
        </h1>
        <p className="font-serif-display italic text-lg sm:text-xl text-[#dec395] mb-5">
          {settings.coupleSubtitle}
        </p>

        <p className="text-sm leading-relaxed text-[#cfc2b2] max-w-md mx-auto mb-7">
          {settings.welcomeQuote}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-7">
          <button
            onClick={enterMuseum}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#d4a962] to-[#e4c385] px-8 py-3.5 text-sm font-semibold tracking-wide text-[#1a130d] shadow-[0_10px_30px_rgba(212,169,98,0.3)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Enter Our Museum
          </button>

          <button
            onClick={() => {
              enterMuseum();
              setTimeout(() => setActiveModal({ type: 'curator' }), 90);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#d8b26e]/40 bg-[#d8b26e]/10 px-6 py-3.5 text-sm font-medium text-[#f2dfb9] hover:bg-[#d8b26e]/20 transition cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            Add Your Photos ({customizedCount}/{memories.length})
          </button>
        </div>

        {/* Controls legend */}
        <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-5 text-[11px] text-[#baa995]">
          <div className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.03] px-2 py-2.5">
            <Keyboard className="w-4 h-4 text-[#d8b26e]" />
            <span className="font-medium text-[#ede2d2]">WASD / ZQSD</span>
            <span className="opacity-75">Move Mariam</span>
          </div>
          <div className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.03] px-2 py-2.5">
            <Mouse className="w-4 h-4 text-[#d8b26e]" />
            <span className="font-medium text-[#ede2d2]">Mouse / V</span>
            <span className="opacity-75">Orbit &amp; 3rd/1st Cam</span>
          </div>
          <div className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.03] px-2 py-2.5">
            <Sparkles className="w-4 h-4 text-[#d8b26e]" />
            <span className="font-medium text-[#ede2d2]">Press E / G</span>
            <span className="opacity-75">Inspect &amp; Ask Anass</span>
          </div>
        </div>
      </div>
    </div>
  );
};

