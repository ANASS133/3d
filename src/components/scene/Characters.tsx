import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { easing } from 'maath';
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
import {
  createHijabShawlGeometry,
  createMariamTunicGeometry,
  createPleatedSkirtGeometry,
  createSculptedHeadGeometry,
  createSculptedHijabHoodGeometry,
  createSculptedShoeGeometry,
  createTailoredTorsoGeometry,
} from '../../utils/sculptedGeometries';
import { VRMCharacterModel, VRMMotionInput } from './VRMCharacterModel';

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

/**
 * Stylized Pixar articulated hand with sculpted palm, thumb, and fingers.
 * Supports relaxed stance, open presenting palm, and Anass's signature peace sign!
 */
const PixarHand: React.FC<{
  skinMat: THREE.Material;
  side: 'left' | 'right';
  pose: 'relaxed' | 'open' | 'peace';
  scale?: number;
}> = ({ skinMat, side, pose, scale = 1 }) => {
  const dir = side === 'left' ? -1 : 1;

  return (
    <group scale={scale}>
      {/* Soft rounded palm */}
      <mesh scale={[1.05, 1.15, 0.58]} material={skinMat} castShadow>
        <sphereGeometry args={[0.038, 14, 12]} />
      </mesh>

      {/* Thumb */}
      <mesh
        position={[-dir * 0.036, -0.008, 0.014]}
        rotation={[0.3, 0, -dir * (pose === 'open' ? 0.85 : 0.45)]}
        material={skinMat}
      >
        <capsuleGeometry args={[0.01, 0.028, 6, 8]} />
      </mesh>

      {pose === 'peace' ? (
        /* Signature friendly Peace Sign (V-fingers extended up/forward, other fingers tucked) */
        <group>
          {/* Index finger */}
          <mesh position={[-dir * 0.016, -0.056, 0.012]} rotation={[0.18, 0, -dir * 0.22]} material={skinMat}>
            <capsuleGeometry args={[0.0095, 0.044, 6, 8]} />
          </mesh>
          {/* Middle finger */}
          <mesh position={[dir * 0.014, -0.058, 0.012]} rotation={[0.18, 0, dir * 0.2]} material={skinMat}>
            <capsuleGeometry args={[0.0095, 0.048, 6, 8]} />
          </mesh>
          {/* Tucked ring & pinky */}
          <mesh position={[dir * 0.022, -0.025, 0.016]} rotation={[1.35, 0, 0]} material={skinMat}>
            <capsuleGeometry args={[0.009, 0.02, 6, 8]} />
          </mesh>
          <mesh position={[dir * 0.032, -0.02, 0.014]} rotation={[1.35, 0, 0]} material={skinMat}>
            <capsuleGeometry args={[0.008, 0.018, 6, 8]} />
          </mesh>
        </group>
      ) : (
        /* Four graceful rounded Pixar fingers */
        <group>
          {[-0.024, -0.008, 0.008, 0.023].map((fx, fi) => {
            const len = fi === 1 || fi === 2 ? 0.038 : fi === 0 ? 0.033 : 0.028;
            const spread = pose === 'open' ? (fx / 0.024) * 0.16 : 0;
            const curl = pose === 'open' ? 0.08 : 0.32;
            return (
              <mesh
                key={fi}
                position={[fx, -0.044, pose === 'open' ? 0.004 : 0.01]}
                rotation={[curl, 0, spread]}
                material={skinMat}
              >
                <capsuleGeometry args={[0.0085, len, 6, 8]} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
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
 * Mariam — Pixar animated-feature style matching couple-pixar.jpg:
 * Big luminous amber-hazel eyes with curved lashes, warm peach blush,
 * plush layered mocha-taupe hijab with 3 stacked neck wraps, fitted black tunic
 * with floral embroidery across chest & cuffs, 3 stacked gold bangles on both wrists,
 * dark modest trousers & sleek flats.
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
    mariamModel,
    interactionTarget,
    memories,
  } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const torsoTwistRef = useRef<THREE.Group>(null);

  const leftThighRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  const leftUpperArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightUpperArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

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
  const vrmMotionRef = useRef<VRMMotionInput>({
    speed: 0,
    talking: false,
    holdingHands: false,
    isMariam: true,
    headYaw: 0,
    headPitch: 0,
  });

  const nameTex = useMemo(() => createNameTagTexture('Mariam', '', '#e79aa6'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const geos = useMemo(() => {
    return {
      head: createSculptedHeadGeometry('mariam'),
      hijabHood: createSculptedHijabHoodGeometry(),
      tunic: createMariamTunicGeometry(),
      skirt: createPleatedSkirtGeometry(),
      shawl: createHijabShawlGeometry(),
      torso: createTailoredTorsoGeometry(false),
      shoe: createSculptedShoeGeometry('flat'),
    };
  }, []);

  useEffect(() => {
    return () => {
      geos.head.dispose();
      geos.hijabHood.dispose();
      geos.tunic.dispose();
      geos.skirt.dispose();
      geos.shawl.dispose();
      geos.torso.dispose();
      geos.shoe.dispose();
    };
  }, [geos]);

  const palette = HIJAB_PALETTES[settings.appearance?.mariamHijab ?? 'signature'] ?? HIJAB_PALETTES.signature;

  const hijabBeads = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 17;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const ang = -Math.PI * 0.44 + t * Math.PI * 0.88;
      pts.push([Math.sin(ang) * 0.175, Math.cos(ang) * 0.176 - 0.008, 0.068 + Math.cos(ang) * 0.016]);
    }
    return pts;
  }, []);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshPhysicalMaterial({
        color: '#efbda0',
        roughness: 0.5,
        clearcoat: 0.09,
        sheen: 0.32,
        sheenColor: new THREE.Color('#ffdfc9'),
      }),
      faceMat: new THREE.MeshPhysicalMaterial({
        map: faceTex,
        roughness: 0.48,
        clearcoat: 0.09,
        sheen: 0.28,
        sheenColor: new THREE.Color('#ffdfc9'),
      }),
      irisOuter: new THREE.MeshStandardMaterial({ color: '#5c442d', roughness: 0.14 }), // Warm Pixar hazel-amber
      irisInner: new THREE.MeshStandardMaterial({ color: '#9c7844', roughness: 0.14 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#140c08', roughness: 0.08 }),
      white: new THREE.MeshStandardMaterial({ color: '#fffcf8', roughness: 0.12 }),
      lash: new THREE.MeshStandardMaterial({ color: '#1f1410', roughness: 0.55 }),
      brow: new THREE.MeshStandardMaterial({ color: '#3b2820', roughness: 0.72 }),
      hijab: new THREE.MeshPhysicalMaterial({
        color: palette.hijab,
        roughness: 0.68,
        metalness: 0.02,
        bumpMap: silkBump,
        bumpScale: 0.006,
        sheen: 0.78,
        sheenRoughness: 0.48,
        sheenColor: new THREE.Color(palette.hijabSheen),
      }),
      hijabInner: new THREE.MeshPhysicalMaterial({
        color: palette.inner,
        roughness: 0.76,
        sheen: 0.42,
        sheenColor: new THREE.Color(palette.hijabSheen),
      }),
      coat: new THREE.MeshPhysicalMaterial({
        color: palette.coat,
        roughness: 0.76,
        bumpMap: silkBump,
        bumpScale: 0.005,
        sheen: 0.5,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(palette.floralPanel ? '#42424a' : palette.hijabSheen),
      }),
      floralMat: new THREE.MeshPhysicalMaterial({
        map: floralTex,
        roughness: 0.72,
        bumpMap: silkBump,
        bumpScale: 0.005,
        sheen: 0.48,
        sheenRoughness: 0.52,
        sheenColor: new THREE.Color('#bfb3a8'),
      }),
      dress: new THREE.MeshPhysicalMaterial({
        color: palette.dress,
        roughness: 0.78,
        bumpMap: silkBump,
        bumpScale: 0.006,
        sheen: 0.45,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color(palette.floralPanel ? '#3e3e45' : '#fffaf2'),
      }),
      gold: new THREE.MeshStandardMaterial({
        color: '#f0c96e',
        emissive: '#a87e28',
        emissiveIntensity: 0.16,
        roughness: 0.18,
        metalness: 0.94,
      }),
      shoe: new THREE.MeshStandardMaterial({ color: '#1f1d20', roughness: 0.36 }),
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

    const bounce = isWalking
      ? Math.abs(Math.sin(phase)) * 0.025 * wAmp
      : Math.sin(t * 2.0) * 0.007;
    if (bodyBounceRef.current) bodyBounceRef.current.position.y = bounce;
    if (torsoTwistRef.current) {
      torsoTwistRef.current.rotation.y = isWalking ? Math.sin(phase) * 0.075 * wAmp : 0;
    }

    const lHip = isWalking ? Math.sin(phase) * 0.42 * wAmp : 0;
    const rHip = isWalking ? -Math.sin(phase) * 0.42 * wAmp : 0;
    const lKnee = isWalking ? Math.max(0, -Math.cos(phase)) * 0.52 * wAmp : 0;
    const rKnee = isWalking ? Math.max(0, Math.cos(phase)) * 0.52 * wAmp : 0;

    if (leftThighRef.current) leftThighRef.current.rotation.x = lHip;
    if (leftShinRef.current) leftShinRef.current.rotation.x = lKnee;
    if (rightThighRef.current) rightThighRef.current.rotation.x = rHip;
    if (rightShinRef.current) rightShinRef.current.rotation.x = rKnee;

    // Gentle graceful Pixar idle hand pose (slightly bent elbows like couple-pixar.jpg!)
    const lShoulderX = isWalking ? -Math.sin(phase) * 0.34 * wAmp : -0.14;
    const lElbowX = isWalking ? -0.22 - Math.max(0, Math.sin(phase)) * 0.25 * wAmp : -0.32;
    if (leftUpperArmRef.current) {
      easing.damp(leftUpperArmRef.current.rotation, 'x', lShoulderX, 0.12, delta);
      easing.damp(leftUpperArmRef.current.rotation, 'z', 0.08, 0.12, delta);
    }
    if (leftForearmRef.current) {
      easing.damp(leftForearmRef.current.rotation, 'x', lElbowX, 0.12, delta);
    }

    const distAnass = Math.hypot(anassStateRef.current.x - m.x, anassStateRef.current.z - m.z);
    const activelyHolding = holdingHands && distAnass < 1.25;

    const rShoulderX = activelyHolding
      ? -0.28 + Math.sin(phase) * 0.09 * wAmp
      : isWalking
      ? Math.sin(phase) * 0.34 * wAmp
      : -0.14;
    const rShoulderZ = activelyHolding ? 0.22 : -0.08;
    const rElbowX = activelyHolding
      ? -0.24
      : isWalking
      ? -0.22 - Math.max(0, -Math.sin(phase)) * 0.25 * wAmp
      : -0.32;

    if (rightUpperArmRef.current) {
      easing.damp(rightUpperArmRef.current.rotation, 'x', rShoulderX, 0.12, delta);
      easing.damp(rightUpperArmRef.current.rotation, 'z', rShoulderZ, 0.12, delta);
    }
    if (rightForearmRef.current) {
      easing.damp(rightForearmRef.current.rotation, 'x', rElbowX, 0.12, delta);
    }

    if (scarfUpperRef.current) {
      scarfUpperRef.current.rotation.x = 0.12 + Math.sin(t * 2.1 + phase * 0.45) * (0.035 + wAmp * 0.065);
    }
    if (scarfLowerRef.current) {
      scarfLowerRef.current.rotation.x = 0.1 + Math.sin(t * 2.1 + phase * 0.45 - 0.8) * (0.045 + wAmp * 0.08);
    }

    // Organic Eye Blinking
    if (t >= nextBlinkRef.current) {
      blinkEndRef.current = t + 0.14;
      nextBlinkRef.current = t + 2.9 + Math.random() * 2.4;
    }
    const blinkScale = t < blinkEndRef.current ? 0.1 : 1.0;
    if (leftEyeRef.current) easing.damp(leftEyeRef.current.scale, 'y', blinkScale, 0.04, delta);
    if (rightEyeRef.current) easing.damp(rightEyeRef.current.scale, 'y', blinkScale, 0.04, delta);

    // Expressive Pixar head tilt & tracking toward exhibits / Anass
    let desiredHeadYaw = Math.sin(t * 0.7) * 0.06 * (1 - wAmp);
    let desiredHeadPitch = 0;
    let desiredHeadRoll = !isWalking ? 0.045 : 0; // Cute gentle Pixar head tilt
    const lookPos = getLookTargetPos(interactionTarget, memories);
    if (lookPos) {
      const worldAngle = Math.atan2(lookPos.x - m.x, lookPos.z - m.z);
      let rel = ((worldAngle - smoothYawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (rel < -Math.PI) rel += Math.PI * 2;
      desiredHeadYaw = THREE.MathUtils.clamp(rel, -0.65, 0.65);
      desiredHeadPitch = THREE.MathUtils.clamp((1.5 - lookPos.y) * 0.18, -0.22, 0.2);
    } else if (!isWalking && distAnass < 2.2) {
      // Warm Pixar glance toward Anass when standing together!
      const angAnass = Math.atan2(anassStateRef.current.x - m.x, anassStateRef.current.z - m.z);
      let rel = ((angAnass - smoothYawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (rel < -Math.PI) rel += Math.PI * 2;
      desiredHeadYaw = THREE.MathUtils.clamp(rel * 0.55, -0.45, 0.45);
    }

    if (headRef.current) {
      easing.damp(headRef.current.rotation, 'y', desiredHeadYaw, 0.18, delta);
      easing.damp(headRef.current.rotation, 'x', desiredHeadPitch, 0.18, delta);
      easing.damp(headRef.current.rotation, 'z', desiredHeadRoll, 0.22, delta);
    }

    vrmMotionRef.current.speed = m.speed;
    vrmMotionRef.current.holdingHands = activelyHolding;
    vrmMotionRef.current.headYaw = desiredHeadYaw;
    vrmMotionRef.current.headPitch = desiredHeadPitch;
  });

  const proceduralMariam = (
    <group ref={bodyBounceRef}>
      {/* 2-Joint Legs (Tailored Black Trousers under Tunic OR Dress + Contoured Flats) */}
      <group ref={leftThighRef} position={[-0.085, 0.72, 0]}>
        <mesh position={[0, -0.17, 0]} material={mats.dress} castShadow>
          <capsuleGeometry args={[0.056, 0.26, 8, 12]} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.34, 0]}>
          <mesh position={[0, -0.16, 0]} material={mats.dress} castShadow>
            <capsuleGeometry args={[0.048, 0.24, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.35, 0.015]} geometry={geos.shoe} material={mats.shoe} castShadow />
        </group>
      </group>

      <group ref={rightThighRef} position={[0.085, 0.72, 0]}>
        <mesh position={[0, -0.17, 0]} material={mats.dress} castShadow>
          <capsuleGeometry args={[0.056, 0.26, 8, 12]} />
        </mesh>
        <group ref={rightShinRef} position={[0, -0.34, 0]}>
          <mesh position={[0, -0.16, 0]} material={mats.dress} castShadow>
            <capsuleGeometry args={[0.048, 0.24, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.35, 0.015]} geometry={geos.shoe} material={mats.shoe} castShadow />
        </group>
      </group>

      {/* Modest Lower Garment: Fitted Tunic Skirt (Signature Pixar Look) OR Full Maxi Dress */}
      {!palette.floralPanel && (
        <mesh position={[0, 0.09, 0]} geometry={geos.skirt} material={mats.dress} castShadow receiveShadow />
      )}

      {/* Upper Body Group */}
      <group ref={torsoTwistRef}>
        {palette.floralPanel ? (
          /* Signature Fitted Black Botanical-Floral Tunic matching couple-pixar.jpg! */
          <mesh position={[0, 0.54, 0]} geometry={geos.tunic} material={mats.floralMat} castShadow receiveShadow />
        ) : (
          <group>
            <mesh position={[0, 0.62, -0.025]} material={mats.coat} castShadow>
              <cylinderGeometry args={[0.158, 0.248, 0.64, 22, 1, false, Math.PI * 0.2, Math.PI * 1.6]} />
            </mesh>
            <mesh position={[0, 0.94, 0]} geometry={geos.torso} material={mats.coat} castShadow />
            <mesh position={[0, 1.12, 0.095]} material={mats.dress}>
              <boxGeometry args={[0.105, 0.33, 0.07]} />
            </mesh>
            <mesh position={[0, 0.96, 0]} scale={[1.05, 1, 0.72]} material={mats.gold}>
              <torusGeometry args={[0.145, 0.013, 10, 28]} />
            </mesh>
          </group>
        )}

        {/* Rounded Shoulder Caps */}
        <mesh position={[-0.195, 1.29, 0]} material={mats.coat} castShadow>
          <sphereGeometry args={[0.056, 14, 14]} />
        </mesh>
        <mesh position={[0.195, 1.29, 0]} material={mats.coat} castShadow>
          <sphereGeometry args={[0.056, 14, 14]} />
        </mesh>

        {/* 2-Joint Left Arm with Floral Embroidered Cuff + 3 Stacked Gold Bangles */}
        <group ref={leftUpperArmRef} position={[-0.202, 1.28, 0]}>
          <mesh position={[0, -0.115, 0]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.044, 0.15, 8, 12]} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.22, 0]}>
            <mesh position={[0, -0.1, 0]} material={palette.floralPanel ? mats.floralMat : mats.coat} castShadow>
              <capsuleGeometry args={[0.04, 0.14, 8, 12]} />
            </mesh>
            {/* 3 gleaming gold bangles on left wrist (matching couple-pixar.jpg!) */}
            {[-0.172, -0.186, -0.2].map((by, bi) => (
              <mesh key={bi} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
                <torusGeometry args={[0.041, 0.0055, 8, 18]} />
              </mesh>
            ))}
            <group position={[0, -0.23, 0.006]}>
              <PixarHand skinMat={mats.skin} side="left" pose="relaxed" scale={0.92} />
            </group>
          </group>
        </group>

        {/* 2-Joint Right Arm with Floral Cuff + 3 Stacked Gold Bangles (Holds Anass's hand!) */}
        <group ref={rightUpperArmRef} position={[0.202, 1.28, 0]}>
          <mesh position={[0, -0.115, 0]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.044, 0.15, 8, 12]} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.22, 0]}>
            <mesh position={[0, -0.1, 0]} material={palette.floralPanel ? mats.floralMat : mats.coat} castShadow>
              <capsuleGeometry args={[0.04, 0.14, 8, 12]} />
            </mesh>
            {/* 3 gleaming gold bangles on right wrist too! */}
            {[-0.172, -0.186, -0.2].map((by, bi) => (
              <mesh key={bi} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
                <torusGeometry args={[0.041, 0.0055, 8, 18]} />
              </mesh>
            ))}
            <group position={[0, -0.23, 0.006]}>
              <PixarHand skinMat={mats.skin} side="right" pose="relaxed" scale={0.92} />
            </group>
          </group>
        </group>

        {/* ================= COZY STACKED PIXAR HIJAB NECK FOLDS & BACK DRAPE ================= */}
        {/* Three plush soft draped scarf rings stacked organically around Mariam's neck (from mariam-pixar.jpg!) */}
        <mesh position={[0, 1.375, 0.01]} rotation={[Math.PI / 2 + 0.06, 0.04, 0]} material={mats.hijab} castShadow>
          <torusGeometry args={[0.105, 0.036, 16, 32]} />
        </mesh>
        <mesh position={[0, 1.33, 0.016]} rotation={[Math.PI / 2 - 0.05, -0.05, 0]} material={mats.hijab} castShadow>
          <torusGeometry args={[0.122, 0.038, 16, 32]} />
        </mesh>
        <mesh position={[0, 1.285, 0.012]} rotation={[Math.PI / 2 + 0.08, 0.03, 0]} material={mats.hijab} castShadow>
          <torusGeometry args={[0.135, 0.036, 16, 32]} />
        </mesh>

        {/* Wide Smooth Taupe Hijab Back Drape flowing gracefully down Mariam's back */}
        <group ref={scarfUpperRef} position={[0, 1.34, -0.14]} rotation={[0.12, 0, 0]}>
          <mesh position={[0, -0.15, -0.02]} scale={[1.45, 1.0, 0.42]} material={mats.hijab} castShadow>
            <capsuleGeometry args={[0.105, 0.24, 10, 18]} />
          </mesh>
          <group ref={scarfLowerRef} position={[0, -0.28, -0.03]}>
            <mesh position={[0, -0.12, -0.015]} scale={[1.3, 1.0, 0.36]} material={mats.hijab} castShadow>
              <capsuleGeometry args={[0.095, 0.18, 10, 16]} />
            </mesh>
          </group>
        </group>

        {/* ================= PIXAR HEAD & PLUSH LAYERED MOCHA-TAUPE HIJAB ================= */}
        <group ref={headRef} position={[0, 1.52, 0.01]}>
          {/* Continuous Plush Sculpted Silk Hijab Hood */}
          <mesh position={[0, 0.018, -0.032]} geometry={geos.hijabHood} material={mats.hijab} castShadow />

          {/* Soft Face-Framing Draped Hijab Edge Fold */}
          <mesh position={[0, -0.004, 0.032]} rotation={[0.06, 0, 0]} scale={[1.01, 1.05, 0.86]} material={mats.hijab}>
            <torusGeometry args={[0.168, 0.034, 16, 36]} />
          </mesh>

          {/* Subtle Dark Espresso Inner Undercap Band peeking cleanly at hairline */}
          <mesh position={[0, 0.034, 0.022]} rotation={[0.1, 0, 0]} material={mats.hijabInner}>
            <sphereGeometry args={[0.172, 26, 22]} />
          </mesh>

          {/* Optional Sparkling Gold Beads for alternate styles */}
          {palette.beadedTrim && (
            <group>
              {hijabBeads.map(([bx, by, bz], bi) => (
                <mesh key={bi} position={[bx, by, bz]} material={mats.gold}>
                  <sphereGeometry args={[0.0065, 8, 8]} />
                </mesh>
              ))}
            </group>
          )}

          {/* Larger Expressive Pixar Sculpted Face */}
          <mesh position={[0, -0.004, 0.038]} geometry={geos.head} material={mats.faceMat} castShadow />

          {/* Big Luminous Soulful Pixar Eyes with Curved Eyelashes & Double Catchlights! */}
          {([-0.054, 0.054] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.014, 0.171]}>
              <group ref={i === 0 ? leftEyeRef : rightEyeRef}>
                {/* Crisp white sclera */}
                <mesh scale={[1.2, 0.96, 0.62]} material={mats.white}>
                  <sphereGeometry args={[0.0285, 18, 16]} />
                </mesh>
                {/* Warm Pixar amber-hazel iris */}
                <mesh position={[0, 0, 0.012]} material={mats.irisOuter}>
                  <sphereGeometry args={[0.0205, 18, 16]} />
                </mesh>
                <mesh position={[0, -0.002, 0.0185]} material={mats.irisInner}>
                  <sphereGeometry args={[0.0148, 16, 14]} />
                </mesh>
                {/* Deep glossy pupil */}
                <mesh position={[0, 0, 0.024]} material={mats.pupil}>
                  <sphereGeometry args={[0.01, 14, 12]} />
                </mesh>
                {/* Big Pixar primary + secondary bright catchlights! */}
                <mesh position={[0.007, 0.007, 0.031]} material={mats.white}>
                  <sphereGeometry args={[0.0056, 10, 10]} />
                </mesh>
                <mesh position={[-0.006, -0.005, 0.0305]} material={mats.white}>
                  <sphereGeometry args={[0.0028, 8, 8]} />
                </mesh>
                {/* Thick Curved Upper Pixar Eyelash Line */}
                <mesh
                  position={[0, 0.018, 0.007]}
                  rotation={[0, 0, Math.PI * 0.08 * (i === 0 ? 1 : -1)]}
                  scale={[1.18, 0.55, 0.8]}
                  material={mats.lash}
                >
                  <torusGeometry args={[0.028, 0.0055, 8, 18, Math.PI]} />
                </mesh>
              </group>

              {/* Soft Sculpted 3D Pixar Eyebrow */}
              <mesh
                position={[0, 0.044, 0.002]}
                rotation={[0, 0, Math.PI / 2 + (i === 0 ? 0.14 : -0.14)]}
                material={mats.brow}
              >
                <capsuleGeometry args={[0.0062, 0.036, 6, 10]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );

  return (
    <group ref={rootRef} position={[0, 0, 3.2]}>
      <BillboardTag texture={nameTex} y={1.98} width={0.62} />

      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {mariamModel ? (
        mariamModel.format === 'vrm' ? (
          <VRMCharacterModel
            url={mariamModel.url}
            targetHeight={1.64}
            motionRef={vrmMotionRef}
            fallback={proceduralMariam}
          />
        ) : (
          <GlbErrorBoundary fallback={proceduralMariam}>
            <Suspense fallback={proceduralMariam}>
              <GLBCharacterModel url={mariamModel.url} targetHeight={1.64} motionRef={glbMotionRef} />
            </Suspense>
          </GlbErrorBoundary>
        )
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
 * Anass — Pixar animated-feature style matching couple-pixar.jpg & anass-pixar.jpg:
 * Expressive Pixar head, bold sculpted 3D dark eyebrows, big glossy brown eyes,
 * cheerful toothy smile with boxed beard & soul-patch, plush dark-black tight curly crown
 * with cleanly faded temples/sides, fitted short-sleeved black collared polo with bare forearms,
 * and friendly peace-sign (✌) + open-palm museum guide gestures!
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
    anassModel,
    memories,
  } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const torsoTwistRef = useRef<THREE.Group>(null);
  const handGlowRef = useRef<THREE.Mesh>(null);

  const leftThighRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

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
  const vrmMotionRef = useRef<VRMMotionInput>({
    speed: 0,
    talking: false,
    holdingHands: false,
    isMariam: false,
    headYaw: 0,
    headPitch: 0,
  });

  const isHighlighted = interactionTarget?.type === 'guide' && interactionTarget.id === 'anass';
  const isPresentingNow = Boolean(
    guideMessage ||
      (interactionTarget &&
        (interactionTarget.type === 'memory' || interactionTarget.type === 'sculpture'))
  );

  const nameTex = useMemo(() => createNameTagTexture('Anass', 'Guide', '#e6c278'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const geos = useMemo(() => {
    return {
      head: createSculptedHeadGeometry('anass'),
      torso: createTailoredTorsoGeometry(true),
      shoe: createSculptedShoeGeometry('sneaker'),
    };
  }, []);
  useEffect(() => {
    return () => {
      geos.head.dispose();
      geos.torso.dispose();
      geos.shoe.dispose();
    };
  }, [geos]);

  const suit = ANASS_SUIT_PALETTES[settings.appearance?.anassSuit ?? 'signature'] ?? ANASS_SUIT_PALETTES.signature;

  // Plush rounded matte curly dark-black hair crown with razor-clean hairline & tapered fade sides (matching anass-pixar.jpg!)
  const anassCurls = useMemo(() => {
    const curls: [number, number, number, number][] = [];
    let seed = 108;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 64; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = v * 0.88; // Crown top only -> leaves clean faded sides & temples!
      const r = 0.168 + rand() * 0.016;
      const x = Math.sin(phi) * Math.cos(theta) * r * 0.94;
      const y = Math.cos(phi) * r * 1.07 + 0.032;
      const z = Math.sin(phi) * Math.sin(theta) * r * 0.97 - 0.008;
      if (z > 0.128 && y < 0.118) continue; // Crisp neat Pixar forehead hairline!
      const rad = 0.026 + rand() * 0.014;
      curls.push([x, y, z, rad]);
    }
    return curls;
  }, []);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshPhysicalMaterial({
        color: '#e5b493',
        roughness: 0.52,
        clearcoat: 0.07,
        sheen: 0.26,
        sheenColor: new THREE.Color('#fbd6bc'),
      }),
      faceMat: new THREE.MeshPhysicalMaterial({
        map: faceTex,
        roughness: 0.5,
        clearcoat: 0.06,
        sheen: 0.24,
        sheenColor: new THREE.Color('#fbd6bc'),
      }),
      hair: new THREE.MeshStandardMaterial({ color: '#171312', roughness: 0.9 }),
      brow: new THREE.MeshStandardMaterial({ color: '#181311', roughness: 0.82 }),
      irisOuter: new THREE.MeshStandardMaterial({ color: '#3b2214', roughness: 0.14 }),
      irisInner: new THREE.MeshStandardMaterial({ color: '#6b4125', roughness: 0.14 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#100907', roughness: 0.08 }),
      white: new THREE.MeshStandardMaterial({ color: '#fffcf8', roughness: 0.12 }),
      lash: new THREE.MeshStandardMaterial({ color: '#181210', roughness: 0.55 }),
      blazer: new THREE.MeshPhysicalMaterial({
        color: suit.blazer,
        roughness: suit.isPolo ? 0.84 : 0.74,
        bumpMap: woolBump,
        bumpScale: 0.006,
        sheen: 0.45,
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
      shoe: new THREE.MeshStandardMaterial({
        color: suit.isPolo ? '#f2efe9' : '#201c1a',
        roughness: 0.34,
        metalness: 0.05,
      }),
      gold: new THREE.MeshStandardMaterial({ color: suit.accent, roughness: 0.24, metalness: 0.88 }),
      silver: new THREE.MeshStandardMaterial({ color: '#9ca2ad', roughness: 0.34, metalness: 0.7 }),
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

    for (const obs of OBSTACLES) {
      const ox = posRef.current.x - obs.x;
      const oz = posRef.current.z - obs.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.001 && od < obs.r) {
        posRef.current.x = obs.x + (ox / od) * obs.r;
        posRef.current.z = obs.z + (oz / od) * obs.r;
      }
    }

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

    const activelyHolding =
      holdingHands && sameRoom && Math.hypot(posRef.current.x - m.x, posRef.current.z - m.z) < 1.15;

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
    glbMotionRef.current.speed = moveSpeed;
    glbMotionRef.current.talking = isPresentingNow && moveSpeed < 0.35;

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

    const lHip = isWalking ? Math.sin(phase) * 0.44 * wAmp : 0;
    const rHip = isWalking ? -Math.sin(phase) * 0.44 * wAmp : 0;
    const lKnee = isWalking ? Math.max(0, -Math.cos(phase)) * 0.54 * wAmp : 0;
    const rKnee = isWalking ? Math.max(0, Math.cos(phase)) * 0.54 * wAmp : 0;

    if (leftThighRef.current) leftThighRef.current.rotation.x = lHip;
    if (leftShinRef.current) leftShinRef.current.rotation.x = lKnee;
    if (rightThighRef.current) rightThighRef.current.rotation.x = rHip;
    if (rightShinRef.current) rightShinRef.current.rotation.x = rKnee;

    // Anass Left Arm: Hold Mariam's hand OR friendly open-palm welcoming gesture when presenting!
    const lShoulderX = activelyHolding
      ? -0.26 + Math.sin(phase) * 0.09 * wAmp
      : isWalking
      ? -Math.sin(phase) * 0.36 * wAmp
      : isPresentingNow
      ? -0.45 + Math.sin(t * 2.0) * 0.07
      : -0.06;
    const lShoulderZ = activelyHolding ? -0.22 : !isWalking && isPresentingNow ? 0.24 : 0.07;
    const lElbowX = activelyHolding
      ? -0.22
      : isWalking
      ? -0.22 - Math.max(0, Math.sin(phase)) * 0.25 * wAmp
      : isPresentingNow
      ? -0.58 + Math.sin(t * 2.2) * 0.06
      : -0.16;

    if (leftUpperArmRef.current) {
      easing.damp(leftUpperArmRef.current.rotation, 'x', lShoulderX, 0.14, delta);
      easing.damp(leftUpperArmRef.current.rotation, 'z', lShoulderZ, 0.14, delta);
    }
    if (leftForearmRef.current) {
      easing.damp(leftForearmRef.current.rotation, 'x', lElbowX, 0.14, delta);
    }

    // Anass Right Arm: Signature cheerful peace-sign (✌) raised near chest when guiding (matching couple-pixar.jpg!)
    const rShoulderX = isWalking
      ? Math.sin(phase) * 0.36 * wAmp
      : isPresentingNow && !activelyHolding
      ? -0.55 + Math.sin(t * 2.3) * 0.06
      : -0.06;
    const rShoulderZ = !isWalking && isPresentingNow && !activelyHolding ? -0.18 : -0.07;
    const rElbowX = isWalking
      ? -0.22 - Math.max(0, -Math.sin(phase)) * 0.25 * wAmp
      : isPresentingNow && !activelyHolding
      ? -1.25 + Math.sin(t * 2.6) * 0.07
      : -0.16;

    if (rightUpperArmRef.current) {
      easing.damp(rightUpperArmRef.current.rotation, 'x', rShoulderX, 0.14, delta);
      easing.damp(rightUpperArmRef.current.rotation, 'z', rShoulderZ, 0.14, delta);
    }
    if (rightForearmRef.current) {
      easing.damp(rightForearmRef.current.rotation, 'x', rElbowX, 0.14, delta);
    }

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
    const blinkScale = t < blinkEndRef.current ? 0.1 : 1.0;
    if (leftEyeRef.current) easing.damp(leftEyeRef.current.scale, 'y', blinkScale, 0.04, delta);
    if (rightEyeRef.current) easing.damp(rightEyeRef.current.scale, 'y', blinkScale, 0.04, delta);

    let desiredHeadYaw = Math.sin(t * 0.8) * 0.05 * (1 - wAmp);
    const lookPos = getLookTargetPos(interactionTarget, memories);
    if (lookPos && !isWalking) {
      const ang = Math.atan2(lookPos.x - posRef.current.x, lookPos.z - posRef.current.z);
      let rel = ((ang - yawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (rel < -Math.PI) rel += Math.PI * 2;
      desiredHeadYaw = THREE.MathUtils.clamp(rel, -0.6, 0.6);
    } else if (activelyHolding && !isWalking) {
      desiredHeadYaw = 0.28;
    }

    if (headRef.current) {
      easing.damp(headRef.current.rotation, 'y', desiredHeadYaw, 0.18, delta);
    }

    vrmMotionRef.current.speed = moveSpeed;
    vrmMotionRef.current.talking = isPresentingNow && moveSpeed < 0.35;
    vrmMotionRef.current.holdingHands = activelyHolding;
    vrmMotionRef.current.headYaw = desiredHeadYaw;
  });

  const proceduralAnass = (
    <group ref={bodyBounceRef}>
      {/* 2-Joint Legs (Slim Dark Trousers + Crisp White Sneakers) */}
      <group ref={leftThighRef} position={[-0.1, 0.82, 0]}>
        <mesh position={[0, -0.19, 0]} material={mats.trousers} castShadow>
          <capsuleGeometry args={[0.068, 0.28, 8, 12]} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.39, 0]}>
          <mesh position={[0, -0.18, 0]} material={mats.trousers} castShadow>
            <capsuleGeometry args={[0.056, 0.28, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.41, 0.018]} geometry={geos.shoe} material={mats.shoe} castShadow />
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
          <mesh position={[0, -0.41, 0.018]} geometry={geos.shoe} material={mats.shoe} castShadow />
        </group>
      </group>

      {/* Waist */}
      <mesh position={[0, 0.86, 0]} material={mats.trousers} castShadow>
        <boxGeometry args={[0.32, 0.14, 0.19]} />
      </mesh>

      {/* Upper Body Group */}
      <group ref={torsoTwistRef}>
        <mesh position={[0, 0.9, 0]} geometry={geos.torso} material={mats.blazer} castShadow receiveShadow />

        {suit.isPolo ? (
          /* Signature Short-Sleeved Fitted Black Collared Polo matching couple-pixar.jpg! */
          <group>
            {/* Structured Folded Polo Collar */}
            <mesh position={[0, 1.425, 0.005]} rotation={[0.14, 0, 0]} material={mats.blazer}>
              <torusGeometry args={[0.088, 0.023, 12, 26]} />
            </mesh>
            {/* Collar Front Points */}
            <mesh position={[-0.045, 1.405, 0.095]} rotation={[0.2, 0.2, -0.35]} material={mats.blazer}>
              <boxGeometry args={[0.05, 0.04, 0.014]} />
            </mesh>
            <mesh position={[0.045, 1.405, 0.095]} rotation={[0.2, -0.2, 0.35]} material={mats.blazer}>
              <boxGeometry args={[0.05, 0.04, 0.014]} />
            </mesh>
            {/* Placket & Buttons */}
            {[1.375, 1.328, 1.28].map((by, bi) => (
              <mesh key={bi} position={[0, by, 0.138]} rotation={[Math.PI / 2, 0, 0]} material={mats.silver}>
                <cylinderGeometry args={[0.0085, 0.0085, 0.006, 12]} />
              </mesh>
            ))}
          </group>
        ) : (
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
        <mesh position={[-0.225, 1.36, 0]} material={mats.blazer} castShadow>
          <sphereGeometry args={[0.07, 14, 14]} />
        </mesh>
        <mesh position={[0.225, 1.36, 0]} material={mats.blazer} castShadow>
          <sphereGeometry args={[0.07, 14, 14]} />
        </mesh>

        {/* 2-Joint Left Arm (Short Polo Sleeve + Bare Forearm & Watch when Signature Polo!) */}
        <group ref={leftUpperArmRef} position={[-0.235, 1.35, 0]}>
          {suit.isPolo ? (
            <>
              <mesh position={[0, -0.075, 0]} material={mats.blazer} castShadow>
                <capsuleGeometry args={[0.057, 0.1, 8, 14]} />
              </mesh>
              <mesh position={[0, -0.18, 0]} material={mats.skin} castShadow>
                <capsuleGeometry args={[0.046, 0.09, 8, 12]} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.13, 0]} material={mats.blazer} castShadow>
              <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
            </mesh>
          )}
          <group ref={leftForearmRef} position={[0, -0.25, 0]}>
            <mesh position={[0, -0.115, 0]} material={suit.isPolo ? mats.skin : mats.blazer} castShadow>
              <capsuleGeometry args={[0.043, 0.16, 8, 12]} />
            </mesh>
            {/* Classic Wristwatch */}
            <mesh position={[0, -0.205, 0]} material={mats.watchBand}>
              <cylinderGeometry args={[0.044, 0.044, 0.018, 14]} />
            </mesh>
            <mesh position={[0, -0.205, 0.042]} material={mats.gold}>
              <cylinderGeometry args={[0.014, 0.014, 0.008, 12]} />
            </mesh>
            <group position={[0, -0.24, 0.008]}>
              <PixarHand
                skinMat={mats.skin}
                side="left"
                pose={isPresentingNow && !holdingHands ? 'open' : 'relaxed'}
                scale={1.04}
              />
            </group>
          </group>
        </group>

        {/* 2-Joint Right Arm (Short Polo Sleeve + Bare Forearm + Friendly Peace Sign ✌ when Guiding!) */}
        <group ref={rightUpperArmRef} position={[0.235, 1.35, 0]}>
          {suit.isPolo ? (
            <>
              <mesh position={[0, -0.075, 0]} material={mats.blazer} castShadow>
                <capsuleGeometry args={[0.057, 0.1, 8, 14]} />
              </mesh>
              <mesh position={[0, -0.18, 0]} material={mats.skin} castShadow>
                <capsuleGeometry args={[0.046, 0.09, 8, 12]} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.13, 0]} material={mats.blazer} castShadow>
              <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
            </mesh>
          )}
          <group ref={rightForearmRef} position={[0, -0.25, 0]}>
            <mesh position={[0, -0.115, 0]} material={suit.isPolo ? mats.skin : mats.blazer} castShadow>
              <capsuleGeometry args={[0.043, 0.16, 8, 12]} />
            </mesh>
            <group position={[0, -0.24, 0.008]}>
              <PixarHand
                skinMat={mats.skin}
                side="right"
                pose={isPresentingNow && !holdingHands ? 'peace' : 'relaxed'}
                scale={1.04}
              />
            </group>
          </group>
        </group>

        {/* Neck */}
        <mesh position={[0, 1.47, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.064, 0.076, 0.13, 14]} />
        </mesh>

        {/* ================= PIXAR HEAD, BOLD 3D BROWS & CURLY FADE CROWN ================= */}
        <group ref={headRef} position={[0, 1.64, 0.01]}>
          <mesh geometry={geos.head} material={mats.faceMat} castShadow />

          {/* Cute Prominent Rounded Pixar Ears */}
          <mesh position={[-0.164, -0.004, -0.004]} scale={[0.7, 1.15, 0.85]} material={mats.skin} castShadow>
            <sphereGeometry args={[0.034, 14, 14]} />
          </mesh>
          <mesh position={[0.164, -0.004, -0.004]} scale={[0.7, 1.15, 0.85]} material={mats.skin} castShadow>
            <sphereGeometry args={[0.034, 14, 14]} />
          </mesh>

          {/* Plush Rounded Matte Dark-Black Curly Hair Crown + Clean Tapered Fade Sides */}
          <mesh position={[0, 0.058, -0.012]} scale={[0.96, 0.96, 0.98]} material={mats.hair} castShadow>
            <sphereGeometry args={[0.172, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
          </mesh>
          {anassCurls.map(([cx, cy, cz, cr], ci) => (
            <mesh key={ci} position={[cx, cy, cz]} material={mats.hair} castShadow>
              <dodecahedronGeometry args={[cr, 0]} />
            </mesh>
          ))}

          {/* Big Warm Expressive Pixar Eyes + Bold Sculpted 3D Dark Eyebrows! */}
          {([-0.055, 0.055] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.016, 0.157]}>
              <group ref={i === 0 ? leftEyeRef : rightEyeRef}>
                <mesh scale={[1.18, 0.92, 0.62]} material={mats.white}>
                  <sphereGeometry args={[0.0275, 18, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.012]} material={mats.irisOuter}>
                  <sphereGeometry args={[0.0195, 18, 16]} />
                </mesh>
                <mesh position={[0, -0.002, 0.018]} material={mats.irisInner}>
                  <sphereGeometry args={[0.0135, 16, 14]} />
                </mesh>
                <mesh position={[0, 0, 0.0235]} material={mats.pupil}>
                  <sphereGeometry args={[0.0095, 14, 12]} />
                </mesh>
                {/* Bright Pixar Double Catchlights */}
                <mesh position={[0.0068, 0.0068, 0.0305]} material={mats.white}>
                  <sphereGeometry args={[0.0054, 10, 10]} />
                </mesh>
                <mesh position={[-0.0055, -0.005, 0.0298]} material={mats.white}>
                  <sphereGeometry args={[0.0026, 8, 8]} />
                </mesh>
                {/* Crisp Dark Upper Lid Rim */}
                <mesh
                  position={[0, 0.016, 0.006]}
                  scale={[1.16, 0.48, 0.78]}
                  material={mats.lash}
                >
                  <torusGeometry args={[0.027, 0.0048, 8, 18, Math.PI]} />
                </mesh>
              </group>

              {/* Bold Thick 3D Sculpted Pixar Eyebrows (iconic trait from anass-pixar.jpg!) */}
              <mesh
                position={[0, 0.048, 0.006]}
                rotation={[0, 0, Math.PI / 2 + (i === 0 ? 0.08 : -0.08)]}
                material={mats.brow}
                castShadow
              >
                <capsuleGeometry args={[0.0115, 0.044, 6, 10]} />
              </mesh>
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
      <BillboardTag texture={nameTex} y={2.12} width={0.86} />

      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.96, 0.96]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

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

      {anassModel ? (
        anassModel.format === 'vrm' ? (
          <VRMCharacterModel
            url={anassModel.url}
            targetHeight={1.77}
            motionRef={vrmMotionRef}
            fallback={proceduralAnass}
          />
        ) : (
          <GlbErrorBoundary fallback={proceduralAnass}>
            <Suspense fallback={proceduralAnass}>
              <GLBCharacterModel url={anassModel.url} targetHeight={1.77} motionRef={glbMotionRef} />
            </Suspense>
          </GlbErrorBoundary>
        )
      ) : (
        proceduralAnass
      )}
    </group>
  );
};

const HeroCharacterRimLight: React.FC = () => {
  const { mariamStateRef, anassStateRef } = useMuseum();
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((_, rawDelta) => {
    if (!lightRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const m = mariamStateRef.current;
    const a = anassStateRef.current;
    const tx = (m.x + a.x) * 0.5 + Math.sin(m.facingYaw) * 0.65;
    const tz = (m.z + a.z) * 0.5 + Math.cos(m.facingYaw) * 0.65;
    easing.damp3(lightRef.current.position, [tx, 2.25, tz], 0.22, delta);
  });

  return <pointLight ref={lightRef} position={[0.5, 2.25, 3.8]} color="#ffe9c7" intensity={2.8} distance={6.0} decay={2} />;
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
      <HeroCharacterRimLight />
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
