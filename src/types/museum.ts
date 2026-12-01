export type RoomId = 'atrium' | 'west' | 'east' | 'conservatory';

export type LightingMood = 'golden' | 'candlelight' | 'daylight';

export type CameraMode = 'third' | 'first';

export type HijabStyleId = 'signature' | 'rose' | 'champagne' | 'emerald' | 'sage' | 'navy' | 'burgundy';

export type AnassSuitId = 'signature' | 'espresso' | 'navy' | 'charcoal' | 'camel';

export interface CharacterAppearance {
  mariamHijab: HijabStyleId;
  anassSuit: AnassSuitId;
  mariamGlbName?: string;
  anassGlbName?: string;
  likenessVersion?: number;
}

export type ArtPalette =
  | 'sunset'
  | 'ocean'
  | 'lavender'
  | 'forest'
  | 'starlight'
  | 'rose'
  | 'amber'
  | 'crimson';

export interface MemoryExhibit {
  id: string;
  room: RoomId;
  slotLabel: string;
  title: string;
  date: string;
  location: string;
  description: string;
  audioScript: string;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number]; // [width, height] in meters
  palette: ArtPalette;
  motif: 'sun' | 'hills' | 'moon' | 'arch' | 'waves' | 'stars' | 'hearts' | 'botanical';
  /** Optional static path under public/photos/ e.g. '/photos/atrium-1.jpg' */
  staticPhotoUrl?: string;
  /** User-uploaded data URL stored in IndexedDB */
  customPhotoUrl?: string;
}

export interface SculptureExhibit {
  id: string;
  room: RoomId;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  audioScript: string;
  position: [number, number, number];
  kind: 'intertwined' | 'globe' | 'orrery' | 'letter';
}

export interface DoorDef {
  id: string;
  label: string;
  fromRoom: RoomId;
  toRoom: RoomId;
  /** Center of doorway opening */
  position: [number, number, number];
  /** Orientation of the wall containing the door ('x' = door spans along X, 'z' = door spans along Z) */
  axis: 'x' | 'z';
  width: number;
  height: number;
  isDouble: boolean;
  style: 'walnut' | 'glass';
}

export interface RoomDef {
  id: RoomId;
  name: string;
  subtitle: string;
  spawn: [number, number, number];
  spawnYaw: number; // radians
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface MuseumSettings {
  museumTitle: string;
  coupleSubtitle: string;
  welcomeQuote: string;
  loveLetterTitle: string;
  loveLetterDate: string;
  loveLetterBody: string;
  loveLetterSignature: string;
  customSongName?: string;
  appearance: CharacterAppearance;
}

export type InteractionTarget =
  | { type: 'memory'; id: string; label: string; subtitle: string; distance: number }
  | { type: 'sculpture'; id: string; label: string; subtitle: string; distance: number }
  | { type: 'door'; id: string; label: string; subtitle: string; isOpen: boolean; distance: number }
  | { type: 'guide'; id: 'anass'; label: string; subtitle: string; distance: number };

export interface GuideMessage {
  id: number;
  title: string;
  text: string;
}

export interface MuseumBackupPayload {
  version: number;
  exportedAt: string;
  settings: MuseumSettings;
  memories: Record<
    string,
    {
      title: string;
      date: string;
      location: string;
      description: string;
      audioScript: string;
      customPhotoUrl?: string;
    }
  >;
}

