import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import {
  ANASS_SUIT_PALETTES,
  detectRoom,
  HIJAB_PALETTES,
  SCULPTURES,
} from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { RoomId } from '../../types/museum';
import {
  createCharacterFaceTexture,
  createContactShadowTexture,
  createFabricBumpTexture,
  createMariamFloralTexture,
  createNameTagTexture,
} from '../../utils/proceduralTextures';

const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: 0, z: 0, r: 1.18 },
  { x: -13, z: 0, r: 1.18 },
  { x: 13, z: 0, r: 1.18 },
  { x: 0, z: -10.6, r: 2.18 },
  { x: 0, z: -14.2, r: 0.92 },
  { x: -3.8, z: 2.8, r: 1.25 },
  { x: 3.8, z: 2.8, r: 1.25 },
  { x: -13, z: 3.3, r: 1.25 },
  { x: 13, z: 3.3, r: 1.25 },
];

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

/**
 * Builds a gracefully pleated flared modest maxi dress geometry via LatheGeometry + subtle pleat ripples.
 */
function createPleatedSkirtGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.262, 0.18),
    new THREE.Vector2(0.232, 0.4),
    new THREE.Vector2(0.195, 0.62),
    new THREE.Vector2(0.165, 0.78),
    new THREE.Vector2(0.138, 0.87),
  ];
  const geom = new THREE.LatheGeometry(profile, 36);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const flareWeight = 1 - y / 0.87;
    const pleat = 1 + Math.sin(angle * 12) * 0.032 * flareWeight;
    pos.setXYZ(i, x * pleat, y, z * pleat);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a smooth sculpted modest hijab shoulder shawl cape geometry.
 */
function createHijabShawlGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.235, 0.0),
    new THREE.Vector2(0.205, 0.08),
    new THREE.Vector2(0.155, 0.16),
    new THREE.Vector2(0.112, 0.23),
  ];
  const geom = new THREE.LatheGeometry(profile, 30);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Elongate slightly forward & downward over chest for natural hijab drape
    const zScale = z > 0 ? 1.18 : 1.04;
    const dipY = z > 0 && y < 0.12 ? y - 0.05 * (z / 0.25) : y;
    pos.setXYZ(i, x * 1.04, dipY, z * zScale);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a tailored curved torso silhouette (used for Mariam's fitted modest coat & Anass's jacket).
 */
function createTailoredTorsoGeometry(broadShoulders: boolean): THREE.BufferGeometry {
  const profile = broadShoulders
    ? [
        new THREE.Vector2(0.158, 0.0),
        new THREE.Vector2(0.165, 0.14),
        new THREE.Vector2(0.185, 0.34),
        new THREE.Vector2(0.205, 0.48),
        new THREE.Vector2(0.13, 0.54),
      ]
    : [
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.136, 0.12),
        new THREE.Vector2(0.156, 0.28),
        new THREE.Vector2(0.165, 0.39),
        new THREE.Vector2(0.105, 0.44),
      ];
  const geom = new THREE.LatheGeometry(profile, 24);
  // Flatten Z slightly so torso has natural chest/back proportions instead of circular
  geom.scale(1.06, 1.0, 0.68);
  geom.computeVertexNormals();
  return geom;
}

const BillboardTag: React.FC<{
  texture: THREE.Texture;
  y: number;
  width?: number;
}> = ({ texture, y, width = 0.72 }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.quaternion.copy(camera.quaternion);
    }
  });
  return (
    <mesh ref={meshRef} position={[0, y, 0]}>
      <planeGeometry args={[width, width * 0.25]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
};

class GlbErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Loads a custom rigged .glb avatar (Ready Player Me, Avaturn, Mixamo, or Blender),
 * auto-scales it to the target height, grounds its feet at y=0, and cross-fades Idle/Walk/Talk animations.
 */
const GLBCharacterModel: React.FC<{
  url: string;
  targetHeight: number;
  motionRef: React.MutableRefObject<{ speed: number; talking: boolean }>;
}> = ({ url, targetHeight, motionRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF(url);
  const { actions, names } = useAnimations(gltf.animations, groupRef);
  const activeClipRef = useRef<string | null>(null);

  const normalized = useMemo(() => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0.05 ? targetHeight / size.y : 1;
    const yOffset = -box.min.y * scale;
    return { scale, yOffset };
  }, [gltf.scene, targetHeight]);

  const clipMap = useMemo(() => {
    const walk = names.find((n) => /walk|run|jog|move|stride/i.test(n));
    const talk = names.find((n) => /talk|point|wave|greet|gesture/i.test(n));
    const idle = names.find((n) => /idle|stand|breath|wait/i.test(n)) ?? names[0];
    return { walk, talk, idle };
  }, [names]);

  useFrame(() => {
    const { speed, talking } = motionRef.current;
    let desired: string | undefined = clipMap.idle;
    if (speed > 0.35 && clipMap.walk) desired = clipMap.walk;
    else if (talking && clipMap.talk) desired = clipMap.talk;

    if (desired && desired !== activeClipRef.current && actions[desired]) {
      const prev = activeClipRef.current ? actions[activeClipRef.current] : null;
      const next = actions[desired]!;
      next.reset().fadeIn(0.24).play();
      if (prev && prev !== next) prev.fadeOut(0.24);
      activeClipRef.current = desired;
    }
  });

  useEffect(() => {
    if (clipMap.idle && actions[clipMap.idle]) {
      actions[clipMap.idle]!.reset().play();
      activeClipRef.current = clipMap.idle;
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, clipMap.idle]);

  return (
    <group ref={groupRef} scale={normalized.scale} position={[0, normalized.yOffset, 0]}>
      <primitive object={gltf.scene} />
    </group>
  );
};

/**
 * Helper to look up world position of currently highlighted artwork/sculpture for live head tracking.
 */
function getLookTargetPos(
  interactionTarget: ReturnType<typeof useMuseum>['interactionTarget'],
  memories: ReturnType<typeof useMuseum>['memories']
): { x: number; y: number; z: number } | null {
  if (!interactionTarget) return null;
  if (interactionTarget.type === 'memory') {
    const m = memories.find((it) => it.id === interactionTarget.id);
    if (m) return { x: m.position[0], y: m.position[1], z: m.position[2] };
  } else if (interactionTarget.type === 'sculpture') {
    const sc = SCULPTURES.find((it) => it.id === interactionTarget.id);
    if (sc) return { x: sc.position[0], y: 1.5, z: sc.position[2] };
  }
  return null;
}

/**
 * Mariam — Playable character wearing a sculpted silk hijab (with live wardrobe colors),
 * pleated LatheGeometry dress, 2-joint knees/elbows, eye blinking, exhibit head-tracking,
 * Hold Hands animation, and optional .glb avatar support.
 */
const MariamAvatar: React.FC<{
  shadowTex: THREE.Texture;
  silkBump: THREE.Texture;
  floralTex: THREE.Texture;
  faceTex: THREE.Texture;
}> = ({ shadowTex, silkBump, floralTex, faceTex }) => {
  const {
    mariamStateRef,
    anassStateRef,
    cameraMode,
    holdingHands,
    settings,
    mariamGlbUrl,
    interactionTarget,
    memories,
  } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const torsoTwistRef = useRef<THREE.Group>(null);

  // 2-joint legs (thigh + shin/knee)
  const leftThighRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  // 2-joint arms (upper + elbow/forearm)
  const leftUpperArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightUpperArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  // 2-segment flowing silk hijab tail
  const scarfUpperRef = useRef<THREE.Group>(null);
  const scarfLowerRef = useRef<THREE.Group>(null);

  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);

  const walkPhaseRef = useRef(0);
  const smoothYawRef = useRef(Math.PI);
  const nextBlinkRef = useRef(2.6);
  const blinkEndRef = useRef(0);
  const glbMotionRef = useRef({ speed: 0, talking: false });

  const nameTex = useMemo(() => createNameTagTexture('Mariam', '', '#e79aa6'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const geos = useMemo(() => {
    return {
      skirt: createPleatedSkirtGeometry(),
      shawl: createHijabShawlGeometry(),
      torso: createTailoredTorsoGeometry(false),
    };
  }, []);

  useEffect(() => {
    return () => {
      geos.skirt.dispose();
      geos.shawl.dispose();
      geos.torso.dispose();
    };
  }, [geos]);

  const palette = HIJAB_PALETTES[settings.appearance?.mariamHijab ?? 'signature'] ?? HIJAB_PALETTES.signature;

  // Delicate champagne-gold beads arcing along the front forehead edge of Mariam's hijab
  const hijabBeads = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 17;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0..1 across forehead arch
      const ang = -Math.PI * 0.44 + t * Math.PI * 0.88;
      const bx = Math.sin(ang) * 0.146;
      const by = Math.cos(ang) * 0.15 - 0.008;
      const bz = 0.052 + Math.cos(ang) * 0.015;
      pts.push([bx, by, bz]);
    }
    return pts;
  }, []);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshPhysicalMaterial({
        color: '#e7baa0',
        roughness: 0.54,
        clearcoat: 0.08,
        sheen: 0.25,
        sheenColor: new THREE.Color('#f7d5bd'),
      }),
      faceMat: new THREE.MeshPhysicalMaterial({
        map: faceTex,
        roughness: 0.52,
        clearcoat: 0.08,
        sheen: 0.22,
        sheenColor: new THREE.Color('#f7d5bd'),
      }),
      irisOuter: new THREE.MeshStandardMaterial({ color: '#586448', roughness: 0.2 }), // Hazel-green eyes!
      irisInner: new THREE.MeshStandardMaterial({ color: '#8f7848', roughness: 0.2 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#140d0a', roughness: 0.1 }),
      white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15 }),
      lash: new THREE.MeshStandardMaterial({ color: '#1c120e', roughness: 0.6 }),
      hijab: new THREE.MeshPhysicalMaterial({
        color: palette.hijab,
        roughness: 0.62,
        metalness: 0.04,
        bumpMap: silkBump,
        bumpScale: 0.008,
        sheen: 0.88,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color(palette.hijabSheen),
      }),
      hijabInner: new THREE.MeshPhysicalMaterial({
        color: palette.inner,
        roughness: 0.72,
        sheen: 0.5,
        sheenColor: new THREE.Color(palette.hijabSheen),
      }),
      neckWrapDark: new THREE.MeshPhysicalMaterial({
        color: '#222124',
        roughness: 0.78,
        sheen: 0.4,
        sheenColor: new THREE.Color('#4a484f'),
      }),
      coat: new THREE.MeshPhysicalMaterial({
        color: palette.coat,
        roughness: 0.72,
        bumpMap: silkBump,
        bumpScale: 0.006,
        sheen: 0.62,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color(palette.floralPanel ? '#4e4c54' : palette.hijabSheen),
      }),
      floralMat: new THREE.MeshPhysicalMaterial({
        map: floralTex,
        roughness: 0.68,
        bumpMap: silkBump,
        bumpScale: 0.005,
        sheen: 0.55,
        sheenRoughness: 0.48,
        sheenColor: new THREE.Color('#d8c8b8'),
      }),
      dress: new THREE.MeshPhysicalMaterial({
        color: palette.dress,
        roughness: 0.76,
        bumpMap: silkBump,
        bumpScale: 0.007,
        sheen: 0.55,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(palette.floralPanel ? '#48464d' : '#fffaf2'),
      }),
      gold: new THREE.MeshStandardMaterial({ color: '#e6c068', roughness: 0.18, metalness: 0.94 }),
      shoe: new THREE.MeshStandardMaterial({ color: '#262224', roughness: 0.38 }),
      bag: new THREE.MeshStandardMaterial({ color: '#1b1a1d', roughness: 0.45, metalness: 0.08 }),
    };
  }, [palette, silkBump, floralTex, faceTex]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mariamStateRef.current;
    if (!rootRef.current) return;

    const shouldShow = cameraMode === 'third' && m.cameraDistance > 0.88;
    rootRef.current.visible = shouldShow;
    if (!shouldShow) return;

    rootRef.current.position.set(m.x, Math.max(0, m.y), m.z);
    smoothYawRef.current = lerpAngle(smoothYawRef.current, m.facingYaw, Math.min(1, delta * 11));
    rootRef.current.rotation.y = smoothYawRef.current;

    glbMotionRef.current.speed = m.speed;

    const movingFactor = THREE.MathUtils.clamp(m.speed / 3.2, 0, 1.35);
    if (movingFactor > 0.05) {
      walkPhaseRef.current += delta * (6.4 + movingFactor * 2.4);
    }

    const t = state.clock.elapsedTime;
    const isWalking = movingFactor > 0.05;
    const wAmp = Math.min(1, movingFactor);
    const phase = walkPhaseRef.current;

    // Subtle body bounce & natural hip counter-twist
    const bounce = isWalking
      ? Math.abs(Math.sin(phase)) * 0.025 * wAmp
      : Math.sin(t * 2.0) * 0.007;
    if (bodyBounceRef.current) bodyBounceRef.current.position.y = bounce;
    if (torsoTwistRef.current) {
      torsoTwistRef.current.rotation.y = isWalking ? Math.sin(phase) * 0.075 * wAmp : 0;
    }

    // 2-Joint Legs (thigh swing + realistic trailing knee bend)
    const lHip = isWalking ? Math.sin(phase) * 0.42 * wAmp : 0;
    const rHip = isWalking ? -Math.sin(phase) * 0.42 * wAmp : 0;
    const lKnee = isWalking ? Math.max(0, -Math.cos(phase)) * 0.52 * wAmp : 0;
    const rKnee = isWalking ? Math.max(0, Math.cos(phase)) * 0.52 * wAmp : 0;

    if (leftThighRef.current) leftThighRef.current.rotation.x = lHip;
    if (leftShinRef.current) leftShinRef.current.rotation.x = lKnee;
    if (rightThighRef.current) rightThighRef.current.rotation.x = rHip;
    if (rightShinRef.current) rightShinRef.current.rotation.x = rKnee;

    // 2-Joint Arms (with Hold Hands pose on Mariam's right arm!)
    const lShoulderX = isWalking ? -Math.sin(phase) * 0.34 * wAmp : -0.05;
    const lElbowX = isWalking ? -0.22 - Math.max(0, Math.sin(phase)) * 0.25 * wAmp : -0.18;
    if (leftUpperArmRef.current) {
      leftUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(leftUpperArmRef.current.rotation.x, lShoulderX, delta * 10);
      leftUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(leftUpperArmRef.current.rotation.z, 0.07, delta * 10);
    }
    if (leftForearmRef.current) {
      leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, lElbowX, delta * 10);
    }

    // Mariam's right arm reaches gently to hold Anass's hand when holdingHands is active!
    const distAnass = Math.hypot(anassStateRef.current.x - m.x, anassStateRef.current.z - m.z);
    const activelyHolding = holdingHands && distAnass < 1.25;

    const rShoulderX = activelyHolding
      ? -0.28 + Math.sin(phase) * 0.09 * wAmp
      : isWalking
      ? Math.sin(phase) * 0.34 * wAmp
      : -0.05;
    const rShoulderZ = activelyHolding ? 0.22 : -0.07;
    const rElbowX = activelyHolding
      ? -0.24
      : isWalking
      ? -0.22 - Math.max(0, -Math.sin(phase)) * 0.25 * wAmp
      : -0.18;

    if (rightUpperArmRef.current) {
      rightUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(rightUpperArmRef.current.rotation.x, rShoulderX, delta * 9);
      rightUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(rightUpperArmRef.current.rotation.z, rShoulderZ, delta * 9);
    }
    if (rightForearmRef.current) {
      rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, rElbowX, delta * 9);
    }

    // 2-Segment Flowing Hijab Scarf Tail secondary cloth motion
    if (scarfUpperRef.current) {
      scarfUpperRef.current.rotation.x = 0.14 + Math.sin(t * 2.2 + phase * 0.45) * (0.04 + wAmp * 0.07);
    }
    if (scarfLowerRef.current) {
      scarfLowerRef.current.rotation.x = 0.12 + Math.sin(t * 2.2 + phase * 0.45 - 0.8) * (0.05 + wAmp * 0.09);
    }

    // Organic Eye Blinking
    if (t >= nextBlinkRef.current) {
      blinkEndRef.current = t + 0.14;
      nextBlinkRef.current = t + 2.9 + Math.random() * 2.4;
    }
    const blinkScale = t < blinkEndRef.current ? 0.12 : 1.0;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, blinkScale, delta * 28);
    if (rightEyeRef.current) rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, blinkScale, delta * 28);

    // Subtle Head-Tracking toward nearby exhibit or Anass
    if (headRef.current) {
      let desiredHeadYaw = Math.sin(t * 0.7) * 0.05 * (1 - wAmp);
      let desiredHeadPitch = 0;
      const lookPos = getLookTargetPos(interactionTarget, memories);
      if (lookPos) {
        const worldAngle = Math.atan2(lookPos.x - m.x, lookPos.z - m.z);
        let rel = ((worldAngle - smoothYawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (rel < -Math.PI) rel += Math.PI * 2;
        desiredHeadYaw = THREE.MathUtils.clamp(rel, -0.65, 0.65);
        desiredHeadPitch = THREE.MathUtils.clamp((1.5 - lookPos.y) * 0.18, -0.25, 0.22);
      } else if (activelyHolding && !isWalking) {
        desiredHeadYaw = -0.26; // Warm glance toward Anass
      }
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, desiredHeadYaw, delta * 5.5);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, desiredHeadPitch, delta * 5.5);
    }
  });

  const proceduralMariam = (
    <group ref={bodyBounceRef}>
      {/* 2-Joint Legs & Ballet Flats */}
      <group ref={leftThighRef} position={[-0.085, 0.72, 0]}>
        <mesh position={[0, -0.17, 0]} material={mats.dress}>
          <capsuleGeometry args={[0.052, 0.26, 6, 10]} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.34, 0]}>
          <mesh position={[0, -0.16, 0]} material={mats.dress}>
            <capsuleGeometry args={[0.044, 0.24, 6, 10]} />
          </mesh>
          <mesh position={[0, -0.33, 0.035]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.085, 0.06, 0.18]} />
          </mesh>
        </group>
      </group>

      <group ref={rightThighRef} position={[0.085, 0.72, 0]}>
        <mesh position={[0, -0.17, 0]} material={mats.dress}>
          <capsuleGeometry args={[0.052, 0.26, 6, 10]} />
        </mesh>
        <group ref={rightShinRef} position={[0, -0.34, 0]}>
          <mesh position={[0, -0.16, 0]} material={mats.dress}>
            <capsuleGeometry args={[0.044, 0.24, 6, 10]} />
          </mesh>
          <mesh position={[0, -0.33, 0.035]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.085, 0.06, 0.18]} />
          </mesh>
        </group>
      </group>

      {/* Sculpted Pleated Modest Maxi Dress */}
      <mesh position={[0, 0.09, 0]} geometry={geos.skirt} material={mats.dress} castShadow receiveShadow />

      {/* Upper Body Group (counter-twists gently during stride) */}
      <group ref={torsoTwistRef}>
        {/* Longline Coat Flowing Panels */}
        <mesh position={[0, 0.62, -0.025]} material={mats.coat} castShadow>
          <cylinderGeometry args={[0.158, 0.248, 0.64, 22, 1, false, Math.PI * 0.2, Math.PI * 1.6]} />
        </mesh>

        {/* Sculpted Tailored Modest Upper Torso (Black Floral Print when Signature!) */}
        <mesh
          position={[0, 0.94, 0]}
          geometry={geos.torso}
          material={palette.floralPanel ? mats.floralMat : mats.coat}
          castShadow
        />
        {!palette.floralPanel && (
          <mesh position={[0, 1.12, 0.095]} material={mats.dress}>
            <boxGeometry args={[0.105, 0.33, 0.07]} />
          </mesh>
        )}

        {/* Signature Chunky Gold Cuban-Link Chain Necklace */}
        <mesh position={[0, 1.245, 0.055]} rotation={[0.72, 0, 0]} material={mats.gold}>
          <torusGeometry args={[0.095, 0.01, 10, 26, Math.PI * 1.15]} />
        </mesh>

        {/* Braided Black Crossbody Bag Strap */}
        <mesh position={[0.02, 1.07, 0.088]} rotation={[0, 0, 0.62]} material={mats.bag}>
          <boxGeometry args={[0.028, 0.44, 0.018]} />
        </mesh>

        {/* Champagne-Gold Waist Belt & Clasp */}
        <mesh position={[0, 0.96, 0]} scale={[1.05, 1, 0.72]} material={mats.gold}>
          <torusGeometry args={[0.145, 0.013, 10, 28]} />
        </mesh>
        <mesh position={[0, 0.96, 0.11]} material={mats.gold}>
          <boxGeometry args={[0.042, 0.03, 0.015]} />
        </mesh>

        {/* Delicate Crossbody Gallery Clutch Bag on Left Hip */}
        <group position={[-0.2, 0.86, 0.02]} rotation={[0, 0.15, 0.12]}>
          <mesh material={mats.bag} castShadow>
            <boxGeometry args={[0.055, 0.12, 0.16]} />
          </mesh>
          <mesh position={[-0.03, 0.01, 0]} material={mats.gold}>
            <boxGeometry args={[0.008, 0.022, 0.032]} />
          </mesh>
        </group>

        {/* Rounded Shoulder Caps */}
        <mesh position={[-0.195, 1.3, 0]} material={mats.coat} castShadow>
          <sphereGeometry args={[0.058, 14, 14]} />
        </mesh>
        <mesh position={[0.195, 1.3, 0]} material={mats.coat} castShadow>
          <sphereGeometry args={[0.058, 14, 14]} />
        </mesh>

        {/* 2-Joint Left Arm with Mariam's 3 Stacked Woven Gold Bangles! */}
        <group ref={leftUpperArmRef} position={[-0.205, 1.29, 0]}>
          <mesh position={[0, -0.12, 0]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.045, 0.16, 8, 12]} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.23, 0]}>
            <mesh position={[0, -0.11, 0]} material={mats.coat} castShadow>
              <capsuleGeometry args={[0.04, 0.15, 8, 12]} />
            </mesh>
            {/* Three stacked Moroccan gold bracelets */}
            {[-0.185, -0.2, -0.215].map((by, bi) => (
              <mesh key={bi} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
                <torusGeometry args={[0.041, 0.006, 8, 18]} />
              </mesh>
            ))}
            <mesh position={[0, -0.24, 0.01]} material={mats.skin}>
              <sphereGeometry args={[0.039, 12, 12]} />
            </mesh>
          </group>
        </group>

        {/* 2-Joint Right Arm (Reaches to hold Anass's hand!) */}
        <group ref={rightUpperArmRef} position={[0.205, 1.29, 0]}>
          <mesh position={[0, -0.12, 0]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.045, 0.16, 8, 12]} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.23, 0]}>
            <mesh position={[0, -0.11, 0]} material={mats.coat} castShadow>
              <capsuleGeometry args={[0.04, 0.15, 8, 12]} />
            </mesh>
            <mesh position={[0, -0.235, 0.01]} material={mats.skin}>
              <sphereGeometry args={[0.039, 12, 12]} />
            </mesh>
          </group>
        </group>

        {/* Sculpted Layered Silk Hijab Shoulder Mantle + Snug Neck Wrap */}
        <mesh position={[0, 1.19, 0]} geometry={geos.shawl} material={palette.floralPanel ? mats.neckWrapDark : mats.hijab} castShadow />
        <mesh position={[0, 1.32, 0.01]} material={mats.hijabInner} castShadow>
          <cylinderGeometry args={[0.092, 0.122, 0.16, 20]} />
        </mesh>

        {/* 2-Segment Articulated Flowing Silk Scarf Tail */}
        <group ref={scarfUpperRef} position={[-0.085, 1.32, -0.115]} rotation={[0.14, 0.18, 0.1]}>
          <mesh position={[0, -0.12, -0.02]} material={mats.hijab} castShadow>
            <capsuleGeometry args={[0.068, 0.18, 8, 14]} />
          </mesh>
          <group ref={scarfLowerRef} position={[0, -0.24, -0.03]}>
            <mesh position={[0, -0.11, -0.015]} material={mats.hijab} castShadow>
              <capsuleGeometry args={[0.056, 0.15, 8, 14]} />
            </mesh>
          </group>
        </group>

        {/* ================= HEAD & MARIAM'S BEADED TAUPE SILK HIJAB ================= */}
        <group ref={headRef} position={[0, 1.5, 0]}>
          {/* Outer Sculpted Silk Hijab Hood */}
          <mesh position={[0, 0.014, -0.028]} scale={[1.05, 1.07, 1.1]} material={mats.hijab} castShadow>
            <sphereGeometry args={[0.166, 28, 26]} />
          </mesh>
          {/* Soft Back Hijab Bun Silhouette */}
          <mesh position={[0, -0.015, -0.158]} scale={[0.95, 0.9, 0.85]} material={mats.hijab} castShadow>
            <sphereGeometry args={[0.095, 18, 16]} />
          </mesh>
          {/* Face-Framing Draped Silk Side Folds */}
          <mesh position={[0, -0.005, 0.025]} rotation={[0.08, 0, 0]} scale={[1.02, 1.06, 0.88]} material={mats.hijab}>
            <torusGeometry args={[0.142, 0.03, 12, 28]} />
          </mesh>
          {/* Sparkling Gold-Beaded Trim along Front Forehead Edge (from mariam.jpg!) */}
          {palette.beadedTrim && (
            <group>
              {hijabBeads.map(([bx, by, bz], bi) => (
                <mesh key={bi} position={[bx, by, bz]} material={mats.gold}>
                  <sphereGeometry args={[0.0062, 8, 8]} />
                </mesh>
              ))}
            </group>
          )}
          {/* Inner Satin Underscarf Hairline Band */}
          <mesh position={[0, 0.028, 0.015]} rotation={[0.1, 0, 0]} material={mats.hijabInner}>
            <sphereGeometry args={[0.154, 22, 20]} />
          </mesh>

          {/* Expressive Warm Portrait-Textured Face */}
          <mesh position={[0, -0.002, 0.036]} scale={[0.92, 1.01, 0.94]} material={mats.faceMat} castShadow>
            <sphereGeometry args={[0.138, 32, 28]} />
          </mesh>

          {/* Delicate Sculpted Nose */}
          <mesh position={[0, -0.012, 0.164]} rotation={[0.2, 0, 0]} material={mats.skin}>
            <coneGeometry args={[0.013, 0.03, 10]} />
          </mesh>

          {/* Expressive Hazel-Green Eyes with Blinking, Catchlights & Natural Lashes */}
          {([-0.045, 0.045] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.014, 0.149]}>
              <group ref={i === 0 ? leftEyeRef : rightEyeRef}>
                <mesh scale={[1.18, 0.92, 0.65]} material={mats.white}>
                  <sphereGeometry args={[0.02, 14, 12]} />
                </mesh>
                {/* Hazel-Green Outer Iris */}
                <mesh position={[0, 0, 0.009]} material={mats.irisOuter}>
                  <sphereGeometry args={[0.0145, 14, 12]} />
                </mesh>
                {/* Warm Golden-Hazel Inner Ring */}
                <mesh position={[0, 0, 0.014]} material={mats.irisInner}>
                  <sphereGeometry args={[0.0105, 12, 10]} />
                </mesh>
                {/* Pupil */}
                <mesh position={[0, 0, 0.0175]} material={mats.pupil}>
                  <sphereGeometry args={[0.0068, 10, 10]} />
                </mesh>
                {/* Double Specular Catchlight */}
                <mesh position={[0.0048, 0.0045, 0.022]} material={mats.white}>
                  <sphereGeometry args={[0.0038, 8, 8]} />
                </mesh>
                {/* Delicate Curved Upper Eyelash Rim */}
                <mesh position={[0, 0.013, 0.006]} rotation={[0, 0, i === 0 ? 0.14 : -0.14]} material={mats.lash}>
                  <boxGeometry args={[0.039, 0.0055, 0.008]} />
                </mesh>
              </group>
            </group>
          ))}

          {/* Delicate Champagne-Gold Hijab Pin */}
          <mesh position={[0.078, -0.115, 0.122]} material={mats.gold}>
            <sphereGeometry args={[0.013, 12, 12]} />
          </mesh>
        </group>
      </group>
    </group>
  );

  return (
    <group ref={rootRef} position={[0, 0, 3.2]}>
      <BillboardTag texture={nameTex} y={1.92} width={0.62} />

      {/* Grounded Soft Contact Shadow */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {mariamGlbUrl ? (
        <GlbErrorBoundary fallback={proceduralMariam}>
          <Suspense fallback={proceduralMariam}>
            <GLBCharacterModel url={mariamGlbUrl} targetHeight={1.64} motionRef={glbMotionRef} />
          </Suspense>
        </GlbErrorBoundary>
      ) : (
        proceduralMariam
      )}
    </group>
  );
};

function getDoorwayGoal(
  fromRoom: RoomId,
  toRoom: RoomId
): { x: number; z: number; doorId: string } {
  if (fromRoom === 'atrium') {
    if (toRoom === 'west') return { x: -8.2, z: 0, doorId: 'door-west' };
    if (toRoom === 'east') return { x: 8.2, z: 0, doorId: 'door-east' };
    return { x: 0, z: -7.2, doorId: 'door-conservatory' };
  }
  if (fromRoom === 'west') return { x: -5.8, z: 0, doorId: 'door-west' };
  if (fromRoom === 'east') return { x: 5.8, z: 0, doorId: 'door-east' };
  return { x: 0, z: -4.8, doorId: 'door-conservatory' };
}

/**
 * Anass — Personal Museum Guide Companion with tailored wool blazer, 2-joint knees/elbows,
 * eye blinking, gallery presenting/pointing gesture, Hold Hands mode, doorway routing, and .glb loader.
 */
const AnassGuideAvatar: React.FC<{
  shadowTex: THREE.Texture;
  woolBump: THREE.Texture;
  faceTex: THREE.Texture;
}> = ({ shadowTex, woolBump, faceTex }) => {
  const {
    mariamStateRef,
    anassStateRef,
    openDoors,
    toggleDoor,
    interactionTarget,
    askAnass,
    activeRoom,
    holdingHands,
    guideMessage,
    settings,
    anassGlbUrl,
    memories,
  } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const torsoTwistRef = useRef<THREE.Group>(null);
  const handGlowRef = useRef<THREE.Mesh>(null);

  // 2-joint legs
  const leftThighRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  // 2-joint arms
  const leftUpperArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightUpperArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);

  const posRef = useRef({ x: 1.15, z: 3.35 });
  const yawRef = useRef(Math.PI);
  const walkPhaseRef = useRef(0);
  const lastTeleportRef = useRef(0);
  const nextBlinkRef = useRef(3.4);
  const blinkEndRef = useRef(0);
  const glbMotionRef = useRef({ speed: 0, talking: false });

  const isHighlighted = interactionTarget?.type === 'guide' && interactionTarget.id === 'anass';

  const nameTex = useMemo(() => createNameTagTexture('Anass', 'Guide', '#e6c278'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const torsoGeo = useMemo(() => createTailoredTorsoGeometry(true), []);
  useEffect(() => () => torsoGeo.dispose(), [torsoGeo]);

  const suit = ANASS_SUIT_PALETTES[settings.appearance?.anassSuit ?? 'signature'] ?? ANASS_SUIT_PALETTES.signature;

  // Sculpted tight dark curly hair clusters for Anass's signature curly top + tapered side fade (from anass.jpg!)
  const anassCurls = useMemo(() => {
    const curls: [number, number, number, number][] = [];
    let seed = 91;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    // Dense organic crown of tight curls on top & slightly back, cleanly faded along lower sides
    for (let i = 0; i < 40; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = v * 0.92; // Top cap only -> clean faded sides!
      const r = 0.138 + rand() * 0.018;
      const x = Math.sin(phi) * Math.cos(theta) * r * 0.94;
      const y = Math.cos(phi) * r * 1.06 + 0.022;
      const z = Math.sin(phi) * Math.sin(theta) * r * 0.98 - 0.01;
      if (z > 0.115 && y < 0.095) continue; // Keep forehead hairline clean
      const rad = 0.024 + rand() * 0.014;
      curls.push([x, y, z, rad]);
    }
    return curls;
  }, []);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshPhysicalMaterial({
        color: '#dfb69b',
        roughness: 0.58,
        clearcoat: 0.06,
        sheen: 0.2,
        sheenColor: new THREE.Color('#f2cfb4'),
      }),
      faceMat: new THREE.MeshPhysicalMaterial({
        map: faceTex,
        roughness: 0.56,
        clearcoat: 0.05,
        sheen: 0.18,
        sheenColor: new THREE.Color('#f2cfb4'),
      }),
      hair: new THREE.MeshStandardMaterial({ color: '#151211', roughness: 0.88 }),
      iris: new THREE.MeshStandardMaterial({ color: '#392316', roughness: 0.2 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#120b09', roughness: 0.1 }),
      white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15 }),
      blazer: new THREE.MeshPhysicalMaterial({
        color: suit.blazer,
        roughness: suit.isPolo ? 0.82 : 0.74,
        bumpMap: woolBump,
        bumpScale: 0.007,
        sheen: 0.48,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(suit.blazerSheen),
      }),
      shirt: new THREE.MeshPhysicalMaterial({
        color: suit.shirt,
        roughness: 0.78,
        sheen: 0.3,
        sheenColor: new THREE.Color('#ffffff'),
      }),
      trousers: new THREE.MeshPhysicalMaterial({
        color: suit.trousers,
        roughness: 0.76,
        bumpMap: woolBump,
        bumpScale: 0.006,
      }),
      shoe: new THREE.MeshStandardMaterial({ color: '#201c1a', roughness: 0.36, metalness: 0.08 }),
      gold: new THREE.MeshStandardMaterial({ color: suit.accent, roughness: 0.24, metalness: 0.88 }),
      silver: new THREE.MeshStandardMaterial({ color: '#a8aeb8', roughness: 0.32, metalness: 0.72 }),
      watchBand: new THREE.MeshStandardMaterial({ color: '#221d1a', roughness: 0.45 }),
    };
  }, [suit, woolBump, faceTex]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mariamStateRef.current;

    if (anassStateRef.current.teleportNonce !== lastTeleportRef.current) {
      lastTeleportRef.current = anassStateRef.current.teleportNonce;
      const room = detectRoom(m.x, m.z);
      const offsetX = Math.cos(m.facingYaw) * 1.05;
      const offsetZ = -Math.sin(m.facingYaw) * 1.05;
      posRef.current.x = THREE.MathUtils.clamp(m.x + offsetX, room.bounds.minX + 0.9, room.bounds.maxX - 0.9);
      posRef.current.z = THREE.MathUtils.clamp(m.z + offsetZ, room.bounds.minZ + 0.9, room.bounds.maxZ - 0.9);
      yawRef.current = m.facingYaw;
    }

    const mariamRoom = detectRoom(m.x, m.z);
    const anassRoom = detectRoom(posRef.current.x, posRef.current.z);
    const sameRoom = anassRoom.id === mariamRoom.id;

    let goalX = posRef.current.x;
    let goalZ = posRef.current.z;

    if (sameRoom) {
      // Right vector relative to Mariam's facing direction (Note: in Mariam's local space, +X is her LEFT, -X is her RIGHT!)
      // Wait: Mariam faces +Z locally. Local +X = right-hand screen side when facing camera, which is her LEFT hand;
      // Local right arm is at +0.205 in our avatar mesh (Wait: facing +Z, +X is LEFT in right-handed coords, -X is RIGHT? Let's match the exact arm!).
      // In our Mariam mesh, rightUpperArmRef is at X = +0.205 (so world offset along local +X = (cos(yaw), -sin(yaw)))!
      // And in Anass's mesh, leftUpperArmRef is at X = -0.235 (local -X)!
      // Placing Anass along Mariam's local +X puts Mariam's +X arm right next to Anass's -X arm! PERFECT alignment!
      const sideX = Math.cos(m.facingYaw);
      const sideZ = -Math.sin(m.facingYaw);
      const fwdX = Math.sin(m.facingYaw);
      const fwdZ = Math.cos(m.facingYaw);

      const sideDist = holdingHands ? 0.62 : 1.12;
      const backDist = holdingHands ? 0.04 : 0.44;

      goalX = m.x + sideX * sideDist - fwdX * backDist;
      goalZ = m.z + sideZ * sideDist - fwdZ * backDist;

      goalX = THREE.MathUtils.clamp(goalX, mariamRoom.bounds.minX + 0.75, mariamRoom.bounds.maxX - 0.75);
      goalZ = THREE.MathUtils.clamp(goalZ, mariamRoom.bounds.minZ + 0.75, mariamRoom.bounds.maxZ - 0.75);
    } else {
      const wp = getDoorwayGoal(anassRoom.id, mariamRoom.id);
      goalX = wp.x;
      goalZ = wp.z;

      const distToDoor = Math.hypot(wp.x - posRef.current.x, wp.z - posRef.current.z);
      if (distToDoor < 2.1 && !openDoors[wp.doorId]) {
        toggleDoor(wp.doorId);
      }
    }

    const dx = goalX - posRef.current.x;
    const dz = goalZ - posRef.current.z;
    const dist = Math.hypot(dx, dz);

    let moveSpeed = 0;
    const stopThresh = holdingHands ? 0.08 : 0.22;
    if (dist > stopThresh) {
      moveSpeed = Math.min(5.2, Math.max(holdingHands ? 0.9 : 1.25, dist * (holdingHands ? 4.2 : 2.4)));
      const step = Math.min(dist, moveSpeed * delta);
      posRef.current.x += (dx / dist) * step;
      posRef.current.z += (dz / dist) * step;
    }

    // Obstacle avoidance
    for (const obs of OBSTACLES) {
      const ox = posRef.current.x - obs.x;
      const oz = posRef.current.z - obs.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.001 && od < obs.r) {
        posRef.current.x = obs.x + (ox / od) * obs.r;
        posRef.current.z = obs.z + (oz / od) * obs.r;
      }
    }

    // Personal space (closer when holding hands!)
    const minPersonalSpace = holdingHands ? 0.56 : 0.82;
    const mx = posRef.current.x - m.x;
    const mz = posRef.current.z - m.z;
    const md = Math.hypot(mx, mz);
    if (md > 0.001 && md < minPersonalSpace) {
      posRef.current.x = m.x + (mx / md) * minPersonalSpace;
      posRef.current.z = m.z + (mz / md) * minPersonalSpace;
    }

    if (sameRoom) {
      const curRoom = detectRoom(posRef.current.x, posRef.current.z);
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, curRoom.bounds.minX + 0.65, curRoom.bounds.maxX - 0.65);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, curRoom.bounds.minZ + 0.65, curRoom.bounds.maxZ - 0.65);
    }

    const activelyHolding = holdingHands && sameRoom && Math.hypot(posRef.current.x - m.x, posRef.current.z - m.z) < 1.15;

    let targetYaw = yawRef.current;
    if (activelyHolding) {
      targetYaw = m.facingYaw;
    } else if (moveSpeed > 0.35) {
      targetYaw = Math.atan2(dx, dz);
    } else {
      const lookPos = getLookTargetPos(interactionTarget, memories);
      if (lookPos) {
        targetYaw = Math.atan2(lookPos.x - posRef.current.x, lookPos.z - posRef.current.z);
      } else {
        targetYaw = Math.atan2(m.x - posRef.current.x, m.z - posRef.current.z);
      }
    }
    yawRef.current = lerpAngle(yawRef.current, targetYaw, Math.min(1, delta * 8.0));

    anassStateRef.current.x = posRef.current.x;
    anassStateRef.current.z = posRef.current.z;
    anassStateRef.current.facingYaw = yawRef.current;

    if (rootRef.current) {
      rootRef.current.position.set(posRef.current.x, 0, posRef.current.z);
      rootRef.current.rotation.y = yawRef.current;
    }

    const t = state.clock.elapsedTime;
    const isPresenting = Boolean(guideMessage || (interactionTarget && (interactionTarget.type === 'memory' || interactionTarget.type === 'sculpture')));
    glbMotionRef.current.speed = moveSpeed;
    glbMotionRef.current.talking = isPresenting && moveSpeed < 0.35;

    const movingFactor = THREE.MathUtils.clamp(moveSpeed / 3.1, 0, 1.3);
    const isWalking = movingFactor > 0.06;
    const wAmp = Math.min(1, movingFactor);
    if (isWalking) {
      walkPhaseRef.current += delta * (6.2 + movingFactor * 2.4);
    }
    const phase = walkPhaseRef.current;

    const bounce = isWalking
      ? Math.abs(Math.sin(phase)) * 0.025 * wAmp
      : Math.sin(t * 1.85 + 1.2) * 0.007;
    if (bodyBounceRef.current) bodyBounceRef.current.position.y = bounce;
    if (torsoTwistRef.current) {
      torsoTwistRef.current.rotation.y = isWalking ? Math.sin(phase) * 0.08 * wAmp : 0;
    }

    // 2-Joint Legs with knee flexion
    const lHip = isWalking ? Math.sin(phase) * 0.44 * wAmp : 0;
    const rHip = isWalking ? -Math.sin(phase) * 0.44 * wAmp : 0;
    const lKnee = isWalking ? Math.max(0, -Math.cos(phase)) * 0.54 * wAmp : 0;
    const rKnee = isWalking ? Math.max(0, Math.cos(phase)) * 0.54 * wAmp : 0;

    if (leftThighRef.current) leftThighRef.current.rotation.x = lHip;
    if (leftShinRef.current) leftShinRef.current.rotation.x = lKnee;
    if (rightThighRef.current) rightThighRef.current.rotation.x = rHip;
    if (rightShinRef.current) rightShinRef.current.rotation.x = rKnee;

    // Anass Left Arm (reaches gently to hold Mariam's right hand when holdingHands is on!)
    const lShoulderX = activelyHolding
      ? -0.26 + Math.sin(phase) * 0.09 * wAmp
      : isWalking
      ? -Math.sin(phase) * 0.36 * wAmp
      : -0.04;
    const lShoulderZ = activelyHolding ? -0.22 : 0.06;
    const lElbowX = activelyHolding
      ? -0.22
      : isWalking
      ? -0.22 - Math.max(0, Math.sin(phase)) * 0.25 * wAmp
      : -0.15;

    if (leftUpperArmRef.current) {
      leftUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(leftUpperArmRef.current.rotation.x, lShoulderX, delta * 9);
      leftUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(leftUpperArmRef.current.rotation.z, lShoulderZ, delta * 9);
    }
    if (leftForearmRef.current) {
      leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, lElbowX, delta * 9);
    }

    // Anass Right Arm (gracious presenting/pointing gallery guide gesture when talking or inspecting an exhibit!)
    const rShoulderX = isWalking
      ? Math.sin(phase) * 0.36 * wAmp
      : isPresenting
      ? -0.62 + Math.sin(t * 2.2) * 0.09
      : -0.06;
    const rShoulderZ = !isWalking && isPresenting ? -0.16 : -0.06;
    const rElbowX = isWalking
      ? -0.22 - Math.max(0, -Math.sin(phase)) * 0.25 * wAmp
      : isPresenting
      ? -0.68 + Math.sin(t * 2.6) * 0.08
      : -0.15;

    if (rightUpperArmRef.current) {
      rightUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(rightUpperArmRef.current.rotation.x, rShoulderX, delta * 7.5);
      rightUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(rightUpperArmRef.current.rotation.z, rShoulderZ, delta * 7.5);
    }
    if (rightForearmRef.current) {
      rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, rElbowX, delta * 7.5);
    }

    // Subtle warm golden hand-in-hand shimmer
    if (handGlowRef.current) {
      handGlowRef.current.visible = activelyHolding;
      if (activelyHolding) {
        handGlowRef.current.position.y = 0.84 + Math.sin(t * 3.0) * 0.025;
      }
    }

    // Organic Eye Blinking
    if (t >= nextBlinkRef.current) {
      blinkEndRef.current = t + 0.14;
      nextBlinkRef.current = t + 3.1 + Math.random() * 2.5;
    }
    const blinkScale = t < blinkEndRef.current ? 0.12 : 1.0;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, blinkScale, delta * 28);
    if (rightEyeRef.current) rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, blinkScale, delta * 28);

    // Warm Head Tracking (looks gently at Mariam or at the artwork)
    if (headRef.current) {
      let desiredHeadYaw = Math.sin(t * 0.8) * 0.05 * (1 - wAmp);
      const lookPos = getLookTargetPos(interactionTarget, memories);
      if (lookPos && !isWalking) {
        const ang = Math.atan2(lookPos.x - posRef.current.x, lookPos.z - posRef.current.z);
        let rel = ((ang - yawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (rel < -Math.PI) rel += Math.PI * 2;
        desiredHeadYaw = THREE.MathUtils.clamp(rel, -0.6, 0.6);
      } else if (activelyHolding && !isWalking) {
        desiredHeadYaw = 0.28; // Warm glance over at Mariam
      }
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, desiredHeadYaw, delta * 5.5);
    }
  });

  const proceduralAnass = (
    <group ref={bodyBounceRef}>
      {/* 2-Joint Legs (Tailored Trousers + Polished Leather Shoes) */}
      <group ref={leftThighRef} position={[-0.1, 0.82, 0]}>
        <mesh position={[0, -0.19, 0]} material={mats.trousers} castShadow>
          <capsuleGeometry args={[0.068, 0.28, 8, 12]} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.39, 0]}>
          <mesh position={[0, -0.18, 0]} material={mats.trousers} castShadow>
            <capsuleGeometry args={[0.056, 0.28, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.38, 0.04]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.098, 0.072, 0.22]} />
          </mesh>
        </group>
      </group>

      <group ref={rightThighRef} position={[0.1, 0.82, 0]}>
        <mesh position={[0, -0.19, 0]} material={mats.trousers} castShadow>
          <capsuleGeometry args={[0.068, 0.28, 8, 12]} />
        </mesh>
        <group ref={rightShinRef} position={[0, -0.39, 0]}>
          <mesh position={[0, -0.18, 0]} material={mats.trousers} castShadow>
            <capsuleGeometry args={[0.056, 0.28, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.38, 0.04]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.098, 0.072, 0.22]} />
          </mesh>
        </group>
      </group>

      {/* Waist & Leather Belt */}
      <mesh position={[0, 0.86, 0]} material={mats.trousers} castShadow>
        <boxGeometry args={[0.32, 0.14, 0.19]} />
      </mesh>
      <mesh position={[0, 0.91, 0]} scale={[1.05, 1, 0.68]} material={mats.shoe}>
        <cylinderGeometry args={[0.165, 0.165, 0.032, 20]} />
      </mesh>
      <mesh position={[0, 0.91, 0.115]} material={mats.gold}>
        <boxGeometry args={[0.04, 0.034, 0.015]} />
      </mesh>

      {/* Upper Body Group */}
      <group ref={torsoTwistRef}>
        {/* Sculpted Torso (Signature Collared Black Polo OR Tailored Museum Guide Blazer) */}
        <mesh position={[0, 0.9, 0]} geometry={torsoGeo} material={mats.blazer} castShadow receiveShadow />

        {suit.isPolo ? (
          /* Anass's Signature Black 3-Button Collared Polo (from anass.jpg!) */
          <group>
            {/* Structured Folded Polo Collar */}
            <mesh position={[0, 1.425, 0.005]} rotation={[0.12, 0, 0]} material={mats.blazer}>
              <torusGeometry args={[0.086, 0.022, 10, 24]} />
            </mesh>
            {/* Front Button Placket with 3 Silver-Rimmed Buttons */}
            <mesh position={[0, 1.32, 0.126]} material={mats.blazer}>
              <boxGeometry args={[0.044, 0.17, 0.014]} />
            </mesh>
            {[1.375, 1.325, 1.275].map((by, bi) => (
              <group key={bi} position={[0, by, 0.136]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.silver}>
                  <cylinderGeometry args={[0.01, 0.01, 0.006, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.002]} rotation={[Math.PI / 2, 0, 0]} material={mats.blazer}>
                  <cylinderGeometry args={[0.0065, 0.0065, 0.006, 12]} />
                </mesh>
              </group>
            ))}
            {/* Subtle 3-Bar Geometric Silver-Grey Chest Emblem */}
            <group position={[0.095, 1.28, 0.132]}>
              <mesh position={[-0.016, -0.006, 0]} rotation={[0, 0, 0.35]} material={mats.silver}>
                <boxGeometry args={[0.007, 0.014, 0.004]} />
              </mesh>
              <mesh position={[0, -0.002, 0]} rotation={[0, 0, 0.35]} material={mats.silver}>
                <boxGeometry args={[0.007, 0.022, 0.004]} />
              </mesh>
              <mesh position={[0.016, 0.003, 0]} rotation={[0, 0, 0.35]} material={mats.silver}>
                <boxGeometry args={[0.007, 0.03, 0.004]} />
              </mesh>
            </group>
          </group>
        ) : (
          /* Tailored Museum Guide Blazer Details */
          <group>
            <mesh position={[0, 1.24, 0.11]} material={mats.shirt}>
              <boxGeometry args={[0.125, 0.34, 0.05]} />
            </mesh>
            <mesh position={[-0.075, 1.27, 0.125]} rotation={[0, 0.1, -0.22]} material={mats.blazer}>
              <boxGeometry args={[0.048, 0.28, 0.024]} />
            </mesh>
            <mesh position={[0.075, 1.27, 0.125]} rotation={[0, -0.1, 0.22]} material={mats.blazer}>
              <boxGeometry args={[0.048, 0.28, 0.024]} />
            </mesh>
            <mesh position={[0.11, 1.28, 0.132]} rotation={[0, 0, -0.15]} material={mats.shirt}>
              <boxGeometry args={[0.045, 0.022, 0.01]} />
            </mesh>
            <mesh position={[0.11, 1.22, 0.135]} material={mats.gold}>
              <boxGeometry args={[0.052, 0.026, 0.012]} />
            </mesh>
          </group>
        )}

        {/* Rounded Shoulder Caps */}
        <mesh position={[-0.225, 1.37, 0]} material={mats.blazer} castShadow>
          <sphereGeometry args={[0.068, 14, 14]} />
        </mesh>
        <mesh position={[0.225, 1.37, 0]} material={mats.blazer} castShadow>
          <sphereGeometry args={[0.068, 14, 14]} />
        </mesh>

        {/* 2-Joint Left Arm (with wristwatch; reaches to hold Mariam's hand!) */}
        <group ref={leftUpperArmRef} position={[-0.235, 1.36, 0]}>
          <mesh position={[0, -0.13, 0]} material={mats.blazer} castShadow>
            <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} material={mats.blazer} castShadow>
              <capsuleGeometry args={[0.046, 0.17, 8, 12]} />
            </mesh>
            {/* Shirt cuff & classic wristwatch */}
            <mesh position={[0, -0.22, 0]} material={mats.shirt}>
              <cylinderGeometry args={[0.044, 0.042, 0.03, 12]} />
            </mesh>
            <mesh position={[0, -0.238, 0]} material={mats.watchBand}>
              <cylinderGeometry args={[0.044, 0.044, 0.018, 12]} />
            </mesh>
            <mesh position={[0, -0.238, 0.042]} material={mats.gold}>
              <cylinderGeometry args={[0.014, 0.014, 0.008, 12]} />
            </mesh>
            <mesh position={[0, -0.275, 0.01]} material={mats.skin}>
              <sphereGeometry args={[0.044, 12, 12]} />
            </mesh>
          </group>
        </group>

        {/* 2-Joint Right Arm (Guide Presenting / Pointing Gesture!) */}
        <group ref={rightUpperArmRef} position={[0.235, 1.36, 0]}>
          <mesh position={[0, -0.13, 0]} material={mats.blazer} castShadow>
            <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} material={mats.blazer} castShadow>
              <capsuleGeometry args={[0.046, 0.17, 8, 12]} />
            </mesh>
            <mesh position={[0, -0.22, 0]} material={mats.shirt}>
              <cylinderGeometry args={[0.044, 0.042, 0.03, 12]} />
            </mesh>
            <mesh position={[0, -0.275, 0.01]} material={mats.skin}>
              <sphereGeometry args={[0.044, 12, 12]} />
            </mesh>
          </group>
        </group>

        {/* Neck */}
        <mesh position={[0, 1.48, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.06, 0.072, 0.13, 14]} />
        </mesh>

        {/* ================= HEAD & ANASS'S SHORT CURLY FADE + BEARD ================= */}
        <group ref={headRef} position={[0, 1.63, 0]}>
          {/* Portrait-Textured Head (includes groomed beard, mustache, thick brows & faded sides) */}
          <mesh scale={[0.94, 1.04, 0.96]} material={mats.faceMat} castShadow>
            <sphereGeometry args={[0.148, 32, 28]} />
          </mesh>

          {/* Ears */}
          <mesh position={[-0.142, -0.005, -0.005]} material={mats.skin}>
            <sphereGeometry args={[0.025, 10, 10]} />
          </mesh>
          <mesh position={[0.142, -0.005, -0.005]} material={mats.skin}>
            <sphereGeometry args={[0.025, 10, 10]} />
          </mesh>

          {/* Subtle Sculpted Nose */}
          <mesh position={[0, -0.01, 0.145]} rotation={[0.18, 0, 0]} material={mats.skin}>
            <coneGeometry args={[0.015, 0.036, 10]} />
          </mesh>

          {/* Subtle Base Dark Crown Cap + Sculpted Short Tight Curly Hair Top (Tapered Fade Sides!) */}
          <mesh position={[0, 0.048, -0.012]} scale={[0.95, 0.96, 0.98]} material={mats.hair} castShadow>
            <sphereGeometry args={[0.146, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
          </mesh>
          {anassCurls.map(([cx, cy, cz, cr], ci) => (
            <mesh key={ci} position={[cx, cy, cz]} material={mats.hair} castShadow>
              <dodecahedronGeometry args={[cr, 0]} />
            </mesh>
          ))}

          {/* Expressive Blinking Espresso-Brown Eyes */}
          {([-0.047, 0.047] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.013, 0.133]}>
              <group ref={i === 0 ? leftEyeRef : rightEyeRef}>
                <mesh scale={[1.15, 0.88, 0.65]} material={mats.white}>
                  <sphereGeometry args={[0.0185, 14, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.0085]} material={mats.iris}>
                  <sphereGeometry args={[0.013, 14, 12]} />
                </mesh>
                <mesh position={[0, 0, 0.016]} material={mats.pupil}>
                  <sphereGeometry args={[0.0068, 10, 10]} />
                </mesh>
                <mesh position={[0.004, 0.004, 0.02]} material={mats.white}>
                  <sphereGeometry args={[0.0034, 8, 8]} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );

  return (
    <group
      ref={rootRef}
      position={[1.15, 0, 3.35]}
      onClick={(e) => {
        if (document.pointerLockElement) return;
        if (e.distance > 6.5) return;
        e.stopPropagation();
        askAnass(activeRoom.id, true);
      }}
    >
      <BillboardTag texture={nameTex} y={2.05} width={0.86} />

      {/* Grounded Soft Contact Shadow */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.96, 0.96]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* Subtle warm golden highlight ring when Mariam aims at Anass */}
      {isHighlighted && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.49, 28]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffca66"
            emissiveIntensity={2.0}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Tiny warm glow orb between their hands when holding hands */}
      <mesh ref={handGlowRef} visible={false} position={[-0.31, 0.84, 0.16]}>
        <sphereGeometry args={[0.035, 12, 12]} />
        <meshStandardMaterial
          color="#ffe9bc"
          emissive="#ffca72"
          emissiveIntensity={2.0}
          transparent
          opacity={0.6}
          toneMapped={false}
        />
      </mesh>

      {anassGlbUrl ? (
        <GlbErrorBoundary fallback={proceduralAnass}>
          <Suspense fallback={proceduralAnass}>
            <GLBCharacterModel url={anassGlbUrl} targetHeight={1.77} motionRef={glbMotionRef} />
          </Suspense>
        </GlbErrorBoundary>
      ) : (
        proceduralAnass
      )}
    </group>
  );
};

export const Characters: React.FC = () => {
  const shared = useMemo(() => {
    return {
      shadowTex: createContactShadowTexture(),
      silkBump: createFabricBumpTexture('silk'),
      woolBump: createFabricBumpTexture('wool'),
      floralTex: createMariamFloralTexture(),
      mariamFaceTex: createCharacterFaceTexture('mariam'),
      anassFaceTex: createCharacterFaceTexture('anass'),
    };
  }, []);

  useEffect(() => {
    return () => {
      shared.shadowTex.dispose();
      shared.silkBump.dispose();
      shared.woolBump.dispose();
      shared.floralTex.dispose();
      shared.mariamFaceTex.dispose();
      shared.anassFaceTex.dispose();
    };
  }, [shared]);

  return (
    <group>
      <MariamAvatar
        shadowTex={shared.shadowTex}
        silkBump={shared.silkBump}
        floralTex={shared.floralTex}
        faceTex={shared.mariamFaceTex}
      />
      <AnassGuideAvatar
        shadowTex={shared.shadowTex}
        woolBump={shared.woolBump}
        faceTex={shared.anassFaceTex}
      />
    </group>
  );
};
