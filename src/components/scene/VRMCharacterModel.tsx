import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  VRM,
  VRMExpressionPresetName,
  VRMHumanBoneName,
  VRMLoaderPlugin,
  VRMUtils,
} from '@pixiv/three-vrm';
import { easing } from 'maath';

export interface VRMMotionInput {
  speed: number;
  talking: boolean;
  holdingHands: boolean;
  isMariam: boolean;
  headYaw: number;
  headPitch: number;
}

/**
 * Loads any VRM 0.x or VRM 1.0 humanoid 3D character (.vrm from VRoid Studio, BOOTH, etc.),
 * normalizes its height/grounding, runs real SpringBone cloth/hijab/hair physics,
 * animates humanoid walk/idle/presenting/hold-hands bones procedurally (even with zero Mixamo clips!),
 * and drives facial expressions (blinking, warm smile, and lip-sync when speaking).
 */
export const VRMCharacterModel: React.FC<{
  url: string;
  targetHeight: number;
  motionRef: React.MutableRefObject<VRMMotionInput>;
  fallback: React.ReactNode;
}> = ({ url, targetHeight, motionRef, fallback }) => {
  const [vrmState, setVrmState] = useState<{
    vrm: VRM;
    scale: number;
    yOffset: number;
  } | null>(null);
  const [failed, setFailed] = useState(false);

  const walkPhaseRef = useRef(0);
  const nextBlinkRef = useRef(2.8);
  const blinkEndRef = useRef(0);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setVrmState(null);

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      url,
      (gltf) => {
        if (!active) return;
        const vrm = gltf.userData.vrm as VRM | undefined;
        if (!vrm) {
          setFailed(true);
          return;
        }

        // Handle VRM 0.x orientation cleanly so both 0.x and 1.0 face +Z
        VRMUtils.rotateVRM0(vrm);
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.combineSkeletons(gltf.scene);

        vrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        const box = new THREE.Box3().setFromObject(vrm.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.05 ? targetHeight / size.y : 1;
        const yOffset = -box.min.y * scale;

        setVrmState({ vrm, scale, yOffset });
      },
      undefined,
      () => {
        if (active) setFailed(true);
      }
    );

    return () => {
      active = false;
    };
  }, [url, targetHeight]);

  useFrame((state, rawDelta) => {
    if (!vrmState) return;
    const delta = Math.min(rawDelta, 0.05);
    const { vrm } = vrmState;
    const m = motionRef.current;
    const t = state.clock.elapsedTime;

    const movingFactor = THREE.MathUtils.clamp(m.speed / 3.2, 0, 1.35);
    const isWalking = movingFactor > 0.05;
    const wAmp = Math.min(1, movingFactor);
    if (isWalking) {
      walkPhaseRef.current += delta * (6.4 + movingFactor * 2.4);
    }
    const phase = walkPhaseRef.current;

    const h = vrm.humanoid;
    const bone = (name: VRMHumanBoneName) => h?.getNormalizedBoneNode(name);

    // Legs (natural walk stride & knee bend)
    const lUpperLeg = bone(VRMHumanBoneName.LeftUpperLeg);
    const lLowerLeg = bone(VRMHumanBoneName.LeftLowerLeg);
    const rUpperLeg = bone(VRMHumanBoneName.RightUpperLeg);
    const rLowerLeg = bone(VRMHumanBoneName.RightLowerLeg);

    if (lUpperLeg) easing.damp(lUpperLeg.rotation, 'x', isWalking ? -Math.sin(phase) * 0.42 * wAmp : 0, 0.12, delta);
    if (rUpperLeg) easing.damp(rUpperLeg.rotation, 'x', isWalking ? Math.sin(phase) * 0.42 * wAmp : 0, 0.12, delta);
    if (lLowerLeg) easing.damp(lLowerLeg.rotation, 'x', isWalking ? -Math.max(0, -Math.cos(phase)) * 0.55 * wAmp : 0, 0.12, delta);
    if (rLowerLeg) easing.damp(rLowerLeg.rotation, 'x', isWalking ? -Math.max(0, Math.cos(phase)) * 0.55 * wAmp : 0, 0.12, delta);

    // Spine breathing & subtle walk sway
    const spine = bone(VRMHumanBoneName.Spine);
    const chest = bone(VRMHumanBoneName.Chest);
    if (spine) {
      easing.damp(spine.rotation, 'y', isWalking ? Math.sin(phase) * 0.08 * wAmp : 0, 0.14, delta);
      easing.damp(spine.rotation, 'x', Math.sin(t * 1.8) * 0.015, 0.2, delta);
    }
    if (chest) {
      easing.damp(chest.rotation, 'x', Math.sin(t * 1.8) * 0.018, 0.2, delta);
    }

    // Arms (bring out of T-pose into natural relaxed museum posture + walk + hold hands + presenting!)
    const lUpperArm = bone(VRMHumanBoneName.LeftUpperArm);
    const lLowerArm = bone(VRMHumanBoneName.LeftLowerArm);
    const rUpperArm = bone(VRMHumanBoneName.RightUpperArm);
    const rLowerArm = bone(VRMHumanBoneName.RightLowerArm);

    const holdLeft = m.holdingHands && !m.isMariam;
    const holdRight = m.holdingHands && m.isMariam;
    const presentRight = !m.isMariam && m.talking && !isWalking;

    if (lUpperArm) {
      const targetZ = holdLeft ? 0.92 : 1.24;
      const targetX = holdLeft ? 0.24 : isWalking ? Math.sin(phase) * 0.32 * wAmp : 0.04;
      easing.damp(lUpperArm.rotation, 'z', targetZ, 0.14, delta);
      easing.damp(lUpperArm.rotation, 'x', targetX, 0.14, delta);
    }
    if (lLowerArm) {
      const targetY = holdLeft ? 0.28 : 0.18 + (isWalking ? Math.max(0, Math.sin(phase)) * 0.22 * wAmp : 0);
      easing.damp(lLowerArm.rotation, 'y', targetY, 0.14, delta);
    }

    if (rUpperArm) {
      const targetZ = holdRight ? -0.92 : presentRight ? -0.78 : -1.24;
      const targetX = holdRight
        ? 0.24
        : presentRight
        ? 0.45 + Math.sin(t * 2.2) * 0.08
        : isWalking
        ? -Math.sin(phase) * 0.32 * wAmp
        : 0.04;
      easing.damp(rUpperArm.rotation, 'z', targetZ, 0.14, delta);
      easing.damp(rUpperArm.rotation, 'x', targetX, 0.14, delta);
    }
    if (rLowerArm) {
      const targetY = holdRight
        ? -0.28
        : presentRight
        ? -0.62 + Math.sin(t * 2.6) * 0.08
        : -0.18 - (isWalking ? Math.max(0, -Math.sin(phase)) * 0.22 * wAmp : 0);
      easing.damp(rLowerArm.rotation, 'y', targetY, 0.14, delta);
    }

    // Head tracking
    const head = bone(VRMHumanBoneName.Head);
    if (head) {
      easing.damp(head.rotation, 'y', THREE.MathUtils.clamp(m.headYaw, -0.6, 0.6), 0.18, delta);
      easing.damp(head.rotation, 'x', THREE.MathUtils.clamp(m.headPitch, -0.25, 0.25), 0.18, delta);
    }

    // Facial expressions: warm smile, automatic blinking, and subtle lip-sync while Anass speaks!
    const em = vrm.expressionManager;
    if (em) {
      em.setValue(VRMExpressionPresetName.Happy, 0.26);

      if (t >= nextBlinkRef.current) {
        blinkEndRef.current = t + 0.14;
        nextBlinkRef.current = t + 2.8 + Math.random() * 2.6;
      }
      em.setValue(VRMExpressionPresetName.Blink, t < blinkEndRef.current ? 1 : 0);

      if (m.talking) {
        const talkWave = Math.max(0, Math.sin(t * 11) * 0.35 + Math.sin(t * 17) * 0.2);
        em.setValue(VRMExpressionPresetName.Aa, talkWave);
      } else {
        em.setValue(VRMExpressionPresetName.Aa, 0);
      }
    }

    // Step SpringBone cloth/hijab/hair physics & blendshapes
    vrm.update(delta);
  });

  if (failed || !vrmState) {
    return <>{fallback}</>;
  }

  return (
    <group scale={vrmState.scale} position={[0, vrmState.yOffset, 0]}>
      <primitive object={vrmState.vrm.scene} />
    </group>
  );
};
