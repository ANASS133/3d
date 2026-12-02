import {
  AnassSuitId,
  DoorDef,
  HijabStyleId,
  MemoryExhibit,
  MuseumSettings,
  RoomDef,
  SculptureExhibit,
} from '../types/museum';

export const WALL_HEIGHT = 4.6;
export const WALL_THICKNESS = 0.4;

export const HIJAB_PALETTES: Record<
  HijabStyleId,
  {
    name: string;
    hijab: string;
    hijabSheen: string;
    inner: string;
    coat: string;
    dress: string;
    floralPanel?: boolean;
    beadedTrim?: boolean;
  }
> = {
  signature: {
    name: 'Mariam’s Signature (Mocha Taupe & Floral)',
    hijab: '#86705d',
    hijabSheen: '#bfa995',
    inner: '#4b3a2e',
    coat: '#1a1a1d',
    dress: '#17171a',
    floralPanel: true,
    beadedTrim: false,
  },
  rose: {
    name: 'Dusty Rose Silk',
    hijab: '#c88792',
    hijabSheen: '#f4c5cd',
    inner: '#8c535f',
    coat: '#b2727e',
    dress: '#f5ede2',
    beadedTrim: true,
  },
  champagne: {
    name: 'Champagne Ivory',
    hijab: '#dfd0b8',
    hijabSheen: '#fff7e8',
    inner: '#a38f73',
    coat: '#c9b496',
    dress: '#faf5ec',
    beadedTrim: true,
  },
  emerald: {
    name: 'Emerald Satin',
    hijab: '#2e6656',
    hijabSheen: '#7cc2ac',
    inner: '#1c4237',
    coat: '#265347',
    dress: '#f4eee4',
  },
  sage: {
    name: 'Soft Sage',
    hijab: '#8ca18b',
    hijabSheen: '#d0e2cf',
    inner: '#5a6e5a',
    coat: '#768c76',
    dress: '#f6f1e8',
  },
  navy: {
    name: 'Midnight Silk',
    hijab: '#2a3a59',
    hijabSheen: '#7f99c9',
    inner: '#182338',
    coat: '#23304a',
    dress: '#f2ece3',
  },
  burgundy: {
    name: 'Royal Burgundy',
    hijab: '#752b3b',
    hijabSheen: '#cf7d8d',
    inner: '#4c1a25',
    coat: '#632331',
    dress: '#f6eee4',
  },
};

export const ANASS_SUIT_PALETTES: Record<
  AnassSuitId,
  {
    name: string;
    blazer: string;
    blazerSheen: string;
    trousers: string;
    shirt: string;
    accent: string;
    isPolo?: boolean;
  }
> = {
  signature: {
    name: 'Anass’s Signature Black Polo',
    blazer: '#19191c',
    blazerSheen: '#45454d',
    trousers: '#232429',
    shirt: '#161618',
    accent: '#c8ccd4',
    isPolo: true,
  },
  espresso: {
    name: 'Warm Espresso Blazer',
    blazer: '#2b2420',
    blazerSheen: '#6b594e',
    trousers: '#3e3631',
    shirt: '#f5efe6',
    accent: '#e0ba72',
  },
  navy: {
    name: 'Midnight Navy Blazer',
    blazer: '#1f2a40',
    blazerSheen: '#536891',
    trousers: '#2d374a',
    shirt: '#f7f3ec',
    accent: '#dfb870',
  },
  charcoal: {
    name: 'Gallery Charcoal Blazer',
    blazer: '#2d2f33',
    blazerSheen: '#6e737d',
    trousers: '#42454a',
    shirt: '#f5f2ed',
    accent: '#d9b574',
  },
  camel: {
    name: 'Tailored Camel Blazer',
    blazer: '#9e7955',
    blazerSheen: '#d6b490',
    trousers: '#3b332d',
    shirt: '#faf5ec',
    accent: '#402c1f',
  },
};

export const DEFAULT_SETTINGS: MuseumSettings = {
  museumTitle: 'ANASS & MARIAM',
  coupleSubtitle: 'A Private Gallery of Our Favorite Moments',
  welcomeQuote:
    'Welcome, Mariam — Anass is right beside you to guide you through every room of our story. Walk freely, hold hands, open doors, and hang your favorite photos on these walls.',
  loveLetterTitle: 'To My Dearest Mariam',
  loveLetterDate: 'Forever & Always',
  loveLetterBody:
    'Dear Mariam,\n\nI built this quiet little museum so that our favorite moments always have a home of their own — and so I can always walk right beside you through every chapter of us.\n\nFrom the first smile we shared to every ordinary afternoon that somehow turned unforgettable, exploring life with you is the greatest exhibition I could ever ask for.\n\nReplace any frame on these walls with our favorite photos — this gallery belongs to you, now and always.',
  loveLetterSignature: 'Forever yours, Anass',
  appearance: {
    mariamHijab: 'signature',
    anassSuit: 'signature',
    likenessVersion: 2,
  },
};

export const ANASS_ROOM_LINES: Record<string, { title: string; lines: string[] }> = {
  atrium: {
    title: 'Anass · Grand Atrium',
    lines: [
      'Welcome to our museum, Mariam! Walk slowly around the Atrium — right here in the center is "Intertwined", for the two of us.',
      'Whenever you see a golden frame you like, step close and press E to inspect it or hang one of our favorite photos.',
      'There are three doors around us: the West Wing for our adventures, the East Wing for quiet nights, and straight ahead is The Conservatory.',
    ],
  },
  west: {
    title: 'Anass · West Wing Guide',
    lines: [
      'Here we are in the West Wing — Adventures & Places! This golden globe in the center is called "Everywhere With You".',
      'Every place we visit feels brighter when I am walking next to you, Mariam. Pick any frame here for our favorite trips and outings.',
      'Take your time exploring the West Wing — I am right here beside you whenever you are ready to head back.',
    ],
  },
  east: {
    title: 'Anass · East Wing Guide',
    lines: [
      'Welcome to the East Wing, Mariam — dedicated to Little Things & Quiet Nights.',
      'Look at the celestial orrery glowing in the middle, "Written in the Stars". Try switching the lighting to Starry Night from the top bar!',
      'This wing is my favorite for our cozy memories, silly moments, and late-night talks.',
    ],
  },
  conservatory: {
    title: 'Anass · The Conservatory',
    lines: [
      'You found my favorite room, Mariam — The Conservatory, under the fairy lights and glass roof.',
      'Right past the candlelit reflecting pool, I left a personal Love Letter on the marble lectern just for you. Step up and press E to read it!',
      'And on the main wall ahead is our grand centerpiece frame — saved for our absolute favorite photo together.',
    ],
  },
};

export const ROOMS: RoomDef[] = [
  {
    id: 'atrium',
    name: 'Grand Atrium',
    subtitle: 'The Beginning',
    spawn: [0, 1.0, 3.2],
    spawnYaw: 0,
    bounds: { minX: -7, maxX: 7, minZ: -6, maxZ: 6 },
  },
  {
    id: 'west',
    name: 'West Wing',
    subtitle: 'Adventures & Places',
    spawn: [-9.2, 1.0, 0],
    spawnYaw: Math.PI / 2,
    bounds: { minX: -19, maxX: -7, minZ: -6, maxZ: 6 },
  },
  {
    id: 'east',
    name: 'East Wing',
    subtitle: 'Little Things & Quiet Nights',
    spawn: [9.2, 1.0, 0],
    spawnYaw: -Math.PI / 2,
    bounds: { minX: 7, maxX: 19, minZ: -6, maxZ: 6 },
  },
  {
    id: 'conservatory',
    name: 'The Conservatory',
    subtitle: 'Forever & Always',
    spawn: [0, 1.0, -7.8],
    spawnYaw: 0,
    bounds: { minX: -7, maxX: 7, minZ: -17, maxZ: -6 },
  },
];

export const DOORS: DoorDef[] = [
  {
    id: 'door-west',
    label: 'West Wing — Adventures & Places',
    fromRoom: 'atrium',
    toRoom: 'west',
    position: [-7, 0, 0],
    axis: 'z',
    width: 2.2,
    height: 3.0,
    isDouble: true,
    style: 'walnut',
  },
  {
    id: 'door-east',
    label: 'East Wing — Little Things & Quiet Nights',
    fromRoom: 'atrium',
    toRoom: 'east',
    position: [7, 0, 0],
    axis: 'z',
    width: 2.2,
    height: 3.0,
    isDouble: true,
    style: 'walnut',
  },
  {
    id: 'door-conservatory',
    label: 'The Conservatory — Forever & Always',
    fromRoom: 'atrium',
    toRoom: 'conservatory',
    position: [0, 0, -6],
    axis: 'x',
    width: 3.2,
    height: 3.3,
    isDouble: true,
    style: 'glass',
  },
];

export const SCULPTURES: SculptureExhibit[] = [
  {
    id: 'sculpture-atrium',
    room: 'atrium',
    title: 'Intertwined',
    subtitle: 'Centerpiece Bronze & Gold Ribbon Sculpture',
    date: 'Day One',
    description:
      'Two golden paths curving in harmony around a shared center — a symbol of two lives meeting and moving together in effortless rhythm.',
    audioScript:
      'Welcome to the Grand Atrium. Before you stands Intertwined, a luminous twin-ribbon sculpture representing two paths that met and began moving together in harmony.',
    position: [0, 0, 0],
    kind: 'intertwined',
  },
  {
    id: 'sculpture-west',
    room: 'west',
    title: 'Everywhere With You',
    subtitle: 'Brass Armillary Sphere & Travel Compass',
    date: 'All Our Miles',
    description:
      'Inspired by antique celestial navigators, this golden globe celebrates every city, road trip, sunset horizon, and future destination waiting on our map.',
    audioScript:
      'In the heart of the West Wing rests Everywhere With You — a golden armillary globe celebrating every journey you have taken together and all the places still waiting to be discovered.',
    position: [-13, 0, 0],
    kind: 'globe',
  },
  {
    id: 'sculpture-east',
    room: 'east',
    title: 'Written in the Stars',
    subtitle: 'Twilight Celestial Orrery',
    date: 'Under One Sky',
    description:
      'Delicate brass orbits cradling warm starlight spheres — a quiet tribute to late-night conversations, stargazing, and all the little moments that feel timeless.',
    audioScript:
      'Welcome to the East Wing. This celestial orrery, titled Written in the Stars, honors the quiet evenings, midnight talks, and small everyday moments that shine brightest.',
    position: [13, 0, 0],
    kind: 'orrery',
  },
  {
    id: 'sculpture-letter',
    room: 'conservatory',
    title: 'Our Love Letter',
    subtitle: 'Editable Personal Note on Marble Lectern',
    date: 'Always',
    description:
      'A personal letter waiting beneath the conservatory lights. Open it to read, or customize every word inside the Curator Studio.',
    audioScript:
      'Here in the Conservatory stands a personal letter written especially for the two of you. You can edit this letter anytime in the Curator Studio.',
    position: [0, 0, -14.2],
    kind: 'letter',
  },
];

export const DEFAULT_MEMORIES: MemoryExhibit[] = [
  // ================= GRAND ATRIUM (8 Frames) =================
  {
    id: 'atrium-1',
    room: 'atrium',
    slotLabel: 'Atrium · West Wall I',
    title: 'The Day Everything Changed',
    date: 'Chapter I',
    location: 'Where We First Met',
    description:
      'Upload the photo that marks the beginning of your story. The first glance, the first coffee, or the first smile you still replay in your mind.',
    audioScript:
      'The Day Everything Changed. This opening frame is reserved for the beginning of your story — click Customize to hang your own photograph here.',
    position: [-6.78, 1.98, -3.55],
    rotation: [0, Math.PI / 2, 0],
    size: [1.6, 1.15],
    palette: 'sunset',
    motif: 'sun',
  },
  {
    id: 'atrium-2',
    room: 'atrium',
    slotLabel: 'Atrium · West Wall II',
    title: 'Our First Date',
    date: 'Chapter II',
    location: 'A Table For Two',
    description:
      'Hours felt like minutes. Replace this frame with a favorite snapshot from one of your very first outings together.',
    audioScript:
      'Our First Date. A frame dedicated to those unforgettable early hours when time seemed to stand still.',
    position: [-6.78, 1.98, 3.55],
    rotation: [0, Math.PI / 2, 0],
    size: [1.6, 1.15],
    palette: 'rose',
    motif: 'arch',
  },
  {
    id: 'atrium-3',
    room: 'atrium',
    slotLabel: 'Atrium · East Wall I',
    title: 'My Favorite Smile',
    date: 'Timeless',
    location: 'Right Next to Me',
    description:
      'That candid photograph that makes your heart skip every single time you unlock your phone.',
    audioScript:
      'My Favorite Smile. Every gallery needs a portrait that stops you in your tracks — place your favorite candid photo of her here.',
    position: [6.78, 1.98, -3.55],
    rotation: [0, -Math.PI / 2, 0],
    size: [1.6, 1.15],
    palette: 'amber',
    motif: 'hearts',
  },
  {
    id: 'atrium-4',
    room: 'atrium',
    slotLabel: 'Atrium · East Wall II',
    title: 'Golden Hour Together',
    date: 'Warm Light',
    location: 'Chasing Sunsets',
    description:
      'Soft light, warm air, and nowhere else we would rather be. Add one of your favorite golden-hour portraits here.',
    audioScript:
      'Golden Hour Together. Bathed in late afternoon light, this frame celebrates the warmth you bring to each other.',
    position: [6.78, 1.98, 3.55],
    rotation: [0, -Math.PI / 2, 0],
    size: [1.6, 1.15],
    palette: 'sunset',
    motif: 'hills',
  },
  {
    id: 'atrium-5',
    room: 'atrium',
    slotLabel: 'Atrium · North Wall Left',
    title: 'Caught Laughing',
    date: 'Pure Joy',
    location: 'An Unscripted Moment',
    description:
      'Not posed, not planned — just genuine laughter frozen in time. Perfect for a playful photo of the two of you.',
    audioScript:
      'Caught Laughing. Sometimes the blurriest, most unscripted snapshots become the pieces we treasure most.',
    position: [-4.2, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.55, 1.15],
    palette: 'lavender',
    motif: 'botanical',
  },
  {
    id: 'atrium-6',
    room: 'atrium',
    slotLabel: 'Atrium · North Wall Right',
    title: 'Hand in Hand',
    date: 'Side by Side',
    location: 'Every Step Forward',
    description:
      'A quiet reminder that even the simplest walk becomes an adventure when we hold hands.',
    audioScript:
      'Hand in Hand. Flanking the entrance to the Conservatory, this frame honors every step taken side by side.',
    position: [4.2, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.55, 1.15],
    palette: 'ocean',
    motif: 'waves',
  },
  {
    id: 'atrium-7',
    room: 'atrium',
    slotLabel: 'Atrium · Entrance Left',
    title: 'Portrait of You',
    date: 'My Muse',
    location: 'Always Radiant',
    description:
      'A vertical portrait frame right at the museum entrance — ideal for your absolute favorite solo portrait of her.',
    audioScript:
      'Portrait of You. Positioned beside the entrance plaque, this vertical frame awaits your favorite portrait.',
    position: [-4.6, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.15, 1.5],
    palette: 'rose',
    motif: 'botanical',
  },
  {
    id: 'atrium-8',
    room: 'atrium',
    slotLabel: 'Atrium · Entrance Right',
    title: 'Us Against the World',
    date: 'Portrait',
    location: 'Together',
    description:
      'A vertical couple portrait mirroring the entrance wall. Upload a mirror selfie or dressed-up evening photo here.',
    audioScript:
      'Us Against the World. A vertical portrait frame celebrating the two of you together.',
    position: [4.6, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.15, 1.5],
    palette: 'crimson',
    motif: 'arch',
  },

  // ================= WEST WING: ADVENTURES & PLACES (6 Frames) =================
  {
    id: 'west-1',
    room: 'west',
    slotLabel: 'West Wing · Feature Wall Left',
    title: 'By the Sea',
    date: 'Coastal Escape',
    location: 'Waves & Breeze',
    description:
      'Salt air, endless horizons, and footprints along the shoreline. Drop in your favorite beach or ocean memory.',
    audioScript:
      'By the Sea. Here in the Adventures Wing, this wide canvas holds the memory of ocean air and bright horizons.',
    position: [-18.78, 1.98, -2.8],
    rotation: [0, Math.PI / 2, 0],
    size: [1.8, 1.25],
    palette: 'ocean',
    motif: 'waves',
  },
  {
    id: 'west-2',
    room: 'west',
    slotLabel: 'West Wing · Feature Wall Right',
    title: 'Open Roads',
    date: 'Road Trip',
    location: 'Somewhere Scenic',
    description:
      'Good music, windows down, and miles of scenery ahead. Add a photo from a road trip or weekend getaway.',
    audioScript:
      'Open Roads. A tribute to spontaneous detours, car playlists, and discovering new views together.',
    position: [-18.78, 1.98, 2.8],
    rotation: [0, Math.PI / 2, 0],
    size: [1.8, 1.25],
    palette: 'forest',
    motif: 'hills',
  },
  {
    id: 'west-3',
    room: 'west',
    slotLabel: 'West Wing · North Wall Left',
    title: 'Wandering New Streets',
    date: 'City Stroll',
    location: 'Exploring Together',
    description:
      'Getting happily lost in narrow alleys, cozy cafés, and hidden viewpoints.',
    audioScript:
      'Wandering New Streets. A vertical frame made for travel portraits and favorite city corners.',
    position: [-15.6, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.2, 1.55],
    palette: 'amber',
    motif: 'arch',
  },
  {
    id: 'west-4',
    room: 'west',
    slotLabel: 'West Wing · North Wall Right',
    title: 'Above the Clouds',
    date: 'High Places',
    location: 'Scenic Viewpoint',
    description:
      'Every view looks better when we are standing next to each other taking it in.',
    audioScript:
      'Above the Clouds. Reserve this landscape frame for a favorite viewpoint, mountain trip, or breathtaking skyline.',
    position: [-10.4, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.7, 1.2],
    palette: 'sunset',
    motif: 'sun',
  },
  {
    id: 'west-5',
    room: 'west',
    slotLabel: 'West Wing · South Wall Left',
    title: 'Afternoon Coffee & Sun',
    date: 'Slow Travel',
    location: 'Our Favorite Café',
    description:
      'Sweet pastries, shared tables, and talking about everything and nothing for hours.',
    audioScript:
      'Afternoon Coffee and Sun. Celebrating the calm little pauses in the middle of your favorite days out.',
    position: [-15.6, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.7, 1.2],
    palette: 'amber',
    motif: 'botanical',
  },
  {
    id: 'west-6',
    room: 'west',
    slotLabel: 'West Wing · South Wall Right',
    title: 'Postcard Moment',
    date: 'Wish You Were Here',
    location: 'Unforgettable Trip',
    description:
      'A snapshot that feels like it belongs on a vintage travel postcard.',
    audioScript:
      'Postcard Moment. A vertical travel portrait waiting for one of your favorite adventures.',
    position: [-10.4, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.2, 1.55],
    palette: 'forest',
    motif: 'hills',
  },

  // ================= EAST WING: LITTLE THINGS & QUIET NIGHTS (6 Frames) =================
  {
    id: 'east-1',
    room: 'east',
    slotLabel: 'East Wing · Feature Wall Left',
    title: 'Under the City Lights',
    date: 'Evening Walk',
    location: 'After Dusk',
    description:
      'Glowing streetlamps, cool night breeze, and late evening strolls when the whole city slows down.',
    audioScript:
      'Under the City Lights. Welcome to the East Wing, dedicated to quiet evenings and little moments that stay with you.',
    position: [18.78, 1.98, -2.8],
    rotation: [0, -Math.PI / 2, 0],
    size: [1.8, 1.25],
    palette: 'starlight',
    motif: 'moon',
  },
  {
    id: 'east-2',
    room: 'east',
    slotLabel: 'East Wing · Feature Wall Right',
    title: 'Starlight & Quiet Talks',
    date: 'Midnight',
    location: 'Just The Two of Us',
    description:
      'The conversations that stretch past midnight and somehow make the world feel completely calm.',
    audioScript:
      'Starlight and Quiet Talks. A dreamy canvas for your favorite evening photo or date-night snapshot.',
    position: [18.78, 1.98, 2.8],
    rotation: [0, -Math.PI / 2, 0],
    size: [1.8, 1.25],
    palette: 'lavender',
    motif: 'stars',
  },
  {
    id: 'east-3',
    room: 'east',
    slotLabel: 'East Wing · North Wall Left',
    title: 'Cozy Rainy Day',
    date: 'Warm Indoors',
    location: 'Home Comfort',
    description:
      'Movies, snacks, warm drinks, and doing absolutely nothing together — honestly the best kind of day.',
    audioScript:
      'Cozy Rainy Day. Celebrating the quiet comfort of simply being in the same room.',
    position: [10.4, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.7, 1.2],
    palette: 'crimson',
    motif: 'hearts',
  },
  {
    id: 'east-4',
    room: 'east',
    slotLabel: 'East Wing · North Wall Right',
    title: 'Dressed Up For Tonight',
    date: 'Special Evening',
    location: 'Date Night',
    description:
      'A tall portrait frame made for that special night out when you both looked unforgettable.',
    audioScript:
      'Dressed Up For Tonight. A vertical frame made for your favorite date-night portrait.',
    position: [15.6, 1.98, -5.78],
    rotation: [0, 0, 0],
    size: [1.2, 1.55],
    palette: 'starlight',
    motif: 'stars',
  },
  {
    id: 'east-5',
    room: 'east',
    slotLabel: 'East Wing · South Wall Left',
    title: 'Silly & Unfiltered',
    date: 'Inside Jokes',
    location: 'Only We Understand',
    description:
      'For the funny face, goofy selfie, or inside joke that always makes both of you burst out laughing.',
    audioScript:
      'Silly and Unfiltered. Because a true gallery of love always includes the photos that make you laugh hardest.',
    position: [10.4, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.2, 1.55],
    palette: 'rose',
    motif: 'hearts',
  },
  {
    id: 'east-6',
    room: 'east',
    slotLabel: 'East Wing · South Wall Right',
    title: 'A Celebration Worth Remembering',
    date: 'Milestone',
    location: 'Cheers to Us',
    description:
      'Birthdays, anniversaries, or small victories — add a photo from a celebration you never want to forget.',
    audioScript:
      'A Celebration Worth Remembering. Honoring birthdays, anniversaries, and every milestone shared together.',
    position: [15.6, 1.98, 5.78],
    rotation: [0, Math.PI, 0],
    size: [1.7, 1.2],
    palette: 'amber',
    motif: 'moon',
  },

  // ================= THE CONSERVATORY: FOREVER & ALWAYS (3 Hero Frames) =================
  {
    id: 'forever-1',
    room: 'conservatory',
    slotLabel: 'Conservatory · Left Triptych',
    title: 'Where We Started',
    date: 'Past',
    location: 'Looking Back With Gratitude',
    description:
      'The left panel of our Conservatory triptych — place one of your earliest treasured photos here.',
    audioScript:
      'Where We Started. The opening panel of the Conservatory triptych, looking back on how beautifully your story began.',
    position: [-3.9, 2.02, -16.78],
    rotation: [0, 0, 0],
    size: [1.65, 1.2],
    palette: 'rose',
    motif: 'botanical',
  },
  {
    id: 'forever-2',
    room: 'conservatory',
    slotLabel: 'Conservatory · Grand Centerpiece',
    title: 'My Favorite Photo of Us',
    date: 'Always',
    location: 'The Heart of This Museum',
    description:
      'The grand centerpiece of the entire museum. Place the one photo that means more to you than any other right here.',
    audioScript:
      'My Favorite Photo of Us. You are standing before the grand centerpiece of the entire museum, framed beneath the conservatory lights.',
    position: [0, 2.15, -16.78],
    rotation: [0, 0, 0],
    size: [2.45, 1.68],
    palette: 'sunset',
    motif: 'hearts',
  },
  {
    id: 'forever-3',
    room: 'conservatory',
    slotLabel: 'Conservatory · Right Triptych',
    title: 'All Our Tomorrows',
    date: 'Future',
    location: 'Everything Still Ahead',
    description:
      'The right panel of our Conservatory triptych — for your most recent favorite memory and every chapter yet to come.',
    audioScript:
      'All Our Tomorrows. The final panel of the triptych, looking ahead to every adventure still waiting for the two of you.',
    position: [3.9, 2.02, -16.78],
    rotation: [0, 0, 0],
    size: [1.65, 1.2],
    palette: 'starlight',
    motif: 'stars',
  },
];

export function detectRoom(x: number, z: number): RoomDef {
  for (const room of ROOMS) {
    if (
      x >= room.bounds.minX &&
      x <= room.bounds.maxX &&
      z >= room.bounds.minZ &&
      z <= room.bounds.maxZ
    ) {
      return room;
    }
  }
  return ROOMS[0];
}

