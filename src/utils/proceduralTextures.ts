import * as THREE from 'three';
import { ArtPalette, MemoryExhibit } from '../types/museum';

/**
 * Generates warm herringbone oak parquet albedo + roughness + bump textures.
 */
export function createParquetTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#6f4e32';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#808080';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const plankW = 64;
  const plankH = 256;
  const cols = size / plankW;
  const rows = size / plankH;

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let row = 0; row < rows + 1; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * plankW;
      const offsetY = (col % 2) * (plankH / 2);
      const y = row * plankH - offsetY;

      const tone = rand();
      const r = Math.round(136 + (tone - 0.5) * 34);
      const g = Math.round(97 + (tone - 0.5) * 26);
      const b = Math.round(62 + (tone - 0.5) * 18);

      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      // Subtle wood grain fibers
      for (let i = 0; i < 24; i++) {
        const gx = x + 2 + rand() * (plankW - 4);
        const alpha = 0.06 + rand() * 0.1;
        cCtx.strokeStyle = rand() > 0.5 ? `rgba(50,30,14,${alpha})` : `rgba(195,155,105,${alpha * 0.7})`;
        cCtx.lineWidth = 1 + rand() * 1.5;
        cCtx.beginPath();
        cCtx.moveTo(gx, y + 1);
        cCtx.bezierCurveTo(
          gx + (rand() - 0.5) * 6,
          y + plankH * 0.33,
          gx + (rand() - 0.5) * 6,
          y + plankH * 0.66,
          gx + (rand() - 0.5) * 4,
          y + plankH - 1
        );
        cCtx.stroke();
      }

      // Plank seams
      cCtx.strokeStyle = 'rgba(38, 24, 12, 0.75)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);

      const roughVal = Math.round(95 + tone * 55);
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);
      rCtx.strokeStyle = '#dcdcdc';
      rCtx.lineWidth = 2;
      rCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);

      bCtx.fillStyle = '#909090';
      bCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);
      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);
    }
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 7);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    roughnessMap: configure(roughCanvas, false),
    bumpMap: configure(bumpCanvas, false),
  };
}

/**
 * Generates warm Venetian lime-plaster wall texture with subtle mottled depth.
 */
export function createPlasterTexture(baseHex = '#ede4d5'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Soft trowel clouds
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 35 + rand() * 95;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    grad.addColorStop(0, light ? 'rgba(255,250,242,0.06)' : 'rgba(130,108,82,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(110,92,70,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates warm Carrara / travertine marble texture for pedestals & conservatory floor.
 */
export function createMarbleTexture(dark = false): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = dark ? '#242220' : '#f1ece4';
  ctx.fillRect(0, 0, size, size);

  let seed = dark ? 901 : 307;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 60 + rand() * 140;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, dark ? 'rgba(70,62,54,0.16)' : 'rgba(195,180,162,0.14)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Organic veins
  for (let v = 0; v < 26; v++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let step = 0; step < 8; step++) {
      x += (rand() - 0.35) * 90;
      y += (rand() - 0.35) * 90;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = dark
      ? `rgba(218, 188, 134, ${0.08 + rand() * 0.14})`
      : `rgba(145, 132, 118, ${0.08 + rand() * 0.14})`;
    ctx.lineWidth = 0.8 + rand() * 2.4;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a soft warm museum spotlight wash decal texture (zero extra WebGL lights!).
 */
export function createLightWashTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.18, 8, size * 0.5, size * 0.45, size * 0.52);
  grad.addColorStop(0, 'rgba(255, 228, 178, 0.42)');
  grad.addColorStop(0.45, 'rgba(255, 214, 152, 0.16)');
  grad.addColorStop(1, 'rgba(255, 200, 120, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates Mariam's signature black botanical floral-print fabric texture
 * inspired directly by her photo (rich black base with sage-green leaves,
 * coral-red blossoms, soft blush & cream organic motifs).
 */
export function createMariamFloralTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#19191d';
  ctx.fillRect(0, 0, size, size);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Subtle dark charcoal botanical silhouettes in background
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = 'rgba(72, 76, 84, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 + rand() * 24, 12 + rand() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Painterly sage & olive-green leaves
  const greens = ['#7ea84c', '#5f8539', '#9ab868', '#b5c78b'];
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.55, r, 0);
    ctx.quadraticCurveTo(0, r * 0.55, -r, 0);
    ctx.fill();
    ctx.restore();
  }

  // Coral-red, rose-blush, cream & soft gold floral petals
  const blooms = ['#d64e3e', '#e37762', '#ebb5b0', '#f0e2c6', '#e8c458'];
  for (let i = 0; i < 38; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const col = blooms[Math.floor(rand() * blooms.length)];
    const petals = 4 + Math.floor(rand() * 3);
    const pr = 9 + rand() * 13;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = col;
    for (let p = 0; p < petals; p++) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(pr * 0.72, 0, pr * 0.7, pr * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#231f20';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a high-detail stylized face skin + shading texture tailored to Mariam or Anass
 * (wraps cleanly on a Three.js SphereGeometry with front face centered at u = 0.25 -> rotated -PI/2!).
 * Wait: on SphereGeometry, +Z is at u = 0.25. Let's paint the face cleanly centered at u = 0.25!
 */
export function createCharacterFaceTexture(who: 'mariam' | 'anass'): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const cx = w * 0.25; // Three.js SphereGeometry local +Z maps to u = 0.25!
  const cy = h * 0.5;

  // Base radiant skin tone matching reference photos
  ctx.fillStyle = who === 'mariam' ? '#e7baa0' : '#dfb69b';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient face contour & cheekbone warmth
  const faceGlow = ctx.createRadialGradient(cx, cy - 12, 10, cx, cy, 180);
  faceGlow.addColorStop(0, who === 'mariam' ? 'rgba(255,232,216,0.34)' : 'rgba(252,224,204,0.24)');
  faceGlow.addColorStop(0.7, 'rgba(210,158,128,0.08)');
  faceGlow.addColorStop(1, 'rgba(155,108,82,0.16)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  if (who === 'mariam') {
    // Soft rosy natural cheeks
    [-64, 64].forEach((ox) => {
      const blush = ctx.createRadialGradient(cx + ox, cy + 22, 4, cx + ox, cy + 22, 46);
      blush.addColorStop(0, 'rgba(222, 122, 132, 0.42)');
      blush.addColorStop(1, 'rgba(222, 122, 132, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + 22, 46, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft subtle nose-bridge highlight & tip shadow
    const noseHl = ctx.createLinearGradient(cx, cy - 18, cx, cy + 18);
    noseHl.addColorStop(0, 'rgba(255,240,228,0.22)');
    noseHl.addColorStop(1, 'rgba(190,132,108,0.24)');
    ctx.fillStyle = noseHl;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 12, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural soft feathered dark-brown eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.1 : 0.1);
      ctx.strokeStyle = 'rgba(56, 39, 32, 0.85)';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 4);
      ctx.quadraticCurveTo(0, -6, 26, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Sweet glossy rose-berry lips
    const lipY = cy + 54;
    ctx.fillStyle = '#bc606c';
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx - 10, lipY - 12, cx, lipY - 5);
    ctx.quadraticCurveTo(cx + 10, lipY - 12, cx + 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 20, cx - 28, lipY);
    ctx.fill();

    // Gloss highlight on lower lip
    ctx.fillStyle = 'rgba(255, 228, 232, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, lipY + 6, 13, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle smile line
    ctx.strokeStyle = 'rgba(122, 52, 62, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 5, cx + 28, lipY);
    ctx.stroke();
  } else {
    // Anass — Thick full dark eyebrows + groomed short boxed beard & mustache + tapered side fades!
    let seed = 777;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Soft sideburn & cheek fade gradient + short beard base
    const beardGrad = ctx.createRadialGradient(cx, cy + 88, 18, cx, cy + 66, 135);
    beardGrad.addColorStop(0, 'rgba(28, 22, 19, 0.78)');
    beardGrad.addColorStop(0.62, 'rgba(34, 26, 22, 0.45)');
    beardGrad.addColorStop(1, 'rgba(34, 26, 22, 0)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 82, 128, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clear subtle skin patch right below lower lip (soul-patch contour)
    ctx.fillStyle = 'rgba(223, 182, 155, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine realistic beard & stubble hair strokes along jaw, chin, and cheeks
    for (let i = 0; i < 1100; i++) {
      const angle = (rand() - 0.5) * Math.PI * 1.12;
      const rad = 52 + rand() * 76;
      const bx = cx + Math.sin(angle) * rad * 1.15;
      const by = cy + 36 + Math.cos(angle) * rad * 0.72;
      if (by < cy + 16) continue;
      // Leave mouth opening clean
      if (Math.abs(bx - cx) < 34 && by > cy + 36 && by < cy + 64) continue;
      ctx.fillStyle = `rgba(22, 17, 15, ${0.28 + rand() * 0.45})`;
      ctx.fillRect(bx, by, 2.2, 4.2);
    }

    // Well-defined mustache curving cleanly around corners of mouth
    ctx.strokeStyle = 'rgba(24, 18, 16, 0.85)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 48);
    ctx.quadraticCurveTo(cx - 18, cy + 34, cx, cy + 37);
    ctx.quadraticCurveTo(cx + 18, cy + 34, cx + 38, cy + 48);
    ctx.stroke();

    // Distinctive thick full dark eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.05 : 0.05);
      ctx.strokeStyle = 'rgba(22, 18, 16, 0.94)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-29, 3);
      ctx.quadraticCurveTo(0, -6, 29, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Natural calm warm lips
    const lipY = cy + 52;
    ctx.fillStyle = '#b97b70';
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY - 8, cx + 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 15, cx - 26, lipY);
    ctx.fill();

    ctx.strokeStyle = 'rgba(115, 68, 60, 0.6)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 3, cx + 26, lipY);
    ctx.stroke();

    // Subtle tapered buzz fade shadow on sides & back of head
    const fadeBand = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.62);
    fadeBand.addColorStop(0, 'rgba(26, 22, 20, 0.72)');
    fadeBand.addColorStop(0.5, 'rgba(26, 22, 20, 0.25)');
    fadeBand.addColorStop(1, 'rgba(26, 22, 20, 0)');
    ctx.fillStyle = fadeBand;
    // Left, right, and back zones (avoid forehead center around cx)
    ctx.fillRect(0, h * 0.22, cx - 108, h * 0.42);
    ctx.fillRect(cx + 108, h * 0.22, w - (cx + 108), h * 0.42);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const PALETTES: Record<ArtPalette, [string, string, string, string]> = {
  sunset: ['#2c1828', '#8d3b46', '#e08e5a', '#fae0b8'],
  ocean: ['#132433', '#23516e', '#568ea3', '#d9e6e2'],
  lavender: ['#211c33', '#564778', '#a186a8', '#f0dfd8'],
  forest: ['#182923', '#2f5443', '#6b8c6b', '#e5dec9'],
  starlight: ['#0e1326', '#1c284a', '#48547a', '#f2ddb2'],
  rose: ['#3a1d26', '#8a4455', '#d48d94', '#f7e6e1'],
  amber: ['#2e1d12', '#7c4d28', '#cf9351', '#f7e5c4'],
  crimson: ['#291016', '#69212f', '#b3545b', '#f2d3c4'],
};

/**
 * Renders a poetic fine-art placeholder painting onto an HTMLCanvasElement
 * tailored to each frame's aspect ratio, palette, motif, and title — so the museum
 * feels curated and romantic immediately before the user uploads personal photos.
 */
export function createPlaceholderArtTexture(memory: MemoryExhibit): THREE.CanvasTexture {
  const aspect = memory.size[0] / memory.size[1];
  const width = aspect >= 1 ? 800 : Math.round(800 * aspect);
  const height = aspect >= 1 ? Math.round(800 / aspect) : 800;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const [c0, c1, c2, c3] = PALETTES[memory.palette];

  // Rich painterly vertical gradient
  const bg = ctx.createLinearGradient(0, 0, width * 0.25, height);
  bg.addColorStop(0, c0);
  bg.addColorStop(0.45, c1);
  bg.addColorStop(0.8, c2);
  bg.addColorStop(1, c3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Deterministic PRNG per frame ID
  let hash = 0;
  for (let i = 0; i < memory.id.length; i++) {
    hash = (hash * 31 + memory.id.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    return hash / 4294967296;
  };

  // Soft painterly clouds / light bloom
  for (let i = 0; i < 6; i++) {
    const cx = width * (0.15 + rand() * 0.7);
    const cy = height * (0.15 + rand() * 0.65);
    const rad = Math.min(width, height) * (0.25 + rand() * 0.35);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(255, 244, 224, 0.22)');
    g.addColorStop(1, 'rgba(255, 244, 224, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // Stylized gallery art motif
  ctx.save();
  if (memory.motif === 'sun') {
    const sx = width * 0.5;
    const sy = height * 0.44;
    const sr = Math.min(width, height) * 0.2;
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.2);
    glow.addColorStop(0, 'rgba(255, 242, 206, 0.92)');
    glow.addColorStop(0.4, 'rgba(255, 210, 145, 0.38)');
    glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c3;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    // Horizon silhouette
    ctx.fillStyle = 'rgba(22, 14, 18, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.quadraticCurveTo(width * 0.32, height * 0.61, width * 0.62, height * 0.7);
    ctx.quadraticCurveTo(width * 0.85, height * 0.76, width, height * 0.67);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  } else if (memory.motif === 'hills') {
    const layers = [
      { y: 0.58, amp: 0.08, col: 'rgba(255,235,210,0.22)' },
      { y: 0.67, amp: 0.07, col: 'rgba(40,26,34,0.34)' },
      { y: 0.77, amp: 0.06, col: 'rgba(20,14,18,0.58)' },
    ];
    for (const l of layers) {
      ctx.fillStyle = l.col;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 24) {
        const t = x / width;
        const y = height * l.y + Math.sin(t * Math.PI * 2.5 + l.y * 12) * height * l.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }
  } else if (memory.motif === 'waves') {
    for (let w = 0; w < 6; w++) {
      ctx.strokeStyle = `rgba(255, 245, 232, ${0.14 + w * 0.05})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const baseY = height * (0.56 + w * 0.065);
      for (let x = 0; x <= width; x += 16) {
        const y = baseY + Math.sin(x * 0.015 + w * 1.3) * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (memory.motif === 'moon' || memory.motif === 'stars') {
    // Twinkling starfield
    for (let s = 0; s < 55; s++) {
      const sx = rand() * width;
      const sy = rand() * height * 0.78;
      const r = 0.8 + rand() * 2.2;
      ctx.fillStyle = `rgba(255, 242, 210, ${0.35 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (memory.motif === 'moon') {
      const mx = width * 0.62;
      const my = height * 0.34;
      const mr = Math.min(width, height) * 0.13;
      ctx.fillStyle = '#fae8c3';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c0;
      ctx.beginPath();
      ctx.arc(mx + mr * 0.36, my - mr * 0.14, mr * 0.88, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Delicate golden constellation lines
      const pts: [number, number][] = [
        [width * 0.25, height * 0.42],
        [width * 0.39, height * 0.3],
        [width * 0.54, height * 0.38],
        [width * 0.68, height * 0.27],
        [width * 0.76, height * 0.44],
      ];
      ctx.strokeStyle = 'rgba(246, 216, 152, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      for (const [px, py] of pts) {
        ctx.fillStyle = '#fff3d4';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (memory.motif === 'arch') {
    const aw = width * 0.48;
    const ah = height * 0.62;
    const ax = width * 0.5;
    const ay = height * 0.84;
    ctx.strokeStyle = 'rgba(255, 238, 205, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax - aw / 2, ay);
    ctx.lineTo(ax - aw / 2, ay - ah + aw / 2);
    ctx.arc(ax, ay - ah + aw / 2, aw / 2, Math.PI, 0);
    ctx.lineTo(ax + aw / 2, ay);
    ctx.stroke();
  } else if (memory.motif === 'botanical') {
    ctx.strokeStyle = 'rgba(255, 240, 214, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(width * 0.48, height * 0.82);
    ctx.quadraticCurveTo(width * 0.52, height * 0.5, width * 0.54, height * 0.24);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const t = 0.22 + i * 0.1;
      const lx = width * (0.49 + t * 0.04);
      const ly = height * (0.8 - t * 0.55);
      const side = i % 2 === 0 ? 1 : -1;
      ctx.fillStyle = 'rgba(255, 242, 222, 0.32)';
      ctx.beginPath();
      ctx.ellipse(lx + side * 28, ly, 30, 12, side * -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (memory.motif === 'hearts') {
    // Minimalist interlocking fine-art golden rings
    const cy = height * 0.44;
    const r = Math.min(width, height) * 0.18;
    ctx.strokeStyle = 'rgba(255, 238, 198, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(width * 0.5 - r * 0.48, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width * 0.5 + r * 0.48, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle fine-art inner hairline border
  const pad = Math.min(width, height) * 0.06;
  ctx.strokeStyle = 'rgba(255, 242, 218, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Subtle dark vignette at bottom for elegant typography
  const vig = ctx.createLinearGradient(0, height * 0.64, 0, height);
  vig.addColorStop(0, 'rgba(12, 9, 8, 0)');
  vig.addColorStop(1, 'rgba(12, 9, 8, 0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, height * 0.64, width, height * 0.36);

  // Elegant gallery title + "Add Your Photo" cue
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(252, 244, 232, 0.96)';
  const titleSize = Math.round(Math.min(width, height) * 0.068);
  ctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(memory.title, width / 2, height - pad - titleSize * 1.05, width - pad * 3);

  ctx.fillStyle = 'rgba(235, 206, 152, 0.85)';
  const subSize = Math.round(Math.min(width, height) * 0.032);
  ctx.font = `500 ${subSize}px Inter, system-ui, sans-serif`;
  ctx.fillText('PRESS [E] TO INSPECT OR ADD YOUR PHOTO', width / 2, height - pad - subSize * 0.65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Loads a user-uploaded photo (data URL or public path) and center-crops it ("cover" fit)
 * cleanly onto a canvas matching the exact aspect ratio of the 3D frame so photos NEVER look stretched!
 */
export function createFittedPhotoTexture(
  imageUrl: string,
  frameWidth: number,
  frameHeight: number
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetAspect = frameWidth / frameHeight;
      const canvasW = targetAspect >= 1 ? 1024 : Math.round(1024 * targetAspect);
      const canvasH = targetAspect >= 1 ? Math.round(1024 / targetAspect) : 1024;

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d')!;

      const imgAspect = img.width / img.height;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;

      if (imgAspect > targetAspect) {
        // Image is wider than frame -> crop sides nicely
        sw = img.height * targetAspect;
        sx = (img.width - sw) / 2;
      } else {
        // Image is taller than frame -> bias slightly toward upper third (better for faces/portraits!)
        sh = img.width / targetAspect;
        sy = (img.height - sh) * 0.35;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      resolve(tex);
    };
    img.onerror = (err) => reject(err);
    img.src = imageUrl;
  });
}

/**
 * Generates an instant, offline-safe engraved museum nameplate texture (zero CDN dependency).
 */
export function createPlaqueTexture(
  title: string,
  subtitle = '',
  variant: 'dark' | 'wall' | 'header' = 'dark'
): THREE.CanvasTexture {
  const width = variant === 'wall' ? 1024 : 512;
  const height = variant === 'wall' ? 320 : 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'dark') {
    ctx.fillStyle = '#1e1612';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(216, 178, 110, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, width - 12, height - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5e2c0';
    ctx.font = subtitle ? '600 30px Georgia, "Times New Roman", serif' : '600 34px Georgia, "Times New Roman", serif';
    ctx.fillText(title, width / 2, subtitle ? height * 0.39 : height * 0.5, width - 36);

    if (subtitle) {
      ctx.fillStyle = '#c9a672';
      ctx.font = '500 20px Inter, system-ui, sans-serif';
      ctx.fillText(subtitle, width / 2, height * 0.72, width - 36);
    }
  } else if (variant === 'header') {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#b48a46';
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.fillText(title.toUpperCase(), width / 2, height * 0.5, width - 20);
  } else {
    // Grand Atrium entrance dedication typography
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#9c7538';
    ctx.font = '600 78px Georgia, "Times New Roman", serif';
    ctx.fillText(title, width / 2, height * 0.34, width - 40);

    // Delicate gold divider bar
    ctx.fillStyle = '#c9a25e';
    ctx.fillRect(width * 0.22, height * 0.57, width * 0.56, 3);

    if (subtitle) {
      ctx.fillStyle = '#6b563e';
      ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
      ctx.fillText(subtitle, width / 2, height * 0.76, width - 60);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a sleek floating pill name tag texture for 3D characters (Mariam & Anass).
 */
export function createNameTagTexture(
  name: string,
  role = '',
  dotColor = '#e3bc76'
): THREE.CanvasTexture {
  const width = 384;
  const height = 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Rounded dark glass pill
  const padX = 16;
  const padY = 14;
  const w = width - padX * 2;
  const h = height - padY * 2;
  const r = h / 2;

  ctx.beginPath();
  ctx.moveTo(padX + r, padY);
  ctx.lineTo(padX + w - r, padY);
  ctx.arc(padX + w - r, padY + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(padX + r, padY + h);
  ctx.arc(padX + r, padY + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();

  ctx.fillStyle = 'rgba(20, 15, 12, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(224, 186, 118, 0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const label = role ? `${name} · ${role}` : name;
  ctx.font = '600 30px Georgia, "Times New Roman", serif';
  const textW = ctx.measureText(label).width;
  const totalW = textW + 28;
  const startX = (width - totalW) / 2;

  // Glowing accent dot
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(startX + 8, height / 2, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf3e6';
  ctx.fillText(label, startX + 24, height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a fine procedural woven fabric bump texture ('silk' or 'wool')
 * for realistic gallery spotlight sheen on Mariam's hijab/dress & Anass's blazer.
 */
export function createFabricBumpTexture(kind: 'silk' | 'wool'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (kind === 'silk') {
    // Subtle satin diagonal weave + gentle vertical drape folds
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 32) {
      const grad = ctx.createLinearGradient(x, 0, x + 32, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.16)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0.12)');
      grad.addColorStop(1, 'rgba(255,255,255,0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 32, size);
    }
  } else {
    // Fine tailored wool twill crosshatch
    for (let i = -size; i < size * 2; i += 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.beginPath();
      ctx.moveTo(i + 2, 0);
      ctx.lineTo(i + 2 - size, size);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'silk' ? 3 : 6, kind === 'silk' ? 3 : 6);
  return tex;
}

/**
 * Generates a soft ambient occlusion contact shadow disk for grounding characters on the floor.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 8, 0.58)');
  grad.addColorStop(0.55, 'rgba(18, 12, 8, 0.24)');
  grad.addColorStop(1, 'rgba(18, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates Mariam's signature black botanical floral-print fabric texture
 * inspired directly by her photo (rich black base with sage-green leaves,
 * coral-red blossoms, soft blush & cream organic motifs).
 */
export function createMariamFloralTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#19191d';
  ctx.fillRect(0, 0, size, size);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Subtle dark charcoal botanical silhouettes in background
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = 'rgba(72, 76, 84, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 + rand() * 24, 12 + rand() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Painterly sage & olive-green leaves
  const greens = ['#7ea84c', '#5f8539', '#9ab868', '#b5c78b'];
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.55, r, 0);
    ctx.quadraticCurveTo(0, r * 0.55, -r, 0);
    ctx.fill();
    ctx.restore();
  }

  // Coral-red, rose-blush, cream & soft gold floral petals
  const blooms = ['#d64e3e', '#e37762', '#ebb5b0', '#f0e2c6', '#e8c458'];
  for (let i = 0; i < 38; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const col = blooms[Math.floor(rand() * blooms.length)];
    const petals = 4 + Math.floor(rand() * 3);
    const pr = 9 + rand() * 13;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = col;
    for (let p = 0; p < petals; p++) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(pr * 0.72, 0, pr * 0.7, pr * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#231f20';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a high-detail stylized face skin + shading texture tailored to Mariam or Anass
 * (wraps cleanly on a Three.js SphereGeometry with front face centered at u = 0.25 -> rotated -PI/2!).
 * Wait: on SphereGeometry, +Z is at u = 0.25. Let's paint the face cleanly centered at u = 0.25!
 */
export function createCharacterFaceTexture(who: 'mariam' | 'anass'): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const cx = w * 0.25; // Three.js SphereGeometry local +Z maps to u = 0.25!
  const cy = h * 0.5;

  // Base radiant skin tone matching reference photos
  ctx.fillStyle = who === 'mariam' ? '#e7baa0' : '#dfb69b';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient face contour & cheekbone warmth
  const faceGlow = ctx.createRadialGradient(cx, cy - 12, 10, cx, cy, 180);
  faceGlow.addColorStop(0, who === 'mariam' ? 'rgba(255,232,216,0.34)' : 'rgba(252,224,204,0.24)');
  faceGlow.addColorStop(0.7, 'rgba(210,158,128,0.08)');
  faceGlow.addColorStop(1, 'rgba(155,108,82,0.16)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  if (who === 'mariam') {
    // Soft rosy natural cheeks
    [-64, 64].forEach((ox) => {
      const blush = ctx.createRadialGradient(cx + ox, cy + 22, 4, cx + ox, cy + 22, 46);
      blush.addColorStop(0, 'rgba(222, 122, 132, 0.42)');
      blush.addColorStop(1, 'rgba(222, 122, 132, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + 22, 46, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft subtle nose-bridge highlight & tip shadow
    const noseHl = ctx.createLinearGradient(cx, cy - 18, cx, cy + 18);
    noseHl.addColorStop(0, 'rgba(255,240,228,0.22)');
    noseHl.addColorStop(1, 'rgba(190,132,108,0.24)');
    ctx.fillStyle = noseHl;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 12, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural soft feathered dark-brown eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.1 : 0.1);
      ctx.strokeStyle = 'rgba(56, 39, 32, 0.85)';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 4);
      ctx.quadraticCurveTo(0, -6, 26, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Sweet glossy rose-berry lips
    const lipY = cy + 54;
    ctx.fillStyle = '#bc606c';
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx - 10, lipY - 12, cx, lipY - 5);
    ctx.quadraticCurveTo(cx + 10, lipY - 12, cx + 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 20, cx - 28, lipY);
    ctx.fill();

    // Gloss highlight on lower lip
    ctx.fillStyle = 'rgba(255, 228, 232, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, lipY + 6, 13, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle smile line
    ctx.strokeStyle = 'rgba(122, 52, 62, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 5, cx + 28, lipY);
    ctx.stroke();
  } else {
    // Anass — Thick full dark eyebrows + groomed short boxed beard & mustache + tapered side fades!
    let seed = 777;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Soft sideburn & cheek fade gradient + short beard base
    const beardGrad = ctx.createRadialGradient(cx, cy + 88, 18, cx, cy + 66, 135);
    beardGrad.addColorStop(0, 'rgba(28, 22, 19, 0.78)');
    beardGrad.addColorStop(0.62, 'rgba(34, 26, 22, 0.45)');
    beardGrad.addColorStop(1, 'rgba(34, 26, 22, 0)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 82, 128, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clear subtle skin patch right below lower lip (soul-patch contour)
    ctx.fillStyle = 'rgba(223, 182, 155, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine realistic beard & stubble hair strokes along jaw, chin, and cheeks
    for (let i = 0; i < 1100; i++) {
      const angle = (rand() - 0.5) * Math.PI * 1.12;
      const rad = 52 + rand() * 76;
      const bx = cx + Math.sin(angle) * rad * 1.15;
      const by = cy + 36 + Math.cos(angle) * rad * 0.72;
      if (by < cy + 16) continue;
      // Leave mouth opening clean
      if (Math.abs(bx - cx) < 34 && by > cy + 36 && by < cy + 64) continue;
      ctx.fillStyle = `rgba(22, 17, 15, ${0.28 + rand() * 0.45})`;
      ctx.fillRect(bx, by, 2.2, 4.2);
    }

    // Well-defined mustache curving cleanly around corners of mouth
    ctx.strokeStyle = 'rgba(24, 18, 16, 0.85)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 48);
    ctx.quadraticCurveTo(cx - 18, cy + 34, cx, cy + 37);
    ctx.quadraticCurveTo(cx + 18, cy + 34, cx + 38, cy + 48);
    ctx.stroke();

    // Distinctive thick full dark eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.05 : 0.05);
      ctx.strokeStyle = 'rgba(22, 18, 16, 0.94)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-29, 3);
      ctx.quadraticCurveTo(0, -6, 29, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Natural calm warm lips
    const lipY = cy + 52;
    ctx.fillStyle = '#b97b70';
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY - 8, cx + 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 15, cx - 26, lipY);
    ctx.fill();

    ctx.strokeStyle = 'rgba(115, 68, 60, 0.6)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 3, cx + 26, lipY);
    ctx.stroke();

    // Subtle tapered buzz fade shadow on sides & back of head
    const fadeBand = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.62);
    fadeBand.addColorStop(0, 'rgba(26, 22, 20, 0.72)');
    fadeBand.addColorStop(0.5, 'rgba(26, 22, 20, 0.25)');
    fadeBand.addColorStop(1, 'rgba(26, 22, 20, 0)');
    ctx.fillStyle = fadeBand;
    // Left, right, and back zones (avoid forehead center around cx)
    ctx.fillRect(0, h * 0.22, cx - 108, h * 0.42);
    ctx.fillRect(cx + 108, h * 0.22, w - (cx + 108), h * 0.42);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates Mariam's signature black botanical floral-print fabric texture
 * inspired directly by her photo (rich black base with sage-green leaves,
 * coral-red blossoms, soft blush & cream organic motifs).
 */
export function createMariamFloralTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#19191d';
  ctx.fillRect(0, 0, size, size);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Subtle dark charcoal botanical silhouettes in background
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = 'rgba(72, 76, 84, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 + rand() * 24, 12 + rand() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Painterly sage & olive-green leaves
  const greens = ['#7ea84c', '#5f8539', '#9ab868', '#b5c78b'];
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.55, r, 0);
    ctx.quadraticCurveTo(0, r * 0.55, -r, 0);
    ctx.fill();
    ctx.restore();
  }

  // Coral-red, rose-blush, cream & soft gold floral petals
  const blooms = ['#d64e3e', '#e37762', '#ebb5b0', '#f0e2c6', '#e8c458'];
  for (let i = 0; i < 38; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const col = blooms[Math.floor(rand() * blooms.length)];
    const petals = 4 + Math.floor(rand() * 3);
    const pr = 9 + rand() * 13;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = col;
    for (let p = 0; p < petals; p++) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(pr * 0.72, 0, pr * 0.7, pr * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#231f20';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a high-detail stylized face skin + shading texture tailored to Mariam or Anass
 * (wraps cleanly on a Three.js SphereGeometry with front face centered at u = 0.25 -> rotated -PI/2!).
 * Wait: on SphereGeometry, +Z is at u = 0.25. Let's paint the face cleanly centered at u = 0.25!
 */
export function createCharacterFaceTexture(who: 'mariam' | 'anass'): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const cx = w * 0.25; // Three.js SphereGeometry local +Z maps to u = 0.25!
  const cy = h * 0.5;

  // Base radiant skin tone matching reference photos
  ctx.fillStyle = who === 'mariam' ? '#e7baa0' : '#dfb69b';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient face contour & cheekbone warmth
  const faceGlow = ctx.createRadialGradient(cx, cy - 12, 10, cx, cy, 180);
  faceGlow.addColorStop(0, who === 'mariam' ? 'rgba(255,232,216,0.34)' : 'rgba(252,224,204,0.24)');
  faceGlow.addColorStop(0.7, 'rgba(210,158,128,0.08)');
  faceGlow.addColorStop(1, 'rgba(155,108,82,0.16)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  if (who === 'mariam') {
    // Soft rosy natural cheeks
    [-64, 64].forEach((ox) => {
      const blush = ctx.createRadialGradient(cx + ox, cy + 22, 4, cx + ox, cy + 22, 46);
      blush.addColorStop(0, 'rgba(222, 122, 132, 0.42)');
      blush.addColorStop(1, 'rgba(222, 122, 132, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + 22, 46, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft subtle nose-bridge highlight & tip shadow
    const noseHl = ctx.createLinearGradient(cx, cy - 18, cx, cy + 18);
    noseHl.addColorStop(0, 'rgba(255,240,228,0.22)');
    noseHl.addColorStop(1, 'rgba(190,132,108,0.24)');
    ctx.fillStyle = noseHl;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 12, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural soft feathered dark-brown eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.1 : 0.1);
      ctx.strokeStyle = 'rgba(56, 39, 32, 0.85)';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 4);
      ctx.quadraticCurveTo(0, -6, 26, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Sweet glossy rose-berry lips
    const lipY = cy + 54;
    ctx.fillStyle = '#bc606c';
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx - 10, lipY - 12, cx, lipY - 5);
    ctx.quadraticCurveTo(cx + 10, lipY - 12, cx + 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 20, cx - 28, lipY);
    ctx.fill();

    // Gloss highlight on lower lip
    ctx.fillStyle = 'rgba(255, 228, 232, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, lipY + 6, 13, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle smile line
    ctx.strokeStyle = 'rgba(122, 52, 62, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 28, lipY);
    ctx.quadraticCurveTo(cx, lipY + 5, cx + 28, lipY);
    ctx.stroke();
  } else {
    // Anass — Thick full dark eyebrows + groomed short boxed beard & mustache + tapered side fades!
    let seed = 777;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Soft sideburn & cheek fade gradient + short beard base
    const beardGrad = ctx.createRadialGradient(cx, cy + 88, 18, cx, cy + 66, 135);
    beardGrad.addColorStop(0, 'rgba(28, 22, 19, 0.78)');
    beardGrad.addColorStop(0.62, 'rgba(34, 26, 22, 0.45)');
    beardGrad.addColorStop(1, 'rgba(34, 26, 22, 0)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 82, 128, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clear subtle skin patch right below lower lip (soul-patch contour)
    ctx.fillStyle = 'rgba(223, 182, 155, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, cy + 68, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine realistic beard & stubble hair strokes along jaw, chin, and cheeks
    for (let i = 0; i < 1100; i++) {
      const angle = (rand() - 0.5) * Math.PI * 1.12;
      const rad = 52 + rand() * 76;
      const bx = cx + Math.sin(angle) * rad * 1.15;
      const by = cy + 36 + Math.cos(angle) * rad * 0.72;
      if (by < cy + 16) continue;
      // Leave mouth opening clean
      if (Math.abs(bx - cx) < 34 && by > cy + 36 && by < cy + 64) continue;
      ctx.fillStyle = `rgba(22, 17, 15, ${0.28 + rand() * 0.45})`;
      ctx.fillRect(bx, by, 2.2, 4.2);
    }

    // Well-defined mustache curving cleanly around corners of mouth
    ctx.strokeStyle = 'rgba(24, 18, 16, 0.85)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 48);
    ctx.quadraticCurveTo(cx - 18, cy + 34, cx, cy + 37);
    ctx.quadraticCurveTo(cx + 18, cy + 34, cx + 38, cy + 48);
    ctx.stroke();

    // Distinctive thick full dark eyebrows
    [-46, 46].forEach((ox, idx) => {
      ctx.save();
      ctx.translate(cx + ox, cy - 42);
      ctx.rotate(idx === 0 ? -0.05 : 0.05);
      ctx.strokeStyle = 'rgba(22, 18, 16, 0.94)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-29, 3);
      ctx.quadraticCurveTo(0, -6, 29, 2);
      ctx.stroke();
      ctx.restore();
    });

    // Natural calm warm lips
    const lipY = cy + 52;
    ctx.fillStyle = '#b97b70';
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY - 8, cx + 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 15, cx - 26, lipY);
    ctx.fill();

    ctx.strokeStyle = 'rgba(115, 68, 60, 0.6)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, lipY);
    ctx.quadraticCurveTo(cx, lipY + 3, cx + 26, lipY);
    ctx.stroke();

    // Subtle tapered buzz fade shadow on sides & back of head
    const fadeBand = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.62);
    fadeBand.addColorStop(0, 'rgba(26, 22, 20, 0.72)');
    fadeBand.addColorStop(0.5, 'rgba(26, 22, 20, 0.25)');
    fadeBand.addColorStop(1, 'rgba(26, 22, 20, 0)');
    ctx.fillStyle = fadeBand;
    // Left, right, and back zones (avoid forehead center around cx)
    ctx.fillRect(0, h * 0.22, cx - 108, h * 0.42);
    ctx.fillRect(cx + 108, h * 0.22, w - (cx + 108), h * 0.42);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
