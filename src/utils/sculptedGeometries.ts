import * as THREE from 'three';

function gaussian(distSq: number, sigmaSq: number): number {
  return Math.exp(-distSq / (2 * sigmaSq));
}

/**
 * Generates a Pixar animated-feature stylized 3D head mesh
 * preserving Three.js SphereGeometry UVs (front +Z cleanly at u = 0.25)
 * with generous expressive Pixar proportions, soft rounded cheeks,
 * recessed sockets for big glossy eyes, integrated Pixar nose, and gentle jawline.
 */
export function createSculptedHeadGeometry(variant: 'mariam' | 'anass'): THREE.BufferGeometry {
  const isFemale = variant === 'mariam';
  const radius = isFemale ? 0.168 : 0.174;
  const geom = new THREE.SphereGeometry(radius, 52, 40);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Classic Pixar oval charm
    x *= isFemale ? 0.92 : 0.94;
    y *= isFemale ? 1.03 : 1.07;
    z *= isFemale ? 0.96 : 0.96;

    const ny = y / (radius * 1.05);

    // 1. Soft Pixar heart/oval chin for Mariam, friendly structured jaw for Anass
    if (ny < 0) {
      const lower = -ny;
      const frontMask = z > 0 ? 1 : 0.52;
      const taper = isFemale ? 0.31 * Math.pow(lower, 1.32) : 0.18 * Math.pow(lower, 1.42);
      x *= 1 - taper * frontMask;

      if (z > 0.04 && lower > 0.42) {
        const chinG = gaussian(x * x + (y + 0.138) ** 2, 0.002);
        z += chinG * (isFemale ? 0.014 : 0.022);
        y -= chinG * (isFemale ? 0.008 : 0.012);
      }

      if (!isFemale && lower > 0.22 && lower < 0.74 && Math.abs(x) > 0.075) {
        const jawG = gaussian((Math.abs(x) - 0.112) ** 2 + (y + 0.082) ** 2, 0.0018);
        x += Math.sign(x) * jawG * 0.012;
      }
    }

    if (z > 0.04) {
      // 2. Generous eye-socket hollows for big luminous Pixar eyes
      const eyeX = isFemale ? 0.056 : 0.058;
      const eyeY = isFemale ? 0.016 : 0.018;
      const leftEyeSq = (x + eyeX) ** 2 + (y - eyeY) ** 2;
      const rightEyeSq = (x - eyeX) ** 2 + (y - eyeY) ** 2;
      const socket = gaussian(leftEyeSq, 0.00095) + gaussian(rightEyeSq, 0.00095);
      z -= socket * 0.019;

      // 3. Soft Pixar rosy cheek fullness
      const cheekX = isFemale ? 0.075 : 0.078;
      const leftCheek = gaussian((x + cheekX) ** 2 + (y + 0.024) ** 2, 0.0018);
      const rightCheek = gaussian((x - cheekX) ** 2 + (y + 0.024) ** 2, 0.0018);
      z += (leftCheek + rightCheek) * (isFemale ? 0.021 : 0.013);
      x += (rightCheek - leftCheek) * (isFemale ? 0.009 : 0.004);

      // 4. Cute seamless Pixar button/rounded nose integrated into the face mesh
      const bridgeG =
        gaussian(x * x, 0.00024) * gaussian((y - 0.002) ** 2, 0.00075);
      const tipG = gaussian(x * x + (y + 0.022) ** 2, 0.00038);
      z += bridgeG * (isFemale ? 0.014 : 0.018) + tipG * (isFemale ? 0.026 : 0.028);
      y += tipG * (isFemale ? 0.006 : 0.002); // Slight cute upturned nose tip for Mariam

      // 5. Gentle brow & smile cheek lift
      const browG =
        (gaussian((x + eyeX) ** 2, 0.0011) + gaussian((x - eyeX) ** 2, 0.0011)) *
        gaussian((y - 0.062) ** 2, 0.00034);
      z += browG * (isFemale ? 0.007 : 0.013);

      const mouthG =
        gaussian(x * x, 0.0013) * gaussian((y + 0.066) ** 2, 0.00036);
      z += mouthG * (isFemale ? 0.012 : 0.011);
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates Mariam's plush, smooth Pixar mocha-taupe hijab hood matching the reference picture:
 * rounded soft dome, deep draped side pleats, smooth chin wrap, and flowing back drape.
 */
export function createSculptedHijabHoodGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.205, 52, 40);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Smooth voluminous cozy Pixar hijab silhouette
    x *= 1.04;
    y *= 1.05;
    z *= 1.11;

    // Gentle back drape & lower neck sweep (integrated smoothly, zero harsh seams)
    if (z < -0.02) {
      const backDrape = gaussian(x * x + (y + 0.04) ** 2 + (z + 0.21) ** 2, 0.012);
      z -= backDrape * 0.062;
      y -= backDrape * 0.032;
    }

    // Soft organic curved silk drapery folds curving from forehead toward the back
    const angle = Math.atan2(y, x);
    const sideMask = Math.min(1, Math.max(0, (0.14 - z) / 0.14));
    const folds =
      (Math.sin(angle * 6 + z * 12) * 0.0055 + Math.cos(angle * 3 - z * 8) * 0.004) * sideMask;
    const radial = Math.hypot(x, y) || 1;
    x += (x / radial) * folds;
    y += (y / radial) * folds;

    // Tuck softly under the chin to meet the stacked neck scarf wraps
    if (y < -0.11 && z > -0.04) {
      const tuck = Math.min(1, (-0.11 - y) / 0.09);
      x *= 1 - tuck * 0.2;
      z *= 1 - tuck * 0.18;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds Mariam's graceful fitted black modest tunic (matching the picture:
 * softly tailored at waist, gently flared over hips down to mid-thigh/upper knees)
 * OR full flowing pleated modest skirt when other palettes are chosen.
 */
export function createMariamTunicGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.225, 0.0),   // Soft modest tunic hem
    new THREE.Vector2(0.205, 0.16),  // Gentle hip flare
    new THREE.Vector2(0.175, 0.34),  // Soft waist
    new THREE.Vector2(0.142, 0.48),  // Tailored upper waist
    new THREE.Vector2(0.166, 0.66),  // Chest
    new THREE.Vector2(0.172, 0.78),  // Shoulders
    new THREE.Vector2(0.11, 0.84),   // Collar neckline
  ];
  const geom = new THREE.LatheGeometry(profile, 44);
  geom.scale(1.06, 1.0, 0.72);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a gracefully pleated flared modest maxi dress geometry for alternate palettes.
 */
export function createPleatedSkirtGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.275, 0.0),
    new THREE.Vector2(0.252, 0.16),
    new THREE.Vector2(0.222, 0.38),
    new THREE.Vector2(0.188, 0.61),
    new THREE.Vector2(0.158, 0.78),
    new THREE.Vector2(0.136, 0.86),
  ];
  const geom = new THREE.LatheGeometry(profile, 48);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const flareWeight = 1 - y / 0.86;
    const pleat =
      1 +
      Math.sin(angle * 12) * 0.026 * flareWeight +
      Math.cos(angle * 6 + 0.5) * 0.014 * flareWeight;
    pos.setXYZ(i, x * pleat, y, z * pleat);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a soft draped hijab shoulder shawl cape geometry.
 */
export function createHijabShawlGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.225, 0.0),
    new THREE.Vector2(0.195, 0.07),
    new THREE.Vector2(0.155, 0.145),
    new THREE.Vector2(0.115, 0.22),
  ];
  const geom = new THREE.LatheGeometry(profile, 40);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const fold = 1 + Math.sin(angle * 8) * 0.022 * (1 - y / 0.22);
    const zScale = z > 0 ? 1.15 : 1.08;
    const dipY = z > 0 && y < 0.12 ? y - 0.045 * (z / 0.24) : y;
    pos.setXYZ(i, x * 1.03 * fold, dipY, z * zScale * fold);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a tailored curved torso silhouette (Mariam's coat & Anass's fitted polo / blazer).
 */
export function createTailoredTorsoGeometry(broadShoulders: boolean): THREE.BufferGeometry {
  const profile = broadShoulders
    ? [
        new THREE.Vector2(0.16, 0.0),
        new THREE.Vector2(0.168, 0.14),
        new THREE.Vector2(0.194, 0.34),
        new THREE.Vector2(0.214, 0.47),
        new THREE.Vector2(0.135, 0.53),
      ]
    : [
        new THREE.Vector2(0.142, 0.0),
        new THREE.Vector2(0.134, 0.12),
        new THREE.Vector2(0.156, 0.28),
        new THREE.Vector2(0.166, 0.39),
        new THREE.Vector2(0.106, 0.44),
      ];
  const geom = new THREE.LatheGeometry(profile, 32);
  geom.scale(1.06, 1.0, 0.68);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a sleek rounded contoured shoe mesh (ballet flat or clean low-top sneaker).
 */
export function createSculptedShoeGeometry(kind: 'flat' | 'sneaker'): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const w = kind === 'flat' ? 0.044 : 0.052;
  const back = -0.075;
  const front = kind === 'flat' ? 0.115 : 0.132;

  shape.moveTo(-w * 0.85, back);
  shape.quadraticCurveTo(-w, 0, -w * 0.92, front * 0.72);
  shape.quadraticCurveTo(0, front * 1.12, w * 0.92, front * 0.72);
  shape.quadraticCurveTo(w, 0, w * 0.85, back);
  shape.quadraticCurveTo(0, back - 0.025, -w * 0.85, back);

  const depth = kind === 'flat' ? 0.044 : 0.064;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geom.rotateX(Math.PI / 2);
  geom.translate(0, depth * 0.5 + 0.012, 0);
  geom.computeVertexNormals();
  return geom;
}
