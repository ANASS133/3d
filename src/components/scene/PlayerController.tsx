import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import { detectRoom, DOORS, SCULPTURES } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { InteractionTarget } from '../../types/museum';
import { audioEngine } from '../../utils/audioEngine';

const WALK_SPEED = 3.35;
const SPRINT_SPEED = 5.4;
const THIRD_PERSON_DIST = 3.15;

/**
 * Computes the safe camera fraction t ∈ [0.22, 1.0] along the segment from focus -> desired
 * so the third-person camera NEVER clips outside walls or through closed partition doors.
 */
function computeSafeCameraFraction(
  fx: number,
  fy: number,
  fz: number,
  dx: number,
  dy: number,
  dz: number,
  openDoors: Record<string, boolean>
): number {
  let maxT = 1.0;
  const margin = 0.28;

  const checkPlaneX = (
    planeX: number,
    zMin: number,
    zMax: number,
    openGapZ?: [number, number]
  ) => {
    if (Math.abs(dx) < 1e-5) return;
    const t = (planeX - fx) / dx;
    if (t <= 0.02 || t >= maxT) return;
    const hitZ = fz + dz * t;
    const hitY = fy + dy * t;
    if (hitZ < zMin || hitZ > zMax) return;
    if (openGapZ && hitZ > openGapZ[0] && hitZ < openGapZ[1] && hitY < 2.85) return;
    const len = Math.hypot(dx, dy, dz);
    const pull = len > 0.01 ? margin / len : 0;
    maxT = Math.min(maxT, Math.max(0.2, t - pull));
  };

  const checkPlaneZ = (
    planeZ: number,
    xMin: number,
    xMax: number,
    openGapX?: [number, number]
  ) => {
    if (Math.abs(dz) < 1e-5) return;
    const t = (planeZ - fz) / dz;
    if (t <= 0.02 || t >= maxT) return;
    const hitX = fx + dx * t;
    const hitY = fy + dy * t;
    if (hitX < xMin || hitX > xMax) return;
    if (openGapX && hitX > openGapX[0] && hitX < openGapX[1] && hitY < 3.1) return;
    const len = Math.hypot(dx, dy, dz);
    const pull = len > 0.01 ? margin / len : 0;
    maxT = Math.min(maxT, Math.max(0.2, t - pull));
  };

  // Outer perimeter walls
  checkPlaneZ(5.75, -19.2, 19.2); // South wall
  checkPlaneX(-18.75, -6.2, 6.2); // West outer wall
  checkPlaneX(18.75, -6.2, 6.2);  // East outer wall
  checkPlaneZ(-16.75, -7.2, 7.2); // Conservatory North wall

  // West & East wings North wall (outside conservatory width)
  checkPlaneZ(-5.75, -19.2, -6.8);
  checkPlaneZ(-5.75, 6.8, 19.2);

  // Conservatory East/West glass walls
  checkPlaneX(-6.75, -17.2, -5.8);
  checkPlaneX(6.75, -17.2, -5.8);

  // Internal partition walls with doorway openings
  checkPlaneX(-7.0, -6.2, 6.2, openDoors['door-west'] ? [-1.0, 1.0] : undefined);
  checkPlaneX(7.0, -6.2, 6.2, openDoors['door-east'] ? [-1.0, 1.0] : undefined);
  checkPlaneZ(-6.0, -7.2, 7.2, openDoors['door-conservatory'] ? [-1.45, 1.45] : undefined);

  // Floor & Ceiling clamp
  if (dy < -1e-5) {
    const tFloor = (0.45 - fy) / dy;
    if (tFloor > 0 && tFloor < maxT) maxT = Math.max(0.2, tFloor);
  }
  if (dy > 1e-5) {
    const tCeil = (4.35 - fy) / dy;
    if (tCeil > 0 && tCeil < maxT) maxT = Math.max(0.2, tCeil);
  }

  return maxT;
}

export const PlayerController: React.FC = () => {
  const { camera, gl } = useThree();
  const {
    memories,
    openDoors,
    activeRoom,
    setActiveRoom,
    cameraMode,
    toggleCameraMode,
    toggleHoldingHands,
    askAnass,
    setInteractionTarget,
    activeModal,
    hasEntered,
    setIsPointerLocked,
    isMobileControls,
    interactWithTarget,
    playerPosRef,
    mariamStateRef,
    anassStateRef,
    teleportRequestRef,
    mobileInputRef,
  } = useMuseum();

  const bodyRef = useRef<RapierRigidBody>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.12);
  const mariamFacingRef = useRef(Math.PI); // Facing -Z (into Atrium)
  const smoothCamDistRef = useRef(THIRD_PERSON_DIST);
  const bobPhaseRef = useRef(0);
  const lastStepSideRef = useRef(1);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTargetKeyRef = useRef<string>('');
  const lastRoomIdRef = useRef(activeRoom.id);

  // Keep latest callbacks/state refs for event listeners
  const interactRef = useRef(interactWithTarget);
  interactRef.current = interactWithTarget;
  const activeModalRef = useRef(activeModal);
  activeModalRef.current = activeModal;
  const hasEnteredRef = useRef(hasEntered);
  hasEnteredRef.current = hasEntered;
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;
  const toggleCameraRef = useRef(toggleCameraMode);
  toggleCameraRef.current = toggleCameraMode;
  const toggleHandsRef = useRef(toggleHoldingHands);
  toggleHandsRef.current = toggleHoldingHands;
  const askAnassRef = useRef(askAnass);
  askAnassRef.current = askAnass;
  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;

  // Reusable scratch vectors
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const moveVec = useRef(new THREE.Vector3());
  const camLookVec = useRef(new THREE.Vector3());
  const toItemVec = useRef(new THREE.Vector3());
  const frameNormalVec = useRef(new THREE.Vector3());
  const eulerObj = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      keysRef.current[e.code] = true;

      if (!hasEnteredRef.current || activeModalRef.current) return;

      if (e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        interactRef.current();
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        toggleCameraRef.current();
      } else if (e.code === 'KeyG') {
        e.preventDefault();
        askAnassRef.current(activeRoomRef.current.id, true);
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        toggleHandsRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
      draggingRef.current = false;
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === gl.domElement;
      setIsPointerLocked(locked);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!hasEnteredRef.current || activeModalRef.current) return;

      const minPitch = cameraModeRef.current === 'third' ? -0.68 : -1.22;
      const maxPitch = cameraModeRef.current === 'third' ? 0.52 : 1.22;

      if (document.pointerLockElement === gl.domElement) {
        if (Math.abs(e.movementX) > 180 || Math.abs(e.movementY) > 180) return;
        yawRef.current -= e.movementX * 0.0021;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current - e.movementY * 0.0019,
          minPitch,
          maxPitch
        );
      } else if (draggingRef.current) {
        const dx = e.clientX - lastPointerRef.current.x;
        const dy = e.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
        yawRef.current -= dx * 0.0042;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0036, minPitch, maxPitch);
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!hasEnteredRef.current || activeModalRef.current) return;
      if (e.target !== gl.domElement) return;

      if (document.pointerLockElement === gl.domElement) {
        if (e.button === 0) {
          interactRef.current();
        }
        return;
      }

      if (e.button === 0 || e.button === 2) {
        draggingRef.current = true;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [gl.domElement, setIsPointerLocked]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const body = bodyRef.current;
    if (!body) return;

    // 1. Handle room teleport cleanly
    if (teleportRequestRef.current) {
      const req = teleportRequestRef.current;
      body.setTranslation({ x: req.x, y: req.y, z: req.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      yawRef.current = req.yaw;
      pitchRef.current = cameraMode === 'third' ? -0.12 : 0;
      mariamFacingRef.current = req.yaw + Math.PI;
      teleportRequestRef.current = null;
    }

    // 2. Apply mobile touch look deltas
    if (isMobileControls && hasEntered && !activeModal) {
      const mob = mobileInputRef.current;
      if (mob.lookDeltaX !== 0 || mob.lookDeltaY !== 0) {
        const minPitch = cameraMode === 'third' ? -0.68 : -1.22;
        const maxPitch = cameraMode === 'third' ? 0.52 : 1.22;
        yawRef.current -= mob.lookDeltaX * 0.0052;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current - mob.lookDeltaY * 0.0045,
          minPitch,
          maxPitch
        );
        mob.lookDeltaX = 0;
        mob.lookDeltaY = 0;
      }
    }

    // 3. Horizontal movement for Mariam
    const canMove = hasEntered && !activeModal;
    let inputForward = 0;
    let inputRight = 0;
    let sprinting = false;

    if (canMove) {
      const k = keysRef.current;
      if (k['KeyW'] || k['ArrowUp']) inputForward += 1;
      if (k['KeyS'] || k['ArrowDown']) inputForward -= 1;
      if (k['KeyD'] || k['ArrowRight']) inputRight += 1;
      if (k['KeyA'] || k['ArrowLeft']) inputRight -= 1;
      if (k['ShiftLeft'] || k['ShiftRight']) sprinting = true;

      if (isMobileControls) {
        const mob = mobileInputRef.current;
        if (Math.abs(mob.moveY) > 0.05) inputForward += mob.moveY;
        if (Math.abs(mob.moveX) > 0.05) inputRight += mob.moveX;
        if (mob.sprint) sprinting = true;
      }
    }

    forwardVec.current.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    rightVec.current.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));

    moveVec.current.set(0, 0, 0);
    moveVec.current.addScaledVector(forwardVec.current, inputForward);
    moveVec.current.addScaledVector(rightVec.current, inputRight);

    const speed = sprinting ? SPRINT_SPEED : WALK_SPEED;
    const isMoving = moveVec.current.lengthSq() > 0.001;
    if (isMoving) {
      moveVec.current.normalize().multiplyScalar(speed);
    }

    const currentVel = body.linvel();
    const lerpFactor = Math.min(1, delta * 14);
    const nextVx = THREE.MathUtils.lerp(currentVel.x, moveVec.current.x, lerpFactor);
    const nextVz = THREE.MathUtils.lerp(currentVel.z, moveVec.current.z, lerpFactor);
    body.setLinvel({ x: nextVx, y: currentVel.y, z: nextVz }, true);

    const pos = body.translation();
    if (pos.y < -3) {
      body.setTranslation({ x: 0, y: 1.0, z: 3.2 }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    const horizontalSpeed = Math.hypot(nextVx, nextVz);
    let bobOffset = 0;
    if (canMove && horizontalSpeed > 0.35) {
      bobPhaseRef.current += delta * (sprinting ? 10.5 : 7.4);
      bobOffset = Math.sin(bobPhaseRef.current) * 0.022;
      const side = Math.cos(bobPhaseRef.current) >= 0 ? 1 : -1;
      if (side !== lastStepSideRef.current) {
        lastStepSideRef.current = side;
        audioEngine.playFootstep();
      }
      mariamFacingRef.current = Math.atan2(nextVx, nextVz);
    } else {
      bobPhaseRef.current = 0;
      if (cameraMode === 'first') {
        mariamFacingRef.current = yawRef.current + Math.PI;
      }
    }

    // 4. Camera positioning (Wall-Clamped Third-Person OR First-Person)
    const eyeY = pos.y + 0.72;
    let activeCamDist = 0;

    if (cameraMode === 'third') {
      const focusX = pos.x;
      const focusY = pos.y + 0.68;
      const focusZ = pos.z;

      const cosP = Math.cos(pitchRef.current);
      const offsetX = Math.sin(yawRef.current) * cosP * THIRD_PERSON_DIST;
      const offsetY = -Math.sin(pitchRef.current) * THIRD_PERSON_DIST + 0.38;
      const offsetZ = Math.cos(yawRef.current) * cosP * THIRD_PERSON_DIST;

      const safeT = computeSafeCameraFraction(
        focusX,
        focusY,
        focusZ,
        offsetX,
        offsetY,
        offsetZ,
        openDoors
      );
      const targetDist = THIRD_PERSON_DIST * safeT;
      smoothCamDistRef.current = THREE.MathUtils.lerp(
        smoothCamDistRef.current,
        targetDist,
        Math.min(1, delta * 14)
      );
      const ratio = smoothCamDistRef.current / THIRD_PERSON_DIST;
      activeCamDist = smoothCamDistRef.current;

      camera.position.set(
        focusX + offsetX * ratio,
        focusY + offsetY * ratio,
        focusZ + offsetZ * ratio
      );
      camera.lookAt(focusX, focusY + 0.14, focusZ);
    } else {
      camera.position.set(pos.x, eyeY + bobOffset, pos.z);
      eulerObj.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(eulerObj.current);
    }

    // Publish live Mariam motion state for her 3D avatar & Anass companion AI
    mariamStateRef.current.x = pos.x;
    mariamStateRef.current.y = pos.y - 0.88; // Floor height
    mariamStateRef.current.z = pos.z;
    mariamStateRef.current.facingYaw = mariamFacingRef.current;
    mariamStateRef.current.speed = horizontalSpeed;
    mariamStateRef.current.cameraDistance = activeCamDist;

    playerPosRef.current = { x: pos.x, y: pos.y, z: pos.z, yaw: yawRef.current };

    // 5. Room detection (triggers Anass's room commentary automatically!)
    const currentRoom = detectRoom(pos.x, pos.z);
    if (currentRoom.id !== lastRoomIdRef.current) {
      lastRoomIdRef.current = currentRoom.id;
      setActiveRoom(currentRoom);
    }

    // 6. Proximity + Gaze interaction detection (measured from Mariam's body!)
    if (!canMove) {
      if (lastTargetKeyRef.current !== '') {
        lastTargetKeyRef.current = '';
        setInteractionTarget(null);
      }
      return;
    }

    camera.getWorldDirection(camLookVec.current);
    const originX = pos.x;
    const originY = pos.y + 0.65;
    const originZ = pos.z;

    let bestTarget: InteractionTarget | null = null;
    let bestScore = -Infinity;

    const minLookDot = cameraMode === 'third' ? 0.45 : 0.62;

    // Check Framed Memories
    for (const m of memories) {
      toItemVec.current.set(
        m.position[0] - originX,
        m.position[1] - originY,
        m.position[2] - originZ
      );
      const dist = toItemVec.current.length();
      if (dist > 3.7) continue;

      frameNormalVec.current.set(Math.sin(m.rotation[1]), 0, Math.cos(m.rotation[1]));
      const sideDot =
        (originX - m.position[0]) * frameNormalVec.current.x +
        (originZ - m.position[2]) * frameNormalVec.current.z;
      if (sideDot < 0.05) continue;

      const dot = toItemVec.current.normalize().dot(camLookVec.current);
      if (dot < minLookDot) continue;

      const score = dot * 2.2 - dist * 0.25;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = {
          type: 'memory',
          id: m.id,
          label: m.title,
          subtitle: m.customPhotoUrl ? 'Inspect Memory & Audio Guide' : 'Inspect or Add Your Photo',
          distance: dist,
        };
      }
    }

    // Check 3D Sculptures & Love Letter
    for (const sc of SCULPTURES) {
      const targetY = sc.kind === 'letter' ? 1.15 : 1.75;
      toItemVec.current.set(sc.position[0] - originX, targetY - originY, sc.position[2] - originZ);
      const dist = toItemVec.current.length();
      if (dist > 3.6) continue;

      const dot = toItemVec.current.normalize().dot(camLookVec.current);
      if (dot < minLookDot) continue;

      const score = dot * 2.2 - dist * 0.25;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = {
          type: 'sculpture',
          id: sc.id,
          label: sc.title,
          subtitle: sc.kind === 'letter' ? 'Read & Edit Anass’s Love Letter' : 'Inspect 3D Sculpture & Audio Guide',
          distance: dist,
        };
      }
    }

    // Check Interactive Doors
    for (const d of DOORS) {
      toItemVec.current.set(d.position[0] - originX, 1.5 - originY, d.position[2] - originZ);
      const dist = toItemVec.current.length();
      if (dist > 3.3) continue;

      const dot = toItemVec.current.normalize().dot(camLookVec.current);
      if (dot < minLookDot - 0.05) continue;

      const isOpen = Boolean(openDoors[d.id]);
      const score = dot * 2.1 - dist * 0.22;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = {
          type: 'door',
          id: d.id,
          label: d.label,
          subtitle: isOpen ? 'Close Gallery Doors' : 'Open Gallery Doors',
          isOpen,
          distance: dist,
        };
      }
    }

    // Check Anass (Personal Guide Companion)
    const anass = anassStateRef.current;
    toItemVec.current.set(anass.x - originX, 1.45 - originY, anass.z - originZ);
    const anassDist = toItemVec.current.length();
    if (anassDist < 3.0) {
      const dot = toItemVec.current.normalize().dot(camLookVec.current);
      if (dot > 0.72) {
        const score = dot * 1.9 - anassDist * 0.24;
        if (score > bestScore) {
          bestScore = score;
          bestTarget = {
            type: 'guide',
            id: 'anass',
            label: 'Talk to Anass',
            subtitle: 'Hear Your Guide’s Commentary',
            distance: anassDist,
          };
        }
      }
    }

    const nextKey = bestTarget
      ? `${bestTarget.type}:${bestTarget.id}:${bestTarget.type === 'door' ? bestTarget.isOpen : ''}`
      : '';
    if (nextKey !== lastTargetKeyRef.current) {
      lastTargetKeyRef.current = nextKey;
      setInteractionTarget(bestTarget);
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      mass={1}
      type="dynamic"
      position={[0, 1.0, 3.2]}
      enabledRotations={[false, false, false]}
      linearDamping={0.4}
    >
      <CapsuleCollider args={[0.52, 0.36]} friction={0} />
    </RigidBody>
  );
};
