import * as THREE from 'three';

function gaussian(distSq: number, sigmaSq: number): number {
  return Math.exp(-distSq / (2 * sigmaSq));
}

/**
 * Generates an anatomically sculpted stylized Pixar-like 3D head mesh
 * preserving Three.js SphereGeometry UVs (front +Z cleanly at u = 0.25)
 * with cheekbones, jaw/chin taper, recessed eye sockets, brow contour,
 * seamless integrated nose bridge/tip, and gentle lip curvature.
 */
export function createSculptedHeadGeometry(variant: 'mariam' | 'anass'): THREE.BufferGeometry {
  const isFemale = variant === 'mariam';
  const radius = isFemale ? 0.14 : 0.146;
  const geom = new THREE.SphereGeometry(radius, 48, 36);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Base oval proportions
    x *= isFemale ? 0.91 : 0.94;
    y *= isFemale ? 1.04 : 1.06;
    z *= isFemale ? 0.95 : 0.97;

    // Normalized height ny ∈ [-1, 1]
    const ny = y / (radius * 1.05);

    // 1. Jawline & chin sculpt (soft heart-oval for Mariam, slightly structured jaw for Anass)
    if (ny < 0) {
      const lower = -ny; // 0 at equator -> 1 at chin
      const frontMask = z > 0 ? 1 : 0.55;
      const taper = isFemale ? 0.26 * Math.pow(lower, 1.35) : 0.16 * Math.pow(lower, 1.45);
      x *= 1 - taper * frontMask;

      // Gentle forward chin projection
      if (z > 0.04 && lower > 0.45) {
        const chinG = gaussian(x * x + (y + 0.115) ** 2, 0.0014);
        z += chinG * (isFemale ? 0.012 : 0.019);
        y -= chinG * (isFemale ? 0.008 : 0.011);
      }

      // Subtle masculine jaw angle for Anass
      if (!isFemale && lower > 0.2 && lower < 0.75 && Math.abs(x) > 0.065) {
        const jawG = gaussian((Math.abs(x) - 0.095) ** 2 + (y + 0.068) ** 2, 0.0012);
        x += Math.sign(x) * jawG * 0.011;
      }
    }

    // Front-face anatomical details (only on front hemisphere z > 0.03)
    if (z > 0.03) {
      // 2. Soft eye-socket recesses so 3D eyes nest naturally under brow/cheeks
      const leftEyeDistSq = (x + 0.045) ** 2 + (y - 0.015) ** 2;
      const rightEyeDistSq = (x - 0.045) ** 2 + (y - 0.015) ** 2;
      const socket =
        gaussian(leftEyeDistSq, 0.00048) + gaussian(rightEyeDistSq, 0.00048);
      z -= socket * 0.013;

      // 3. Soft cheekbone warmth
      const leftCheek = gaussian((x + 0.062) ** 2 + (y + 0.018) ** 2, 0.0011);
      const rightCheek = gaussian((x - 0.062) ** 2 + (y + 0.018) ** 2, 0.0011);
      const cheekBoost = isFemale ? 0.014 : 0.01;
      z += (leftCheek + rightCheek) * cheekBoost;
      x += (rightCheek - leftCheek) * (isFemale ? 0.007 : 0.004);

      // 4. Seamless integrated nose bridge & rounded tip (no glued-on cone!)
      const bridgeG =
        gaussian(x * x, 0.00018) * gaussian((y - 0.004) ** 2, 0.00065);
      const tipG = gaussian(x * x + (y + 0.017) ** 2, 0.00022);
      z += bridgeG * (isFemale ? 0.013 : 0.016) + tipG * (isFemale ? 0.016 : 0.02);

      // Subtle brow ridge above eyes
      const browG =
        (gaussian((x + 0.043) ** 2, 0.0007) + gaussian((x - 0.043) ** 2, 0.0007)) *
        gaussian((y - 0.044) ** 2, 0.00022);
      z += browG * (isFemale ? 0.005 : 0.01);

      // 5. Gentle sculpted mouth / lip cushion
      const mouthG =
        gaussian(x * x, 0.00085) * gaussian((y + 0.052) ** 2, 0.00024);
      z += mouthG * (isFemale ? 0.01 : 0.009);
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a continuous sculpted silk hijab hood with soft organic fabric drapery pleats
 * and an integrated soft back bun silhouette framing Mariam's face cleanly.
 */
export function createSculptedHijabHoodGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.168, 44, 34);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Slightly elongated graceful hijab crown & back drape
    x *= 1.03;
    y *= 1.06;
    z *= 1.09;

    // Integrated soft back bun volume (smooth single mesh instead of separate ball)
    if (z < -0.04) {
      const bunG = gaussian(x * x + (y + 0.015) ** 2 + (z + 0.17) ** 2, 0.0065);
      z -= bunG * 0.058;
      y -= bunG * 0.012;
    }

    // Subtle organic silk drape folds sweeping around sides & top
    const angle = Math.atan2(y, x);
    const foldMask = z < 0.06 ? 1 : Math.max(0, (0.12 - z) / 0.06);
    const drape = Math.sin(angle * 7 + z * 16) * 0.0045 * foldMask;
    const len = Math.hypot(x, y) || 1;
    x += (x / len) * drape;
    y += (y / len) * drape;

    // Gently tuck under the chin so hijab wraps smoothly into the neck
    if (y < -0.09 && z > -0.02) {
      const tuck = Math.min(1, (-0.09 - y) / 0.08);
      x *= 1 - tuck * 0.22;
      z *= 1 - tuck * 0.18;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a gracefully pleated flared modest maxi dress geometry via LatheGeometry + silky fold ripples.
 */
export function createPleatedSkirtGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.29, 0.0),
    new THREE.Vector2(0.268, 0.16),
    new THREE.Vector2(0.236, 0.38),
    new THREE.Vector2(0.198, 0.61),
    new THREE.Vector2(0.164, 0.78),
    new THREE.Vector2(0.136, 0.87),
  ];
  const geom = new THREE.LatheGeometry(profile, 48);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const flareWeight = 1 - y / 0.87;
    const pleat =
      1 +
      Math.sin(angle * 12) * 0.028 * flareWeight +
      Math.cos(angle * 6 + 0.5) * 0.015 * flareWeight;
    pos.setXYZ(i, x * pleat, y, z * pleat);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a smooth sculpted modest hijab shoulder shawl cape geometry with soft vertical silk pleats.
 */
export function createHijabShawlGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.21, 0.075),
    new THREE.Vector2(0.16, 0.155),
    new THREE.Vector2(0.11, 0.235),
  ];
  const geom = new THREE.LatheGeometry(profile, 40);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const fold = 1 + Math.sin(angle * 9) * 0.025 * (1 - y / 0.24);
    const zScale = z > 0 ? 1.2 : 1.04;
    const dipY = z > 0 && y < 0.13 ? y - 0.055 * (z / 0.25) : y;
    pos.setXYZ(i, x * 1.04 * fold, dipY, z * zScale * fold);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a tailored curved torso silhouette (Mariam's fitted blouse/coat & Anass's fitted polo/blazer).
 */
export function createTailoredTorsoGeometry(broadShoulders: boolean): THREE.BufferGeometry {
  const profile = broadShoulders
    ? [
        new THREE.Vector2(0.155, 0.0),
        new THREE.Vector2(0.164, 0.14),
        new THREE.Vector2(0.188, 0.34),
        new THREE.Vector2(0.21, 0.48),
        new THREE.Vector2(0.135, 0.54),
      ]
    : [
        new THREE.Vector2(0.144, 0.0),
        new THREE.Vector2(0.134, 0.12),
        new THREE.Vector2(0.158, 0.28),
        new THREE.Vector2(0.168, 0.39),
        new THREE.Vector2(0.106, 0.44),
      ];
  const geom = new THREE.LatheGeometry(profile, 32);
  geom.scale(1.06, 1.0, 0.68);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a sleek rounded contoured shoe mesh (ballet flat or clean low-top sneaker)
 * instead of boxy cube feet.
 */
export function createSculptedShoeGeometry(kind: 'flat' | 'sneaker'): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const w = kind === 'flat' ? 0.044 : 0.05;
  const back = -0.075;
  const front = kind === 'flat' ? 0.115 : 0.13;

  shape.moveTo(-w * 0.85, back);
  shape.quadraticCurveTo(-w, 0, -w * 0.92, front * 0.72);
  shape.quadraticCurveTo(0, front * 1.12, w * 0.92, front * 0.72);
  shape.quadraticCurveTo(w, 0, w * 0.85, back);
  shape.quadraticCurveTo(0, back - 0.025, -w * 0.85, back);

  const depth = kind === 'flat' ? 0.044 : 0.062;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 4,
    curveSegments: 14,
  });
  // Rotate so sole lies flat on XZ plane and toe points toward +Z
  geom.rotateX(Math.PI / 2);
  geom.translate(0, depth * 0.5 + 0.012, 0);
  geom.computeVertexNormals();
  return geom;
}
