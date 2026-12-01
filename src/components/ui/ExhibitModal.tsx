import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  Heart,
  ImagePlus,
  MapPin,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ROOMS, SCULPTURES } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';

export const ExhibitModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    memories,
    settings,
    isSpeaking,
    speakGuide,
    stopGuide,
    updateMemory,
    uploadMemoryPhoto,
    clearMemoryPhoto,
    updateSettings,
    requestPointerLock,
  } = useMuseum();

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [letterSig, setLetterSig] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMemory = activeModal?.type === 'memory';
  const isSculpture = activeModal?.type === 'sculpture';
  const memory = isMemory ? memories.find((m) => m.id === activeModal.id) : undefined;
  const sculpture = isSculpture ? SCULPTURES.find((s) => s.id === activeModal.id) : undefined;
  const isLoveLetter = sculpture?.kind === 'letter';

  useEffect(() => {
    setEditing(false);
    setSavedToast(false);
    if (memory) {
      setTitle(memory.title);
      setDate(memory.date);
      setLocation(memory.location);
      setDescription(memory.description);
    } else if (isLoveLetter) {
      setTitle(settings.loveLetterTitle);
      setDate(settings.loveLetterDate);
      setLetterBody(settings.loveLetterBody);
      setLetterSig(settings.loveLetterSignature);
    }
  }, [activeModal, memory?.id, isLoveLetter, settings]);

  if (!isMemory && !isSculpture) return null;
  if (isMemory && !memory) return null;
  if (isSculpture && !sculpture) return null;

  const closeModal = () => {
    stopGuide();
    setActiveModal(null);
    setTimeout(() => requestPointerLock(), 80);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file || !memory) return;
    setUploading(true);
    try {
      await uploadMemoryPhoto(memory.id, file);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMemoryText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memory) return;
    await updateMemory(memory.id, {
      title: title.trim() || memory.title,
      date: date.trim() || memory.date,
      location: location.trim() || memory.location,
      description: description.trim() || memory.description,
      audioScript: `${title.trim() || memory.title}. ${date.trim() ? `${date.trim()}. ` : ''}${description.trim() || memory.description}`,
    });
    setEditing(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const handleSaveLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      loveLetterTitle: title.trim() || settings.loveLetterTitle,
      loveLetterDate: date.trim() || settings.loveLetterDate,
      loveLetterBody: letterBody.trim() || settings.loveLetterBody,
      loveLetterSignature: letterSig.trim() || settings.loveLetterSignature,
    });
    setEditing(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  // ================= LOVE LETTER VIEW =================
  if (isLoveLetter) {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
        onClick={closeModal}
      >
        <div
          className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#d8b26e]/40 bg-[#fbf3e4] text-[#2c2119] shadow-[0_30px_90px_rgba(0,0,0,0.8)] p-7 sm:p-10"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={closeModal}
            className="absolute right-5 top-5 rounded-full bg-[#2c2119]/10 hover:bg-[#2c2119]/20 p-2 text-[#4a3728] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {!editing ? (
            <>
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#9b6e35] mb-2">
                <Heart className="w-3.5 h-3.5 fill-[#a62b38] text-[#a62b38]" />
                The Conservatory · {settings.loveLetterDate}
              </div>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#231912] mb-6">
                {settings.loveLetterTitle}
              </h2>

              <div className="font-serif-display text-lg sm:text-xl leading-relaxed text-[#3a2c22] whitespace-pre-line mb-8">
                {settings.loveLetterBody}
              </div>

              <div className="font-serif-display italic text-xl text-[#875f2f] mb-8">
                — {settings.loveLetterSignature}
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[#2c2119]/15 pt-5">
                <button
                  onClick={() =>
                    isSpeaking
                      ? stopGuide()
                      : speakGuide(
                          `${settings.loveLetterTitle}. ${settings.loveLetterBody}. ${settings.loveLetterSignature}.`
                        )
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-[#2c2119] hover:bg-[#3f2f23] px-5 py-2.5 text-xs font-medium text-[#fbf3e4] transition cursor-pointer"
                >
                  {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {isSpeaking ? 'Stop Reading' : 'Read Aloud'}
                </button>

                <button
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#9b6e35]/40 bg-[#9b6e35]/10 hover:bg-[#9b6e35]/20 px-5 py-2.5 text-xs font-medium text-[#6b481d] transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Love Letter
                </button>

                {savedToast && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveLetter} className="space-y-4">
              <h3 className="font-serif-display text-2xl font-semibold text-[#231912]">
                Personalize Your Love Letter
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6b5340] mb-1">Heading</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#2c2119]/20 bg-white/80 px-3.5 py-2 text-sm text-[#231912] focus:outline-none focus:border-[#9b6e35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6b5340] mb-1">Date / Subtitle</label>
                  <input
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-[#2c2119]/20 bg-white/80 px-3.5 py-2 text-sm text-[#231912] focus:outline-none focus:border-[#9b6e35]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6b5340] mb-1">Letter Message</label>
                <textarea
                  rows={7}
                  value={letterBody}
                  onChange={(e) => setLetterBody(e.target.value)}
                  className="w-full rounded-xl border border-[#2c2119]/20 bg-white/80 px-3.5 py-2.5 text-sm text-[#231912] focus:outline-none focus:border-[#9b6e35]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6b5340] mb-1">Signature</label>
                <input
                  value={letterSig}
                  onChange={(e) => setLetterSig(e.target.value)}
                  className="w-full rounded-xl border border-[#2c2119]/20 bg-white/80 px-3.5 py-2 text-sm text-[#231912] focus:outline-none focus:border-[#9b6e35]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full px-4 py-2 text-xs font-medium text-[#6b5340] hover:bg-black/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#2c2119] hover:bg-[#3f2f23] px-6 py-2 text-xs font-medium text-[#fbf3e4] cursor-pointer"
                >
                  Save Letter
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ================= 3D SCULPTURE VIEW =================
  if (sculpture) {
    const room = ROOMS.find((r) => r.id === sculpture.room);
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
        onClick={closeModal}
      >
        <div
          className="relative w-full max-w-lg rounded-3xl border border-[#d8b26e]/35 bg-[#15110e]/95 shadow-[0_30px_90px_rgba(0,0,0,0.8)] p-7 sm:p-9"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={closeModal}
            className="absolute right-5 top-5 rounded-full bg-white/5 hover:bg-white/15 p-2 text-[#d8c9b8] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#d8b26e] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            {room?.name} · 3D Centerpiece
          </div>

          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#fbf3e6] mb-1">
            {sculpture.title}
          </h2>
          <p className="font-serif-display italic text-base text-[#d2ba96] mb-5">
            {sculpture.subtitle} · {sculpture.date}
          </p>

          <p className="text-sm leading-relaxed text-[#cfc2b2] mb-7">{sculpture.description}</p>

          <div className="flex items-center gap-3">
            <button
              onClick={() => (isSpeaking ? stopGuide() : speakGuide(sculpture.audioScript))}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d4a962] to-[#e4c385] px-5 py-2.5 text-xs font-semibold text-[#1a130d] hover:brightness-110 transition cursor-pointer"
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {isSpeaking ? 'Stop Audio Guide' : 'Play Audio Guide'}
            </button>
            <button
              onClick={closeModal}
              className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#e5d8c8] hover:bg-white/10 transition cursor-pointer"
            >
              Return to Gallery
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= FRAMED MEMORY PHOTO VIEW =================
  const activePhoto = memory!.customPhotoUrl || memory!.staticPhotoUrl;
  const isPortrait = memory!.size[1] > memory!.size[0];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6"
      onClick={closeModal}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#d8b26e]/35 bg-[#14100d]/96 shadow-[0_30px_100px_rgba(0,0,0,0.85)] grid md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeModal}
          className="absolute right-4 top-4 z-10 rounded-full bg-black/50 hover:bg-black/80 border border-white/15 p-2 text-[#f0e4d4] transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Photo Showcase + Direct Drag-Drop Upload */}
        <div
          className="md:col-span-7 flex flex-col items-center justify-center bg-[#0d0a08] p-5 sm:p-7 border-b md:border-b-0 md:border-r border-white/10"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f && f.type.startsWith('image/')) void handleFileChange(f);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
          />

          <div
            className={`relative w-full overflow-hidden rounded-xl border-4 border-[#c9a362]/70 bg-[#1a1511] shadow-[0_18px_50px_rgba(0,0,0,0.7)] ${
              isPortrait ? 'max-w-[320px] aspect-[3/4]' : 'aspect-[4/3]'
            }`}
          >
            {activePhoto ? (
              <img
                src={activePhoto}
                alt={memory!.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#2a1d19] via-[#4a3228] to-[#1e1714]">
                <Heart className="w-10 h-10 text-[#e3bc76]/70 mb-3" />
                <p className="font-serif-display text-2xl text-[#f7ebd8] mb-1">{memory!.title}</p>
                <p className="text-xs text-[#cbb89e] max-w-xs mb-4">
                  Drop one of your personal photos here or click the button below to hang it in this 3D frame.
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 rounded-full bg-[#d8b26e] hover:bg-[#e5c486] px-5 py-2.5 text-xs font-semibold text-[#1a130d] transition cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  {uploading ? 'Processing...' : 'Choose Photo From Device'}
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b26e]/40 bg-[#d8b26e]/15 hover:bg-[#d8b26e]/25 px-4 py-2 text-xs font-medium text-[#f5e1bd] transition cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : activePhoto ? 'Replace Photo' : 'Upload Photo'}
            </button>

            {memory!.customPhotoUrl && (
              <button
                onClick={() => void clearMemoryPhoto(memory!.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 hover:bg-red-500/20 px-3.5 py-2 text-xs font-medium text-red-200 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}

            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                <Check className="w-3.5 h-3.5" /> Hung on wall!
              </span>
            )}
          </div>
        </div>

        {/* Right: Memory Story, Audio Guide, & Quick Caption Editor */}
        <div className="md:col-span-5 p-6 sm:p-7 flex flex-col justify-between">
          {!editing ? (
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#d8b26e] mb-2">
                {memory!.slotLabel}
              </div>
              <h2 className="font-serif-display text-3xl font-semibold text-[#fbf3e6] leading-tight mb-3">
                {memory!.title}
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#c7b59e] mb-5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#d8b26e]" />
                  {memory!.date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#d8b26e]" />
                  {memory!.location}
                </span>
              </div>

              <div className="h-px bg-white/10 mb-5" />

              <p className="text-sm leading-relaxed text-[#d7cab9] whitespace-pre-line mb-6">
                {memory!.description}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveMemoryText} className="space-y-3.5">
              <div className="text-xs uppercase tracking-[0.18em] text-[#d8b26e]">Edit Memory Caption</div>
              <div>
                <label className="block text-[11px] text-[#b9a792] mb-1">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#b9a792] mb-1">Date</label>
                  <input
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    placeholder="e.g. June 14, 2024"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#b9a792] mb-1">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Essaouira"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#b9a792] mb-1">Story / Note</label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full px-4 py-2 text-xs text-[#baa894] hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#d8b26e] hover:bg-[#e5c486] px-5 py-2 text-xs font-semibold text-[#1a130d] cursor-pointer"
                >
                  Save Details
                </button>
              </div>
            </form>
          )}

          {!editing && (
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <button
                onClick={() =>
                  isSpeaking
                    ? stopGuide()
                    : speakGuide(
                        `${memory!.title}. ${memory!.date}. ${memory!.location}. ${memory!.description}`
                      )
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d4a962] to-[#e4c385] px-5 py-2.5 text-xs font-semibold text-[#1a130d] hover:brightness-110 transition cursor-pointer"
              >
                {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {isSpeaking ? 'Stop Audio Guide' : 'Listen to Audio Guide'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-medium text-[#ede2d2] transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#d8b26e]" />
                  Edit Caption
                </button>
                <button
                  onClick={closeModal}
                  className="inline-flex items-center justify-center rounded-full border border-white/15 hover:bg-white/10 px-4 py-2 text-xs font-medium text-[#d5c6b4] transition cursor-pointer"
                >
                  Continue Tour
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

