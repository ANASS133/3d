import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { DOORS } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { DoorDef } from '../../types/museum';

const DoorLeaf: React.FC<{
  leafWidth: number;
  height: number;
  side: 'left' | 'right';
  style: 'walnut' | 'glass';
  woodMat: THREE.Material;
  brassMat: THREE.Material;
  glassMat: THREE.Material;
  highlighted: boolean;
}> = ({ leafWidth, height, side, style, woodMat, brassMat, glassMat, highlighted }) => {
  const dir = side === 'left' ? 1 : -1;
  const centerX = dir * (leafWidth / 2);
  const handleX = dir * (leafWidth - 0.14);

  return (
    <group>
      {style === 'walnut' ? (
        <group position={[centerX, height / 2, 0]}>
          {/* Solid dark walnut door panel */}
          <mesh material={woodMat} castShadow receiveShadow>
            <boxGeometry args={[leafWidth - 0.02, height - 0.04, 0.09]} />
          </mesh>
          {/* Recessed upper brass & frosted glass inlay */}
          <mesh position={[0, 0.45, 0]} material={glassMat}>
            <boxGeometry args={[leafWidth * 0.56, height * 0.36, 0.1]} />
          </mesh>
          {/* Decorative brass molding border */}
          <mesh position={[0, -0.58, 0]} material={brassMat}>
            <boxGeometry args={[leafWidth * 0.58, height * 0.24, 0.102]} />
          </mesh>
          <mesh position={[0, -0.58, 0]} material={woodMat}>
            <boxGeometry args={[leafWidth * 0.52, height * 0.21, 0.108]} />
          </mesh>
        </group>
      ) : (
        /* French Conservatory Bronze & Glass Double Door */
        <group position={[centerX, height / 2, 0]}>
          {/* Top, bottom, left, right bronze stiles */}
          <mesh position={[0, height / 2 - 0.07, 0]} material={woodMat} castShadow>
            <boxGeometry args={[leafWidth - 0.02, 0.12, 0.08]} />
          </mesh>
          <mesh position={[0, -height / 2 + 0.18, 0]} material={woodMat} castShadow>
            <boxGeometry args={[leafWidth - 0.02, 0.34, 0.08]} />
          </mesh>
          <mesh position={[-leafWidth / 2 + 0.06, 0, 0]} material={woodMat} castShadow>
            <boxGeometry args={[0.1, height - 0.04, 0.08]} />
          </mesh>
          <mesh position={[leafWidth / 2 - 0.06, 0, 0]} material={woodMat} castShadow>
            <boxGeometry args={[0.1, height - 0.04, 0.08]} />
          </mesh>
          {/* Cross muntins */}
          <mesh position={[0, 0.42, 0]} material={woodMat}>
            <boxGeometry args={[leafWidth - 0.14, 0.05, 0.07]} />
          </mesh>
          <mesh position={[0, -0.32, 0]} material={woodMat}>
            <boxGeometry args={[leafWidth - 0.14, 0.05, 0.07]} />
          </mesh>
          {/* Glass pane */}
          <mesh position={[0, 0.12, 0]} material={glassMat}>
            <boxGeometry args={[leafWidth - 0.18, height - 0.48, 0.03]} />
          </mesh>
        </group>
      )}

      {/* Brass vertical pull handles on both sides of the door */}
      {[-0.08, 0.08].map((zOff, i) => (
        <mesh key={i} position={[handleX, 1.18, zOff]} material={brassMat}>
          <cylinderGeometry args={[0.018, 0.018, 0.36, 10]} />
        </mesh>
      ))}

      {/* Subtle warm golden edge glow when player is aiming near door */}
      {highlighted && (
        <mesh position={[handleX, 1.18, 0]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffca66"
            emissiveIntensity={2.0}
            transparent
            opacity={0.45}
          />
        </mesh>
      )}
    </group>
  );
};

const SingleInteractiveDoor: React.FC<{
  door: DoorDef;
  isOpen: boolean;
  isHighlighted: boolean;
  onClick: () => void;
}> = ({ door, isOpen, isHighlighted, onClick }) => {
  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const openProgress = useRef(0);

  const materials = useMemo(() => {
    const woodMat = new THREE.MeshStandardMaterial({
      color: door.style === 'glass' ? '#2c241e' : '#4a3121',
      roughness: door.style === 'glass' ? 0.38 : 0.48,
      metalness: door.style === 'glass' ? 0.65 : 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#dfc07c',
      roughness: 0.24,
      metalness: 0.88,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: door.style === 'glass' ? '#e5f1f5' : '#f7ebd5',
      transparent: true,
      opacity: door.style === 'glass' ? 0.28 : 0.45,
      roughness: 0.14,
      metalness: 0.05,
    });
    return { woodMat, brassMat, glassMat };
  }, [door.style]);

  useFrame((_, delta) => {
    const target = isOpen ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(
      openProgress.current,
      target,
      Math.min(1, delta * 5.2)
    );
    const angle = openProgress.current * 1.48; // ~85 degrees smooth swing
    if (leftPivotRef.current) {
      leftPivotRef.current.rotation.y = -angle;
    }
    if (rightPivotRef.current) {
      rightPivotRef.current.rotation.y = angle;
    }
  });

  const leafWidth = door.width / 2;
  const rotY = door.axis === 'z' ? Math.PI / 2 : 0;

  return (
    <group position={door.position} rotation={[0, rotY, 0]}>
      {/* Solid Rapier collider when closed -> guarantees true wall/door collision */}
      {!isOpen && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[door.width / 2, door.height / 2, 0.14]} position={[0, door.height / 2, 0]} />
        </RigidBody>
      )}

      {/* Left hinged leaf */}
      <group
        ref={leftPivotRef}
        position={[-door.width / 2, 0, 0]}
        onClick={(e) => {
          if (document.pointerLockElement) return;
          if (e.distance > 5.5) return;
          e.stopPropagation();
          onClick();
        }}
      >
        <DoorLeaf
          leafWidth={leafWidth}
          height={door.height}
          side="left"
          style={door.style}
          woodMat={materials.woodMat}
          brassMat={materials.brassMat}
          glassMat={materials.glassMat}
          highlighted={isHighlighted}
        />
      </group>

      {/* Right hinged leaf */}
      <group
        ref={rightPivotRef}
        position={[door.width / 2, 0, 0]}
        onClick={(e) => {
          if (document.pointerLockElement) return;
          if (e.distance > 5.5) return;
          e.stopPropagation();
          onClick();
        }}
      >
        <DoorLeaf
          leafWidth={leafWidth}
          height={door.height}
          side="right"
          style={door.style}
          woodMat={materials.woodMat}
          brassMat={materials.brassMat}
          glassMat={materials.glassMat}
          highlighted={isHighlighted}
        />
      </group>
    </group>
  );
};

export const InteractiveDoors: React.FC = () => {
  const { openDoors, toggleDoor, interactionTarget } = useMuseum();

  return (
    <group>
      {DOORS.map((door) => (
        <SingleInteractiveDoor
          key={door.id}
          door={door}
          isOpen={Boolean(openDoors[door.id])}
          isHighlighted={interactionTarget?.type === 'door' && interactionTarget.id === door.id}
          onClick={() => toggleDoor(door.id)}
        />
      ))}
    </group>
  );
};
