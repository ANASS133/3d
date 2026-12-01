import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { detectRoom } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { RoomId } from '../../types/museum';
import { createNameTagTexture } from '../../utils/proceduralTextures';

const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: 0, z: 0, r: 1.18 },       // Atrium centerpiece pedestal
  { x: -13, z: 0, r: 1.18 },     // West wing pedestal
  { x: 13, z: 0, r: 1.18 },      // East wing pedestal
  { x: 0, z: -10.6, r: 2.18 },   // Conservatory reflecting pool
  { x: 0, z: -14.2, r: 0.92 },   // Love letter lectern
  { x: -3.8, z: 2.8, r: 1.25 },  // Atrium left bench
  { x: 3.8, z: 2.8, r: 1.25 },   // Atrium right bench
  { x: -13, z: 3.3, r: 1.25 },   // West bench
  { x: 13, z: 3.3, r: 1.25 },    // East bench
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
 * Mariam — Playable character wearing a graceful silk dusty-rose hijab
 * and modest champagne-ivory & rose gallery ensemble.
 */
const MariamAvatar: React.FC = () => {
  const { mariamStateRef, cameraMode } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const scarfTailRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  const walkPhaseRef = useRef(0);
  const smoothYawRef = useRef(Math.PI);

  const nameTex = useMemo(() => createNameTagTexture('Mariam', '', '#e79aa6'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#e8be9e', roughness: 0.65 }),
      blush: new THREE.MeshStandardMaterial({ color: '#de9595', roughness: 0.7, transparent: true, opacity: 0.45 }),
      eye: new THREE.MeshStandardMaterial({ color: '#1f1613', roughness: 0.2 }),
      white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }),
      hijab: new THREE.MeshStandardMaterial({ color: '#c4838d', roughness: 0.72, metalness: 0.04 }),
      hijabInner: new THREE.MeshStandardMaterial({ color: '#8f5561', roughness: 0.78 }),
      coat: new THREE.MeshStandardMaterial({ color: '#b57680', roughness: 0.76 }),
      dress: new THREE.MeshStandardMaterial({ color: '#f3eadf', roughness: 0.82 }),
      gold: new THREE.MeshStandardMaterial({ color: '#dfb870', roughness: 0.28, metalness: 0.85 }),
      shoe: new THREE.MeshStandardMaterial({ color: '#59423a', roughness: 0.5 }),
    };
  }, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mariamStateRef.current;
    if (!rootRef.current) return;

    // Hide avatar in First-Person mode or if camera gets very close to her head near a wall
    const shouldShow = cameraMode === 'third' && m.cameraDistance > 0.88;
    rootRef.current.visible = shouldShow;
    if (!shouldShow) return;

    rootRef.current.position.set(m.x, Math.max(0, m.y), m.z);
    smoothYawRef.current = lerpAngle(smoothYawRef.current, m.facingYaw, Math.min(1, delta * 11));
    rootRef.current.rotation.y = smoothYawRef.current;

    const movingFactor = THREE.MathUtils.clamp(m.speed / 3.2, 0, 1.35);
    if (movingFactor > 0.05) {
      walkPhaseRef.current += delta * (6.5 + movingFactor * 2.5);
    }

    const t = state.clock.elapsedTime;
    const stride = movingFactor > 0.05 ? Math.sin(walkPhaseRef.current) * 0.42 * Math.min(1, movingFactor) : 0;
    const bounce = movingFactor > 0.05 ? Math.abs(Math.sin(walkPhaseRef.current)) * 0.028 * Math.min(1, movingFactor) : Math.sin(t * 2.1) * 0.008;

    if (bodyBounceRef.current) bodyBounceRef.current.position.y = bounce;
    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -stride * 0.7;
    if (rightArmRef.current) rightArmRef.current.rotation.x = stride * 0.7;
    if (scarfTailRef.current) {
      scarfTailRef.current.rotation.x = 0.12 + Math.sin(t * 2.4 + walkPhaseRef.current * 0.5) * (0.04 + movingFactor * 0.06);
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.8) * 0.06 * (1 - Math.min(1, movingFactor));
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, 3.2]}>
      <BillboardTag texture={nameTex} y={1.9} width={0.62} />

      <group ref={bodyBounceRef}>
        {/* Articulated Legs & Shoes (stepping under modest dress) */}
        <group ref={leftLegRef} position={[-0.085, 0.52, 0]}>
          <mesh position={[0, -0.24, 0]} material={mats.dress}>
            <cylinderGeometry args={[0.055, 0.05, 0.44, 10]} />
          </mesh>
          <mesh position={[0, -0.48, 0.03]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.09, 0.065, 0.18]} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.085, 0.52, 0]}>
          <mesh position={[0, -0.24, 0]} material={mats.dress}>
            <cylinderGeometry args={[0.055, 0.05, 0.44, 10]} />
          </mesh>
          <mesh position={[0, -0.48, 0.03]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.09, 0.065, 0.18]} />
          </mesh>
        </group>

        {/* Graceful Flowing Modest Maxi Dress Skirt */}
        <mesh position={[0, 0.53, 0]} material={mats.dress} castShadow receiveShadow>
          <cylinderGeometry args={[0.155, 0.285, 0.86, 18]} />
        </mesh>

        {/* Longline Dusty-Rose Coat Panels on Sides & Back */}
        <mesh position={[0, 0.64, -0.04]} material={mats.coat} castShadow>
          <cylinderGeometry args={[0.168, 0.255, 0.66, 16, 1, false, Math.PI * 0.18, Math.PI * 1.64]} />
        </mesh>

        {/* Upper Torso (Modest Tailored Coat + Ivory Inner Panel) */}
        <mesh position={[0, 1.13, 0]} material={mats.coat} castShadow>
          <cylinderGeometry args={[0.165, 0.15, 0.38, 16]} />
        </mesh>
        <mesh position={[0, 1.12, 0.095]} material={mats.dress}>
          <boxGeometry args={[0.12, 0.34, 0.11]} />
        </mesh>

        {/* Champagne-Gold Waist Belt Accent */}
        <mesh position={[0, 0.95, 0]} material={mats.gold}>
          <cylinderGeometry args={[0.162, 0.162, 0.035, 18]} />
        </mesh>

        {/* Left & Right Modest Long-Sleeve Arms */}
        <group ref={leftArmRef} position={[-0.215, 1.28, 0]}>
          <mesh position={[0, -0.22, 0]} rotation={[0, 0, 0.08]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.048, 0.34, 8, 12]} />
          </mesh>
          <mesh position={[0.02, -0.43, 0.01]} material={mats.gold}>
            <torusGeometry args={[0.042, 0.008, 8, 16]} />
          </mesh>
          <mesh position={[0.02, -0.46, 0.01]} material={mats.skin}>
            <sphereGeometry args={[0.044, 12, 12]} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.215, 1.28, 0]}>
          <mesh position={[0, -0.22, 0]} rotation={[0, 0, -0.08]} material={mats.coat} castShadow>
            <capsuleGeometry args={[0.048, 0.34, 8, 12]} />
          </mesh>
          <mesh position={[-0.02, -0.46, 0.01]} material={mats.skin}>
            <sphereGeometry args={[0.044, 12, 12]} />
          </mesh>
        </group>

        {/* ================= HEAD & GRACEFUL SILK HIJAB ================= */}
        <group ref={headRef} position={[0, 1.49, 0]}>
          {/* Modest Hijab Neck & Shoulder Drape */}
          <mesh position={[0, -0.17, 0]} material={mats.hijab} castShadow>
            <cylinderGeometry args={[0.11, 0.21, 0.2, 18]} />
          </mesh>
          {/* Draped Front Chest Shawl Fold */}
          <mesh position={[0, -0.24, 0.075]} rotation={[-0.25, 0, 0]} material={mats.hijab} castShadow>
            <sphereGeometry args={[0.15, 16, 14]} />
          </mesh>
          {/* Flowing Silk Hijab Scarf Tail draped gracefully over back/shoulder */}
          <mesh
            ref={scarfTailRef}
            position={[-0.08, -0.29, -0.14]}
            rotation={[0.16, 0.2, 0.14]}
            material={mats.hijab}
            castShadow
          >
            <capsuleGeometry args={[0.075, 0.26, 8, 14]} />
          </mesh>

          {/* Outer Sculpted Silk Hijab Hood enveloping top, sides & back of head */}
          <mesh position={[0, 0.015, -0.028]} scale={[1.05, 1.07, 1.09]} material={mats.hijab} castShadow>
            <sphereGeometry args={[0.168, 24, 24]} />
          </mesh>
          {/* Soft Back Hijab Bun Volume */}
          <mesh position={[0, -0.01, -0.155]} material={mats.hijab} castShadow>
            <sphereGeometry args={[0.095, 16, 16]} />
          </mesh>

          {/* Inner Underscarf / Satin Cap framing the forehead cleanly */}
          <mesh position={[0, 0.025, 0.01]} rotation={[0.08, 0, 0]} material={mats.hijabInner}>
            <sphereGeometry args={[0.158, 20, 20]} />
          </mesh>

          {/* Warm Expressive Face */}
          <mesh position={[0, 0.0, 0.032]} scale={[0.94, 1.0, 0.96]} material={mats.skin} castShadow>
            <sphereGeometry args={[0.142, 24, 24]} />
          </mesh>

          {/* Eyes + Specular Catchlights */}
          {([-0.048, 0.048] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.156]}>
              <mesh material={mats.eye}>
                <sphereGeometry args={[0.018, 12, 12]} />
              </mesh>
              <mesh position={[0.005, 0.006, 0.014]} material={mats.white}>
                <sphereGeometry args={[0.0055, 8, 8]} />
              </mesh>
              {/* Delicate Eyebrow */}
              <mesh position={[0, 0.03, -0.006]} rotation={[0, 0, i === 0 ? 0.1 : -0.1]} material={mats.eye}>
                <boxGeometry args={[0.034, 0.006, 0.006]} />
              </mesh>
            </group>
          ))}

          {/* Soft Warm Cheeks */}
          <mesh position={[-0.072, -0.018, 0.14]} material={mats.blush}>
            <sphereGeometry args={[0.022, 10, 10]} />
          </mesh>
          <mesh position={[0.072, -0.018, 0.14]} material={mats.blush}>
            <sphereGeometry args={[0.022, 10, 10]} />
          </mesh>

          {/* Subtle Warm Smile */}
          <mesh position={[0, -0.042, 0.155]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.0045, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#b36567" roughness={0.6} />
          </mesh>

          {/* Delicate Hijab Pin Accent */}
          <mesh position={[0.07, -0.125, 0.125]} material={mats.gold}>
            <sphereGeometry args={[0.014, 10, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * Helper returning the next doorway waypoint when Anass needs to follow Mariam into another room.
 */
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
 * Anass — Personal Museum Guide & Companion who walks smoothly alongside Mariam,
 * navigates doorways between rooms, avoids pedestals/benches, and speaks when asked.
 */
const AnassGuideAvatar: React.FC = () => {
  const {
    mariamStateRef,
    anassStateRef,
    openDoors,
    toggleDoor,
    interactionTarget,
    askAnass,
    activeRoom,
  } = useMuseum();

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const posRef = useRef({ x: 1.15, z: 3.35 });
  const yawRef = useRef(Math.PI);
  const walkPhaseRef = useRef(0);
  const lastTeleportRef = useRef(0);

  const isHighlighted = interactionTarget?.type === 'guide' && interactionTarget.id === 'anass';

  const nameTex = useMemo(() => createNameTagTexture('Anass', 'Guide', '#e6c278'), []);
  useEffect(() => () => nameTex.dispose(), [nameTex]);

  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#ddb08e', roughness: 0.65 }),
      hair: new THREE.MeshStandardMaterial({ color: '#1b1512', roughness: 0.8 }),
      beard: new THREE.MeshStandardMaterial({ color: '#2b201b', roughness: 0.85, transparent: true, opacity: 0.35 }),
      eye: new THREE.MeshStandardMaterial({ color: '#1a1310', roughness: 0.2 }),
      white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }),
      blazer: new THREE.MeshStandardMaterial({ color: '#272320', roughness: 0.72 }),
      shirt: new THREE.MeshStandardMaterial({ color: '#f3ede3', roughness: 0.82 }),
      trousers: new THREE.MeshStandardMaterial({ color: '#3b3531', roughness: 0.78 }),
      shoe: new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.42 }),
      gold: new THREE.MeshStandardMaterial({ color: '#e0ba72', roughness: 0.25, metalness: 0.88 }),
    };
  }, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mariamStateRef.current;

    // 1. Instant teleport beside Mariam when she uses the Floorplan Map
    if (anassStateRef.current.teleportNonce !== lastTeleportRef.current) {
      lastTeleportRef.current = anassStateRef.current.teleportNonce;
      const room = detectRoom(m.x, m.z);
      const offsetX = Math.cos(m.facingYaw) * 1.15;
      const offsetZ = -Math.sin(m.facingYaw) * 1.15;
      posRef.current.x = THREE.MathUtils.clamp(m.x + offsetX, room.bounds.minX + 0.9, room.bounds.maxX - 0.9);
      posRef.current.z = THREE.MathUtils.clamp(m.z + offsetZ, room.bounds.minZ + 0.9, room.bounds.maxZ - 0.9);
      yawRef.current = m.facingYaw;
    }

    const mariamRoom = detectRoom(m.x, m.z);
    const anassRoom = detectRoom(posRef.current.x, posRef.current.z);

    let goalX = posRef.current.x;
    let goalZ = posRef.current.z;

    if (anassRoom.id === mariamRoom.id) {
      // Companion spot politely beside & slightly behind Mariam's right shoulder
      const rightX = Math.cos(m.facingYaw);
      const rightZ = -Math.sin(m.facingYaw);
      const fwdX = Math.sin(m.facingYaw);
      const fwdZ = Math.cos(m.facingYaw);

      goalX = m.x + rightX * 1.12 - fwdX * 0.45;
      goalZ = m.z + rightZ * 1.12 - fwdZ * 0.45;

      goalX = THREE.MathUtils.clamp(goalX, mariamRoom.bounds.minX + 0.85, mariamRoom.bounds.maxX - 0.85);
      goalZ = THREE.MathUtils.clamp(goalZ, mariamRoom.bounds.minZ + 0.85, mariamRoom.bounds.maxZ - 0.85);
    } else {
      // Smart doorway routing between rooms so Anass never clips walls!
      const wp = getDoorwayGoal(anassRoom.id, mariamRoom.id);
      goalX = wp.x;
      goalZ = wp.z;

      // Politely open the door if Mariam crossed and it closed behind her
      const distToDoor = Math.hypot(wp.x - posRef.current.x, wp.z - posRef.current.z);
      if (distToDoor < 2.1 && !openDoors[wp.doorId]) {
        toggleDoor(wp.doorId);
      }
    }

    // Move smoothly toward goal
    const dx = goalX - posRef.current.x;
    const dz = goalZ - posRef.current.z;
    const dist = Math.hypot(dx, dz);

    let moveSpeed = 0;
    if (dist > 0.24) {
      moveSpeed = Math.min(4.8, Math.max(1.25, dist * 2.35));
      const step = Math.min(dist, moveSpeed * delta);
      posRef.current.x += (dx / dist) * step;
      posRef.current.z += (dz / dist) * step;
    }

    // Gentle radial obstacle avoidance around pedestals, benches, reflecting pool
    for (const obs of OBSTACLES) {
      const ox = posRef.current.x - obs.x;
      const oz = posRef.current.z - obs.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.001 && od < obs.r) {
        posRef.current.x = obs.x + (ox / od) * obs.r;
        posRef.current.z = obs.z + (oz / od) * obs.r;
      }
    }

    // Keep polite personal space from Mariam
    const mx = posRef.current.x - m.x;
    const mz = posRef.current.z - m.z;
    const md = Math.hypot(mx, mz);
    if (md > 0.001 && md < 0.82) {
      posRef.current.x = m.x + (mx / md) * 0.82;
      posRef.current.z = m.z + (mz / md) * 0.82;
    }

    // Keep safely inside the museum envelope
    const curRoom = detectRoom(posRef.current.x, posRef.current.z);
    if (anassRoom.id === mariamRoom.id) {
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, curRoom.bounds.minX + 0.65, curRoom.bounds.maxX - 0.65);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, curRoom.bounds.minZ + 0.65, curRoom.bounds.maxZ - 0.65);
    }

    // Facing angle: look where walking while moving; face Mariam warmly when stopped
    let targetYaw = yawRef.current;
    if (moveSpeed > 0.35) {
      targetYaw = Math.atan2(dx, dz);
    } else {
      targetYaw = Math.atan2(m.x - posRef.current.x, m.z - posRef.current.z);
    }
    yawRef.current = lerpAngle(yawRef.current, targetYaw, Math.min(1, delta * 7.5));

    // Publish live position for interaction targeting & floorplan map
    anassStateRef.current.x = posRef.current.x;
    anassStateRef.current.z = posRef.current.z;
    anassStateRef.current.facingYaw = yawRef.current;

    // Apply transform & smooth walking/guide animations
    if (rootRef.current) {
      rootRef.current.position.set(posRef.current.x, 0, posRef.current.z);
      rootRef.current.rotation.y = yawRef.current;
    }

    const t = state.clock.elapsedTime;
    const movingFactor = THREE.MathUtils.clamp(moveSpeed / 3.1, 0, 1.3);
    if (movingFactor > 0.06) {
      walkPhaseRef.current += delta * (6.2 + movingFactor * 2.4);
    }

    const stride = movingFactor > 0.06 ? Math.sin(walkPhaseRef.current) * 0.44 * Math.min(1, movingFactor) : 0;
    const bounce = movingFactor > 0.06 ? Math.abs(Math.sin(walkPhaseRef.current)) * 0.026 * Math.min(1, movingFactor) : Math.sin(t * 1.9 + 1.2) * 0.007;

    if (bodyBounceRef.current) bodyBounceRef.current.position.y = bounce;
    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -stride * 0.68;
    if (rightArmRef.current) {
      // Gentle welcoming guide hand gesture when standing near Mariam
      rightArmRef.current.rotation.x =
        movingFactor > 0.06 ? stride * 0.68 : -0.22 + Math.sin(t * 2.0) * 0.07;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.9) * 0.05 * (1 - Math.min(1, movingFactor));
    }
  });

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
      <BillboardTag texture={nameTex} y={2.02} width={0.86} />

      {/* Subtle golden ground ring when Mariam aims at Anass */}
      {isHighlighted && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.45, 28]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffca66"
            emissiveIntensity={2.0}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <group ref={bodyBounceRef}>
        {/* Articulated Trousers & Dress Shoes */}
        <group ref={leftLegRef} position={[-0.1, 0.78, 0]}>
          <mesh position={[0, -0.36, 0]} material={mats.trousers} castShadow>
            <capsuleGeometry args={[0.068, 0.6, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.73, 0.035]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.1, 0.075, 0.21]} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.1, 0.78, 0]}>
          <mesh position={[0, -0.36, 0]} material={mats.trousers} castShadow>
            <capsuleGeometry args={[0.068, 0.6, 8, 12]} />
          </mesh>
          <mesh position={[0, -0.73, 0.035]} material={mats.shoe} castShadow>
            <boxGeometry args={[0.1, 0.075, 0.21]} />
          </mesh>
        </group>

        {/* Waist / Pelvis */}
        <mesh position={[0, 0.82, 0]} material={mats.trousers} castShadow>
          <boxGeometry args={[0.33, 0.16, 0.19]} />
        </mesh>

        {/* Tailored Dark Espresso Museum Guide Blazer + Ivory Shirt */}
        <mesh position={[0, 1.15, 0]} material={mats.blazer} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.54, 0.22]} />
        </mesh>
        {/* Crisp Ivory Crew Shirt V-opening */}
        <mesh position={[0, 1.2, 0.105]} material={mats.shirt}>
          <boxGeometry args={[0.13, 0.44, 0.03]} />
        </mesh>
        {/* Gold Museum Guide Lapel Pin */}
        <mesh position={[0.11, 1.28, 0.12]} material={mats.gold}>
          <boxGeometry args={[0.055, 0.028, 0.012]} />
        </mesh>

        {/* Articulated Arms */}
        <group ref={leftArmRef} position={[-0.24, 1.36, 0]}>
          <mesh position={[0, -0.25, 0]} rotation={[0, 0, 0.06]} material={mats.blazer} castShadow>
            <capsuleGeometry args={[0.056, 0.39, 8, 12]} />
          </mesh>
          <mesh position={[0.02, -0.5, 0.01]} material={mats.skin}>
            <sphereGeometry args={[0.048, 12, 12]} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.24, 1.36, 0]}>
          <mesh position={[0, -0.25, 0]} rotation={[0, 0, -0.06]} material={mats.blazer} castShadow>
            <capsuleGeometry args={[0.056, 0.39, 8, 12]} />
          </mesh>
          <mesh position={[-0.02, -0.5, 0.01]} material={mats.skin}>
            <sphereGeometry args={[0.048, 12, 12]} />
          </mesh>
        </group>

        {/* Neck */}
        <mesh position={[0, 1.46, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.062, 0.072, 0.12, 12]} />
        </mesh>

        {/* ================= HEAD & STYLED HAIR ================= */}
        <group ref={headRef} position={[0, 1.61, 0]}>
          <mesh scale={[0.95, 1.04, 0.96]} material={mats.skin} castShadow>
            <sphereGeometry args={[0.15, 24, 24]} />
          </mesh>

          {/* Ears */}
          <mesh position={[-0.145, 0, -0.005]} material={mats.skin}>
            <sphereGeometry args={[0.026, 10, 10]} />
          </mesh>
          <mesh position={[0.145, 0, -0.005]} material={mats.skin}>
            <sphereGeometry args={[0.026, 10, 10]} />
          </mesh>

          {/* Styled Short Dark Hair (Back, Top, and Swept Front Volume) */}
          <mesh position={[0, 0.045, -0.025]} scale={[1.04, 1.0, 1.04]} material={mats.hair} castShadow>
            <sphereGeometry args={[0.155, 20, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          </mesh>
          <mesh position={[0.01, 0.125, 0.055]} rotation={[-0.25, 0, -0.15]} material={mats.hair} castShadow>
            <capsuleGeometry args={[0.058, 0.11, 8, 12]} />
          </mesh>

          {/* Tasteful Light Groomed Beard / Jawline Shadow */}
          <mesh position={[0, -0.055, 0.025]} scale={[0.96, 0.72, 0.96]} material={mats.beard}>
            <sphereGeometry args={[0.138, 18, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.45]} />
          </mesh>

          {/* Expressive Eyes & Eyebrows */}
          {([-0.05, 0.05] as const).map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.136]}>
              <mesh material={mats.eye}>
                <sphereGeometry args={[0.017, 12, 12]} />
              </mesh>
              <mesh position={[0.005, 0.005, 0.013]} material={mats.white}>
                <sphereGeometry args={[0.005, 8, 8]} />
              </mesh>
              <mesh position={[0, 0.032, -0.006]} material={mats.hair}>
                <boxGeometry args={[0.038, 0.008, 0.007]} />
              </mesh>
            </group>
          ))}

          {/* Friendly Warm Smile */}
          <mesh position={[0, -0.044, 0.138]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.025, 0.005, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#8c5448" roughness={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const Characters: React.FC = () => {
  return (
    <group>
      <MariamAvatar />
      <AnassGuideAvatar />
    </group>
  );
};
