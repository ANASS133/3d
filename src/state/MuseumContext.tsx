import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ANASS_ROOM_LINES, DEFAULT_MEMORIES, DEFAULT_SETTINGS, ROOMS } from '../data/museumLayout';
import {
  CameraMode,
  CharacterAppearance,
  GuideMessage,
  InteractionTarget,
  LightingMood,
  MemoryExhibit,
  MuseumSettings,
  RoomDef,
  RoomId,
} from '../types/museum';
import { audioEngine } from '../utils/audioEngine';
import {
  buildBackupJson,
  clearAllSavedMuseumData,
  clearCharacterGlb,
  clearCustomSong,
  loadCharacterGlb,
  loadCustomSong,
  loadSavedMemories,
  loadSavedSettings,
  parseBackupJson,
  processImageFileToDataUrl,
  saveCharacterGlb,
  saveCustomSong,
  saveMemoriesMap,
  saveSettings,
  StoredMemoryPatch,
} from '../utils/storage';

export type ActiveModal =
  | null
  | { type: 'memory'; id: string }
  | { type: 'sculpture'; id: string }
  | { type: 'curator'; focusMemoryId?: string }
  | { type: 'map' };

export interface MobileInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward positive)
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
}

export interface MariamMotionState {
  x: number;
  y: number;
  z: number;
  facingYaw: number;
  speed: number;
  cameraDistance: number;
}

export interface AnassMotionState {
  x: number;
  z: number;
  facingYaw: number;
  teleportNonce: number;
}

interface MuseumContextValue {
  settings: MuseumSettings;
  memories: MemoryExhibit[];
  activeRoom: RoomDef;
  setActiveRoom: (room: RoomDef) => void;
  lightingMood: LightingMood;
  setLightingMood: (mood: LightingMood) => void;
  cameraMode: CameraMode;
  toggleCameraMode: () => void;
  holdingHands: boolean;
  toggleHoldingHands: () => void;
  cinematicPost: boolean;
  toggleCinematicPost: () => void;
  mariamModel: { url: string; format: 'vrm' | 'glb' } | null;
  anassModel: { url: string; format: 'vrm' | 'glb' } | null;
  updateAppearance: (patch: Partial<CharacterAppearance>) => Promise<void>;
  uploadCharacterModel: (who: 'mariam' | 'anass', file: File) => Promise<void>;
  removeCharacterModel: (who: 'mariam' | 'anass') => Promise<void>;
  guideMessage: GuideMessage | null;
  askAnass: (roomId?: RoomId, speak?: boolean) => void;
  dismissGuideMessage: () => void;
  openDoors: Record<string, boolean>;
  toggleDoor: (id: string) => void;
  interactionTarget: InteractionTarget | null;
  setInteractionTarget: (t: InteractionTarget | null) => void;
  activeModal: ActiveModal;
  setActiveModal: (m: ActiveModal) => void;
  hasEntered: boolean;
  enterMuseum: () => void;
  isPointerLocked: boolean;
  setIsPointerLocked: (locked: boolean) => void;
  isMobileControls: boolean;
  setIsMobileControls: (v: boolean) => void;
  musicEnabled: boolean;
  toggleMusic: () => void;
  musicVolume: number;
  setMusicVolume: (v: number) => void;
  isSpeaking: boolean;
  speakGuide: (text: string) => void;
  stopGuide: () => void;
  customizedCount: number;
  interactWithTarget: () => void;
  teleportToRoom: (roomId: RoomId) => void;
  updateMemory: (id: string, patch: Partial<StoredMemoryPatch>) => Promise<void>;
  uploadMemoryPhoto: (id: string, file: File) => Promise<void>;
  clearMemoryPhoto: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<MuseumSettings>) => Promise<void>;
  uploadSong: (file: File) => Promise<void>;
  removeSong: () => Promise<void>;
  exportBackup: () => string;
  importBackup: (json: string) => Promise<void>;
  resetAll: () => Promise<void>;
  playerPosRef: React.MutableRefObject<{ x: number; y: number; z: number; yaw: number }>;
  mariamStateRef: React.MutableRefObject<MariamMotionState>;
  anassStateRef: React.MutableRefObject<AnassMotionState>;
  teleportRequestRef: React.MutableRefObject<{ x: number; y: number; z: number; yaw: number } | null>;
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  requestPointerLock: () => void;
}

const MuseumContext = createContext<MuseumContextValue | null>(null);

export const MuseumProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<MuseumSettings>(DEFAULT_SETTINGS);
  const [memories, setMemories] = useState<MemoryExhibit[]>(DEFAULT_MEMORIES);
  const [savedPatches, setSavedPatches] = useState<Record<string, StoredMemoryPatch>>({});
  const [activeRoom, setActiveRoomState] = useState<RoomDef>(ROOMS[0]);
  const [lightingMood, setLightingMood] = useState<LightingMood>('golden');
  const [cameraMode, setCameraMode] = useState<CameraMode>('third');
  const [holdingHands, setHoldingHands] = useState(false);
  const [cinematicPost, setCinematicPost] = useState(true);
  const [mariamModel, setMariamModel] = useState<{ url: string; format: 'vrm' | 'glb' } | null>(null);
  const [anassModel, setAnassModel] = useState<{ url: string; format: 'vrm' | 'glb' } | null>(null);
  const [guideMessage, setGuideMessage] = useState<GuideMessage | null>(null);
  const [openDoors, setOpenDoors] = useState<Record<string, boolean>>({});
  const [interactionTarget, setInteractionTarget] = useState<InteractionTarget | null>(null);
  const [activeModal, setActiveModalState] = useState<ActiveModal>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [isMobileControls, setIsMobileControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && window.innerWidth < 1024);
  });

  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(0.45);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const playerPosRef = useRef({ x: 0, y: 1.0, z: 3.2, yaw: 0 });
  const mariamStateRef = useRef<MariamMotionState>({
    x: 0,
    y: 0,
    z: 3.2,
    facingYaw: Math.PI, // facing -Z initially
    speed: 0,
    cameraDistance: 3.1,
  });
  const anassStateRef = useRef<AnassMotionState>({
    x: 1.15,
    z: 3.35,
    facingYaw: Math.PI,
    teleportNonce: 0,
  });
  const guideLineIndexRef = useRef<Record<string, number>>({});
  const guideTimerRef = useRef<number | null>(null);
  const guideMsgSeqRef = useRef(1);
  const teleportRequestRef = useRef<{ x: number; y: number; z: number; yaw: number } | null>(null);
  const mobileInputRef = useRef<MobileInputState>({
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    sprint: false,
  });

  // Load persisted data from IndexedDB on mount (+ check optional static public/models/*.glb)
  useEffect(() => {
    let mounted = true;
    let mObjUrl: string | null = null;
    let aObjUrl: string | null = null;

    const probeStaticGlb = async (path: string): Promise<string | null> => {
      try {
        const res = await fetch(path, { method: 'HEAD' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html')) return path;
      } catch {
        // Ignore when file not present
      }
      return null;
    };

    (async () => {
      const [loadedSettings, loadedPatches, loadedSong, loadedMariamGlb, loadedAnassGlb] =
        await Promise.all([
          loadSavedSettings(),
          loadSavedMemories(),
          loadCustomSong(),
          loadCharacterGlb('mariam'),
          loadCharacterGlb('anass'),
        ]);
      if (!mounted) return;
      if (loadedSettings) {
        const savedApp = loadedSettings.appearance;
        const upgradedAppearance =
          !savedApp || (savedApp.likenessVersion ?? 0) < 2
            ? {
                ...DEFAULT_SETTINGS.appearance,
                mariamGlbName: savedApp?.mariamGlbName,
                anassGlbName: savedApp?.anassGlbName,
                likenessVersion: 2,
              }
            : {
                ...DEFAULT_SETTINGS.appearance,
                ...savedApp,
              };

        setSettings({
          ...DEFAULT_SETTINGS,
          ...loadedSettings,
          appearance: upgradedAppearance,
        });
      }
      if (loadedPatches && Object.keys(loadedPatches).length > 0) {
        setSavedPatches(loadedPatches);
        setMemories(
          DEFAULT_MEMORIES.map((m) => ({
            ...m,
            ...(loadedPatches[m.id] ?? {}),
          }))
        );
      }
      if (loadedSong) {
        audioEngine.setCustomSongBlob(loadedSong.blob);
        setSettings((prev) => ({ ...prev, customSongName: loadedSong.name }));
      }

      if (loadedMariamGlb) {
        mObjUrl = URL.createObjectURL(loadedMariamGlb.blob);
        const fmt = loadedMariamGlb.name.toLowerCase().endsWith('.vrm') ? 'vrm' : 'glb';
        setMariamModel({ url: mObjUrl, format: fmt });
        setSettings((prev) => ({
          ...prev,
          appearance: { ...prev.appearance, mariamGlbName: loadedMariamGlb.name },
        }));
      } else {
        const staticVrm = await probeStaticGlb('/models/mariam.vrm');
        if (mounted && staticVrm) {
          setMariamModel({ url: staticVrm, format: 'vrm' });
        } else {
          const staticM = await probeStaticGlb('/models/mariam.glb');
          if (mounted && staticM) setMariamModel({ url: staticM, format: 'glb' });
        }
      }

      if (loadedAnassGlb) {
        aObjUrl = URL.createObjectURL(loadedAnassGlb.blob);
        const fmt = loadedAnassGlb.name.toLowerCase().endsWith('.vrm') ? 'vrm' : 'glb';
        setAnassModel({ url: aObjUrl, format: fmt });
        setSettings((prev) => ({
          ...prev,
          appearance: { ...prev.appearance, anassGlbName: loadedAnassGlb.name },
        }));
      } else {
        const staticVrm = await probeStaticGlb('/models/anass.vrm');
        if (mounted && staticVrm) {
          setAnassModel({ url: staticVrm, format: 'vrm' });
        } else {
          const staticA = await probeStaticGlb('/models/anass.glb');
          if (mounted && staticA) setAnassModel({ url: staticA, format: 'glb' });
        }
      }
    })();

    return () => {
      mounted = false;
      if (mObjUrl) URL.revokeObjectURL(mObjUrl);
      if (aObjUrl) URL.revokeObjectURL(aObjUrl);
    };
  }, []);

  const setActiveModal = useCallback((m: ActiveModal) => {
    setActiveModalState(m);
    if (m !== null && document.pointerLockElement) {
      document.exitPointerLock();
    }
    if (m === null) {
      audioEngine.stopSpeech();
      setIsSpeaking(false);
    }
  }, []);

  const requestPointerLock = useCallback(() => {
    if (isMobileControls) return;
    const canvas = document.querySelector('canvas');
    if (canvas && document.pointerLockElement !== canvas) {
      try {
        canvas.requestPointerLock();
      } catch {
        // Ignore browser pointer lock rejection
      }
    }
  }, [isMobileControls]);

  const toggleCameraMode = useCallback(() => {
    setCameraMode((prev) => (prev === 'third' ? 'first' : 'third'));
  }, []);

  const toggleHoldingHands = useCallback(() => {
    setHoldingHands((prev) => {
      const next = !prev;
      audioEngine.playInspectChime();
      return next;
    });
  }, []);

  const toggleCinematicPost = useCallback(() => {
    setCinematicPost((prev) => !prev);
  }, []);

  const dismissGuideMessage = useCallback(() => {
    if (guideTimerRef.current !== null) {
      window.clearTimeout(guideTimerRef.current);
      guideTimerRef.current = null;
    }
    setGuideMessage(null);
  }, []);

  const showGuideLine = useCallback((roomId: RoomId, speak = false) => {
    const pack = ANASS_ROOM_LINES[roomId] ?? ANASS_ROOM_LINES.atrium;
    const idx = guideLineIndexRef.current[roomId] ?? 0;
    const text = pack.lines[idx % pack.lines.length];
    guideLineIndexRef.current[roomId] = idx + 1;

    const msg: GuideMessage = {
      id: guideMsgSeqRef.current++,
      title: pack.title,
      text,
    };
    setGuideMessage(msg);
    if (guideTimerRef.current !== null) {
      window.clearTimeout(guideTimerRef.current);
    }
    guideTimerRef.current = window.setTimeout(() => {
      setGuideMessage(null);
      guideTimerRef.current = null;
    }, 9500);

    if (speak) {
      setIsSpeaking(true);
      const ok = audioEngine.speak(text, () => setIsSpeaking(false));
      if (!ok) setIsSpeaking(false);
    }
  }, []);

  const askAnass = useCallback(
    (roomId?: RoomId, speak = false) => {
      audioEngine.playInspectChime();
      showGuideLine(roomId ?? activeRoom.id, speak);
    },
    [activeRoom.id, showGuideLine]
  );

  const setActiveRoom = useCallback(
    (room: RoomDef) => {
      setActiveRoomState((prev) => {
        if (prev.id !== room.id && hasEntered) {
          showGuideLine(room.id, false);
        }
        return room;
      });
    },
    [hasEntered, showGuideLine]
  );

  const enterMuseum = useCallback(() => {
    setHasEntered(true);
    setMusicEnabled(true);
    audioEngine.startMusic();
    showGuideLine('atrium', false);
    setTimeout(() => {
      requestPointerLock();
    }, 60);
  }, [requestPointerLock, showGuideLine]);

  const toggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      if (next) audioEngine.startMusic();
      else audioEngine.stopMusic();
      return next;
    });
  }, []);

  const setMusicVolume = useCallback((v: number) => {
    setMusicVolumeState(v);
    audioEngine.setVolume(v);
  }, []);

  const speakGuide = useCallback((text: string) => {
    setIsSpeaking(true);
    const ok = audioEngine.speak(text, () => setIsSpeaking(false));
    if (!ok) setIsSpeaking(false);
  }, []);

  const stopGuide = useCallback(() => {
    audioEngine.stopSpeech();
    setIsSpeaking(false);
  }, []);

  const toggleDoor = useCallback((id: string) => {
    setOpenDoors((prev) => {
      const nextOpen = !prev[id];
      audioEngine.playDoorSound(nextOpen);
      return { ...prev, [id]: nextOpen };
    });
  }, []);

  const interactWithTarget = useCallback(() => {
    if (!interactionTarget || activeModal) return;
    if (interactionTarget.type === 'door') {
      toggleDoor(interactionTarget.id);
    } else if (interactionTarget.type === 'memory') {
      audioEngine.playInspectChime();
      setActiveModal({ type: 'memory', id: interactionTarget.id });
    } else if (interactionTarget.type === 'sculpture') {
      audioEngine.playInspectChime();
      setActiveModal({ type: 'sculpture', id: interactionTarget.id });
    } else if (interactionTarget.type === 'guide') {
      askAnass(activeRoom.id, true);
    }
  }, [interactionTarget, activeModal, toggleDoor, setActiveModal, askAnass, activeRoom.id]);

  const teleportToRoom = useCallback(
    (roomId: RoomId) => {
      const room = ROOMS.find((r) => r.id === roomId);
      if (!room) return;
      teleportRequestRef.current = {
        x: room.spawn[0],
        y: room.spawn[1],
        z: room.spawn[2],
        yaw: room.spawnYaw,
      };
      anassStateRef.current.teleportNonce += 1;
      setActiveRoomState(room);
      showGuideLine(room.id, false);
      setActiveModal(null);
      if (hasEntered) {
        setTimeout(() => requestPointerLock(), 80);
      }
    },
    [hasEntered, requestPointerLock, setActiveModal, showGuideLine]
  );

  const updateMemory = useCallback(
    async (id: string, patch: Partial<StoredMemoryPatch>) => {
      const nextMap: Record<string, StoredMemoryPatch> = {
        ...savedPatches,
        [id]: { ...(savedPatches[id] ?? {}), ...patch },
      };
      setSavedPatches(nextMap);
      setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
      await saveMemoriesMap(nextMap);
    },
    [savedPatches]
  );

  const uploadMemoryPhoto = useCallback(
    async (id: string, file: File) => {
      const dataUrl = await processImageFileToDataUrl(file, 1600);
      await updateMemory(id, { customPhotoUrl: dataUrl });
    },
    [updateMemory]
  );

  const clearMemoryPhoto = useCallback(
    async (id: string) => {
      const current = { ...(savedPatches[id] ?? {}) };
      delete current.customPhotoUrl;
      const nextMap = { ...savedPatches, [id]: current };
      setSavedPatches(nextMap);
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, customPhotoUrl: undefined } : m))
      );
      await saveMemoriesMap(nextMap);
    },
    [savedPatches]
  );

  const updateSettings = useCallback(
    async (patch: Partial<MuseumSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
    },
    [settings]
  );

  const updateAppearance = useCallback(
    async (patch: Partial<CharacterAppearance>) => {
      const next: MuseumSettings = {
        ...settings,
        appearance: { ...settings.appearance, ...patch },
      };
      setSettings(next);
      await saveSettings(next);
    },
    [settings]
  );

  const uploadCharacterModel = useCallback(
    async (who: 'mariam' | 'anass', file: File) => {
      await saveCharacterGlb(who, file, file.name);
      const url = URL.createObjectURL(file);
      const format: 'vrm' | 'glb' = file.name.toLowerCase().endsWith('.vrm') ? 'vrm' : 'glb';
      if (who === 'mariam') {
        setMariamModel((prev) => {
          if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url);
          return { url, format };
        });
        await updateAppearance({ mariamGlbName: file.name });
      } else {
        setAnassModel((prev) => {
          if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url);
          return { url, format };
        });
        await updateAppearance({ anassGlbName: file.name });
      }
    },
    [updateAppearance]
  );

  const removeCharacterModel = useCallback(
    async (who: 'mariam' | 'anass') => {
      await clearCharacterGlb(who);
      if (who === 'mariam') {
        setMariamModel((prev) => {
          if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url);
          return null;
        });
        await updateAppearance({ mariamGlbName: undefined });
      } else {
        setAnassModel((prev) => {
          if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url);
          return null;
        });
        await updateAppearance({ anassGlbName: undefined });
      }
    },
    [updateAppearance]
  );

  const uploadSong = useCallback(
    async (file: File) => {
      await saveCustomSong(file, file.name);
      audioEngine.setCustomSongBlob(file);
      await updateSettings({ customSongName: file.name });
      if (!musicEnabled) {
        setMusicEnabled(true);
        audioEngine.startMusic();
      }
    },
    [musicEnabled, updateSettings]
  );

  const removeSong = useCallback(async () => {
    await clearCustomSong();
    audioEngine.setCustomSongBlob(null);
    await updateSettings({ customSongName: undefined });
  }, [updateSettings]);

  const exportBackup = useCallback(() => buildBackupJson(settings, memories), [settings, memories]);

  const importBackup = useCallback(async (json: string) => {
    const payload = parseBackupJson(json);
    const mergedSettings: MuseumSettings = { ...DEFAULT_SETTINGS, ...payload.settings };
    setSettings(mergedSettings);
    await saveSettings(mergedSettings);

    const nextPatches: Record<string, StoredMemoryPatch> = {};
    for (const [id, data] of Object.entries(payload.memories)) {
      nextPatches[id] = {
        title: data.title,
        date: data.date,
        location: data.location,
        description: data.description,
        audioScript: data.audioScript,
        customPhotoUrl: data.customPhotoUrl,
      };
    }
    setSavedPatches(nextPatches);
    setMemories(DEFAULT_MEMORIES.map((m) => ({ ...m, ...(nextPatches[m.id] ?? {}) })));
    await saveMemoriesMap(nextPatches);
  }, []);

  const resetAll = useCallback(async () => {
    await clearAllSavedMuseumData();
    audioEngine.setCustomSongBlob(null);
    setMariamModel(null);
    setAnassModel(null);
    setSettings(DEFAULT_SETTINGS);
    setSavedPatches({});
    setMemories(DEFAULT_MEMORIES);
  }, []);

  const customizedCount = memories.filter((m) => Boolean(m.customPhotoUrl || m.staticPhotoUrl)).length;

  return (
    <MuseumContext.Provider
      value={{
        settings,
        memories,
        activeRoom,
        setActiveRoom,
        lightingMood,
        setLightingMood,
        cameraMode,
        toggleCameraMode,
        holdingHands,
        toggleHoldingHands,
        cinematicPost,
        toggleCinematicPost,
        mariamModel,
        anassModel,
        updateAppearance,
        uploadCharacterModel,
        removeCharacterModel,
        guideMessage,
        askAnass,
        dismissGuideMessage,
        openDoors,
        toggleDoor,
        interactionTarget,
        setInteractionTarget,
        activeModal,
        setActiveModal,
        hasEntered,
        enterMuseum,
        isPointerLocked,
        setIsPointerLocked,
        isMobileControls,
        setIsMobileControls,
        musicEnabled,
        toggleMusic,
        musicVolume,
        setMusicVolume,
        isSpeaking,
        speakGuide,
        stopGuide,
        customizedCount,
        interactWithTarget,
        teleportToRoom,
        updateMemory,
        uploadMemoryPhoto,
        clearMemoryPhoto,
        updateSettings,
        uploadSong,
        removeSong,
        exportBackup,
        importBackup,
        resetAll,
        playerPosRef,
        mariamStateRef,
        anassStateRef,
        teleportRequestRef,
        mobileInputRef,
        requestPointerLock,
      }}
    >
      {children}
    </MuseumContext.Provider>
  );
};

export function useMuseum(): MuseumContextValue {
  const ctx = useContext(MuseumContext);
  if (!ctx) throw new Error('useMuseum must be used inside MuseumProvider');
  return ctx;
}

