import React, { useRef, useState } from 'react';
import {
  Box,
  Check,
  Download,
  Heart,
  ImagePlus,
  Music,
  Navigation,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ANASS_SUIT_PALETTES, HIJAB_PALETTES, ROOMS } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { AnassSuitId, HijabStyleId, RoomId } from '../../types/museum';

type Tab = 'photos' | 'avatars' | 'details' | 'backup';

export const CuratorModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    memories,
    settings,
    customizedCount,
    uploadMemoryPhoto,
    clearMemoryPhoto,
    updateMemory,
    updateSettings,
    updateAppearance,
    mariamModel,
    anassModel,
    uploadCharacterModel,
    removeCharacterModel,
    uploadSong,
    removeSong,
    musicVolume,
    setMusicVolume,
    exportBackup,
    importBackup,
    resetAll,
    teleportToRoom,
    requestPointerLock,
  } = useMuseum();

  const [tab, setTab] = useState<Tab>('photos');
  const [roomFilter, setRoomFilter] = useState<'all' | RoomId>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const batchInputRef = useRef<HTMLInputElement>(null);
  const songInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const mariamGlbRef = useRef<HTMLInputElement>(null);
  const anassGlbRef = useRef<HTMLInputElement>(null);

  if (activeModal?.type !== 'curator') return null;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const close = () => {
    setActiveModal(null);
    setTimeout(() => requestPointerLock(), 80);
  };

  const handleSingleUpload = async (memoryId: string, file: File | undefined) => {
    if (!file) return;
    setBusyId(memoryId);
    try {
      await uploadMemoryPhoto(memoryId, file);
      flash('Photo hung on your 3D museum wall!');
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    // Prefer empty slots first, then overwrite in order
    const emptySlots = memories.filter((m) => !m.customPhotoUrl);
    const targets = [...emptySlots, ...memories.filter((m) => Boolean(m.customPhotoUrl))];

    setBusyId('batch');
    try {
      const count = Math.min(imageFiles.length, targets.length);
      for (let i = 0; i < count; i++) {
        await uploadMemoryPhoto(targets[i].id, imageFiles[i]);
      }
      flash(`Added ${count} personal photo${count === 1 ? '' : 's'} into the gallery!`);
    } finally {
      setBusyId(null);
      if (batchInputRef.current) batchInputRef.current.value = '';
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `our-museum-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('Backup file downloaded!');
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(text);
      flash('Museum restored from backup!');
    } catch {
      flash('Could not import file — please choose a valid museum JSON backup.');
    }
  };

  const filteredMemories =
    roomFilter === 'all' ? memories : memories.filter((m) => m.room === roomFilter);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5"
      onClick={close}
    >
      <div
        className="relative flex flex-col w-full max-w-5xl h-[88vh] rounded-3xl border border-[#d8b26e]/35 bg-[#14100d]/97 shadow-[0_30px_100px_rgba(0,0,0,0.9)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4 bg-[#1a1410]/80">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#d8b26e]">
              <Heart className="w-3.5 h-3.5 fill-[#d8b26e]/40" />
              Curator Studio · Personalize Your Museum
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#fbf3e6]">
              {settings.museumTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs text-emerald-300">
                <Check className="w-3.5 h-3.5" />
                {statusMsg}
              </span>
            )}
            <button
              onClick={close}
              className="rounded-full bg-white/5 hover:bg-white/15 p-2 text-[#e8dccb] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-3 bg-[#120e0b]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['photos', `Gallery Photos (${customizedCount}/${memories.length})`],
                ['avatars', 'Mariam & Anass'],
                ['details', 'Title, Love Letter & Music'],
                ['backup', 'Backup & Share'],
              ] as [Tab, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                  tab === t
                    ? 'bg-[#d8b26e] text-[#1a130d] font-semibold'
                    : 'text-[#cabaa7] hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'photos' && (
            <div className="flex items-center gap-2">
              <input
                ref={batchInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleBatchUpload(e.target.files)}
              />
              <button
                onClick={() => batchInputRef.current?.click()}
                disabled={busyId === 'batch'}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b26e]/45 bg-[#d8b26e]/15 hover:bg-[#d8b26e]/25 px-4 py-1.5 text-xs font-medium text-[#fae7c4] transition cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {busyId === 'batch' ? 'Uploading Photos...' : 'Batch Upload Multiple Photos'}
              </button>
            </div>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'photos' && (
            <div>
              {/* Room Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 mb-5">
                <button
                  onClick={() => setRoomFilter('all')}
                  className={`rounded-full px-3.5 py-1 text-xs transition cursor-pointer ${
                    roomFilter === 'all'
                      ? 'bg-white/15 text-[#fbf3e6]'
                      : 'bg-white/5 text-[#a99884] hover:text-[#e8dccb]'
                  }`}
                >
                  All Rooms ({memories.length})
                </button>
                {ROOMS.map((r) => {
                  const count = memories.filter((m) => m.room === r.id).length;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setRoomFilter(r.id)}
                      className={`rounded-full px-3.5 py-1 text-xs transition cursor-pointer ${
                        roomFilter === r.id
                          ? 'bg-white/15 text-[#fbf3e6]'
                          : 'bg-white/5 text-[#a99884] hover:text-[#e8dccb]'
                      }`}
                    >
                      {r.name} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMemories.map((m) => {
                  const photo = m.customPhotoUrl || m.staticPhotoUrl;
                  const orient = m.size[1] > m.size[0] ? 'Portrait' : m.id === 'forever-2' ? 'Hero Centerpiece' : 'Landscape';
                  return (
                    <div
                      key={m.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const f = e.dataTransfer.files?.[0];
                        if (f && f.type.startsWith('image/')) void handleSingleUpload(m.id, f);
                      }}
                      className="group rounded-2xl border border-white/10 bg-white/[0.03] hover:border-[#d8b26e]/40 p-3.5 flex flex-col gap-3 transition"
                    >
                      {/* Thumbnail / Dropzone */}
                      <div className="relative h-40 w-full overflow-hidden rounded-xl bg-[#0e0b09] border border-white/10">
                        {photo ? (
                          <img src={photo} alt={m.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-center p-3 bg-gradient-to-br from-[#231915] to-[#130f0c]">
                            <ImagePlus className="w-6 h-6 text-[#d8b26e]/65 mb-1.5" />
                            <span className="text-[11px] text-[#baa894]">
                              Drop photo here or click Upload
                            </span>
                          </div>
                        )}
                        <span className="absolute left-2 top-2 rounded-full bg-black/65 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-medium text-[#ebd09c]">
                          {orient}
                        </span>
                        {m.customPhotoUrl && (
                          <button
                            onClick={() => void clearMemoryPhoto(m.id)}
                            title="Remove custom photo"
                            className="absolute right-2 top-2 rounded-full bg-black/65 hover:bg-red-600/80 p-1.5 text-white/80 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Quick Inline Caption Inputs */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#b6a38d]">
                          <span>{m.slotLabel}</span>
                          <span className="font-mono opacity-65">{m.id}</span>
                        </div>
                        <input
                          value={m.title}
                          onChange={(e) => void updateMemory(m.id, { title: e.target.value })}
                          placeholder="Memory title"
                          className="w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-xs font-medium text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={m.date}
                            onChange={(e) => void updateMemory(m.id, { date: e.target.value })}
                            placeholder="Date"
                            className="w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] text-[#d6c8b6] focus:outline-none focus:border-[#d8b26e]"
                          />
                          <input
                            value={m.location}
                            onChange={(e) => void updateMemory(m.id, { location: e.target.value })}
                            placeholder="Location"
                            className="w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] text-[#d6c8b6] focus:outline-none focus:border-[#d8b26e]"
                          />
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-auto flex items-center gap-2 pt-1">
                        <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d8b26e]/20 hover:bg-[#d8b26e]/30 border border-[#d8b26e]/40 px-3 py-2 text-xs font-medium text-[#fae7c4] transition cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" />
                          {busyId === m.id ? 'Saving...' : photo ? 'Change Photo' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleSingleUpload(m.id, e.target.files?.[0])}
                          />
                        </label>
                        <button
                          onClick={() => teleportToRoom(m.room)}
                          title={`Go to ${m.slotLabel}`}
                          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 p-2 text-[#e0d2c0] transition cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'avatars' && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Mariam Hijab & Dress Wardrobe */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#d8b26e]/70 shrink-0 bg-[#231a15]">
                    <img
                      src="/persons/mariam.jpg"
                      alt="Mariam"
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-semibold text-[#fbf3e6] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#e79aa6]" />
                      Mariam’s Hijab &amp; Gallery Wardrobe
                    </h3>
                    <p className="text-xs text-[#baa894]">
                      Starts with Mariam’s signature beaded taupe hijab &amp; black floral outfit — switch styles live in 3D.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(HIJAB_PALETTES) as HijabStyleId[]).map((id) => {
                    const p = HIJAB_PALETTES[id];
                    const selected = (settings.appearance?.mariamHijab ?? 'signature') === id;
                    return (
                      <button
                        key={id}
                        onClick={() => {
                          void updateAppearance({ mariamHijab: id });
                          flash(`Mariam's hijab updated to ${p.name}!`);
                        }}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#e79aa6] bg-[#e79aa6]/15'
                            : 'border-white/10 bg-black/25 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex -space-x-1.5 shrink-0">
                          <span
                            className="w-6 h-6 rounded-full border border-white/30 shadow"
                            style={{ backgroundColor: p.hijab }}
                          />
                          <span
                            className="w-6 h-6 rounded-full border border-white/30 shadow"
                            style={{ backgroundColor: p.dress }}
                          />
                        </div>
                        <span className="text-xs font-medium text-[#f5eadc]">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Anass Museum Guide Suit Wardrobe */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#d8b26e]/70 shrink-0 bg-[#231a15]">
                    <img
                      src="/persons/anass.jpg"
                      alt="Anass"
                      className="w-full h-full object-cover object-[78%_48%]"
                      onError={(e) => {
                        (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-semibold text-[#fbf3e6] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#d8b26e]" />
                      Anass’s Outfit &amp; Guide Blazers
                    </h3>
                    <p className="text-xs text-[#baa894]">
                      Starts with Anass’s signature black 3-button polo — or switch to tailored museum guide blazers.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(ANASS_SUIT_PALETTES) as AnassSuitId[]).map((id) => {
                    const p = ANASS_SUIT_PALETTES[id];
                    const selected = (settings.appearance?.anassSuit ?? 'signature') === id;
                    return (
                      <button
                        key={id}
                        onClick={() => {
                          void updateAppearance({ anassSuit: id });
                          flash(`Anass's blazer updated to ${p.name}!`);
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#d8b26e] bg-[#d8b26e]/15'
                            : 'border-white/10 bg-black/25 hover:bg-white/5'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full border border-white/30 shrink-0 shadow"
                          style={{ backgroundColor: p.blazer }}
                        />
                        <span className="text-xs font-medium text-[#f5eadc]">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom 3D .VRM / .GLB (VRoid Studio / Ready Player Me / Mixamo) Avatar Loader */}
              <div className="rounded-2xl border border-[#d8b26e]/30 bg-[#d8b26e]/[0.05] p-5 space-y-4">
                <div>
                  <h3 className="font-serif-display text-2xl font-semibold text-[#fbf3e6] flex items-center gap-2">
                    <Box className="w-4 h-4 text-[#e3bc76]" />
                    Custom 3D Avatar Models (.vrm / .glb — VRoid, Ready Player Me, Mixamo)
                  </h3>
                  <p className="text-xs leading-relaxed text-[#cfc0ae] mt-1">
                    Upload <code className="text-[#f3cf88]">.vrm</code> (powered by{' '}
                    <code className="text-[#f3cf88]">@pixiv/three-vrm</code> with automatic walking, SpringBone
                    hijab/cloth physics, blinking &amp; lip-sync!) or rigged{' '}
                    <code className="text-[#f3cf88]">.glb</code> models below — or drop{' '}
                    <code className="text-[#f3cf88]">mariam.vrm</code> / <code className="text-[#f3cf88]">mariam.glb</code>{' '}
                    and <code className="text-[#f3cf88]">anass.vrm</code> /{' '}
                    <code className="text-[#f3cf88]">anass.glb</code> into{' '}
                    <code className="text-[#f3cf88]">public/models/</code>.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  {/* Mariam Model card */}
                  <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#fae7ec]">Mariam 3D Model</span>
                      <span className="text-[10px] uppercase tracking-wider text-[#d8b26e]">
                        {mariamModel ? `Custom ${mariamModel.format.toUpperCase()}` : 'Built-in Sculpt'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#baa894] truncate">
                      {settings.appearance?.mariamGlbName ??
                        (mariamModel
                          ? `Loaded from public/models/mariam.${mariamModel.format}`
                          : 'Using anatomically sculpted silk hijab avatar')}
                    </p>
                    <input
                      ref={mariamGlbRef}
                      type="file"
                      accept=".vrm,.glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadCharacterModel('mariam', f).then(() => flash(`Loaded Mariam 3D model (${f.name})!`));
                      }}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => mariamGlbRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#d8b26e]/20 hover:bg-[#d8b26e]/30 border border-[#d8b26e]/40 px-3 py-1.5 text-xs font-medium text-[#fae7c4] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload .vrm / .glb
                      </button>
                      {settings.appearance?.mariamGlbName && (
                        <button
                          onClick={() => void removeCharacterModel('mariam').then(() => flash('Restored built-in Mariam avatar.'))}
                          className="rounded-full border border-white/15 p-1.5 text-[#cbb8a1] hover:bg-white/10 cursor-pointer"
                          title="Revert to built-in avatar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Anass Model card */}
                  <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#f5e3c2]">Anass 3D Model</span>
                      <span className="text-[10px] uppercase tracking-wider text-[#d8b26e]">
                        {anassModel ? `Custom ${anassModel.format.toUpperCase()}` : 'Built-in Sculpt'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#baa894] truncate">
                      {settings.appearance?.anassGlbName ??
                        (anassModel
                          ? `Loaded from public/models/anass.${anassModel.format}`
                          : 'Using anatomically sculpted guide avatar')}
                    </p>
                    <input
                      ref={anassGlbRef}
                      type="file"
                      accept=".vrm,.glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadCharacterModel('anass', f).then(() => flash(`Loaded Anass 3D model (${f.name})!`));
                      }}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => anassGlbRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#d8b26e]/20 hover:bg-[#d8b26e]/30 border border-[#d8b26e]/40 px-3 py-1.5 text-xs font-medium text-[#fae7c4] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload .vrm / .glb
                      </button>
                      {settings.appearance?.anassGlbName && (
                        <button
                          onClick={() => void removeCharacterModel('anass').then(() => flash('Restored built-in Anass avatar.'))}
                          className="rounded-full border border-white/15 p-1.5 text-[#cbb8a1] hover:bg-white/10 cursor-pointer"
                          title="Revert to built-in avatar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'details' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                <h3 className="font-serif-display text-xl font-semibold text-[#fbf3e6]">
                  Museum Entrance Wall & Dedication
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#baa894] mb-1">Museum Title (engraved on 3D wall)</label>
                    <input
                      value={settings.museumTitle}
                      onChange={(e) => void updateSettings({ museumTitle: e.target.value })}
                      placeholder="e.g. ADAM & LINA"
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#baa894] mb-1">Subtitle</label>
                    <input
                      value={settings.coupleSubtitle}
                      onChange={(e) => void updateSettings({ coupleSubtitle: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#baa894] mb-1">Welcome Message</label>
                  <textarea
                    rows={2}
                    value={settings.welcomeQuote}
                    onChange={(e) => void updateSettings({ welcomeQuote: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                <h3 className="font-serif-display text-xl font-semibold text-[#fbf3e6]">
                  Conservatory Love Letter
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#baa894] mb-1">Letter Title</label>
                    <input
                      value={settings.loveLetterTitle}
                      onChange={(e) => void updateSettings({ loveLetterTitle: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#baa894] mb-1">Date / Occasion</label>
                    <input
                      value={settings.loveLetterDate}
                      onChange={(e) => void updateSettings({ loveLetterDate: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#baa894] mb-1">Letter Body</label>
                  <textarea
                    rows={6}
                    value={settings.loveLetterBody}
                    onChange={(e) => void updateSettings({ loveLetterBody: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#baa894] mb-1">Signature</label>
                  <input
                    value={settings.loveLetterSignature}
                    onChange={(e) => void updateSettings({ loveLetterSignature: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-[#fbf3e6] focus:outline-none focus:border-[#d8b26e]"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif-display text-xl font-semibold text-[#fbf3e6] flex items-center gap-2">
                      <Music className="w-4 h-4 text-[#d8b26e]" />
                      Background Music
                    </h3>
                    <p className="text-xs text-[#b8a792]">
                      {settings.customSongName
                        ? `Playing your song: ${settings.customSongName}`
                        : 'Currently playing the built-in romantic ambient piano soundscape.'}
                    </p>
                  </div>
                  <input
                    ref={songInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void uploadSong(f).then(() => flash(`Loaded "${f.name}" as your museum soundtrack!`));
                      }
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => songInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-[#d8b26e]/40 bg-[#d8b26e]/15 hover:bg-[#d8b26e]/25 px-4 py-2 text-xs font-medium text-[#fae7c4] transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Your Song (MP3 / WAV)
                  </button>
                  {settings.customSongName && (
                    <button
                      onClick={() => void removeSong().then(() => flash('Switched back to ambient piano.'))}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-[#cbb8a1] hover:bg-white/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Use Ambient Piano
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <span className="text-xs text-[#baa894] w-16">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                    className="flex-1 accent-[#d8b26e]"
                  />
                  <span className="text-xs text-[#d8b26e] w-10 text-right">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
                <h3 className="font-serif-display text-xl font-semibold text-[#fbf3e6]">
                  Save & Transfer Your Personal Museum
                </h3>
                <p className="text-xs leading-relaxed text-[#c6b6a2]">
                  All photos, captions, your love letter, and custom music are automatically saved locally in this
                  browser. Export a single JSON backup file anytime to keep a copy or open your exact museum on
                  another computer.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={handleDownloadBackup}
                    className="inline-flex items-center gap-2 rounded-full bg-[#d8b26e] hover:bg-[#e5c486] px-5 py-2.5 text-xs font-semibold text-[#1a130d] transition cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Export Museum Backup (.json)
                  </button>

                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => void handleImportBackup(e.target.files?.[0])}
                  />
                  <button
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-5 py-2.5 text-xs font-medium text-[#f2e6d6] transition cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Import Backup (.json)
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#d8b26e]/25 bg-[#d8b26e]/[0.06] p-5 space-y-2">
                <h4 className="font-serif-display text-lg font-semibold text-[#f7e4c1]">
                  Want to host this online as a surprise link for your girlfriend?
                </h4>
                <p className="text-xs leading-relaxed text-[#d4c3ac]">
                  You can also drop your photos directly into <code className="text-[#f3cf88]">public/photos/</code>{' '}
                  and link them in <code className="text-[#f3cf88]">src/data/museumLayout.ts</code> so everyone who
                  opens your deployed link sees all your photos automatically. Check{' '}
                  <code className="text-[#f3cf88]">HOW_TO_ADD_YOUR_PHOTOS.md</code> in the project folder for the
                  2-minute step-by-step guide.
                </p>
              </div>

              <div className="rounded-2xl border border-red-400/20 bg-red-500/[0.05] p-5 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-medium text-red-200">Reset All Customizations</h4>
                  <p className="text-xs text-red-200/70">
                    Clears uploaded photos, captions, love letter edits, and custom music from this browser.
                  </p>
                </div>
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="rounded-full px-3 py-1.5 text-xs text-[#cbb8a1] hover:bg-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        void resetAll().then(() => {
                          setConfirmReset(false);
                          flash('Museum reset to defaults.');
                        });
                      }}
                      className="rounded-full bg-red-600 hover:bg-red-500 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

