import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { SCULPTURES } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import { createMarbleTexture, createPlaqueTexture } from '../../utils/proceduralTextures';

const MarblePedestal: React.FC<{
  marbleMat: THREE.Material;
  brassMat: THREE.Material;
  title: string;
  highlighted: boolean;
  height?: number;
  width?: number;
}> = ({ marbleMat, brassMat, title, highlighted, height = 1.05, width = 1.05 }) => {
  const plaqueTex = useMemo(() => createPlaqueTexture(title, '3D Centerpiece', 'dark'), [title]);
  useEffect(() => () => plaqueTex.dispose(), [plaqueTex]);

  return (
    <group>
      {/* Stepped plinth base */}
      <mesh position={[0, 0.07, 0]} material={marbleMat} castShadow receiveShadow>
        <boxGeometry args={[width + 0.24, 0.14, width + 0.24]} />
      </mesh>
      {/* Main column */}
      <mesh position={[0, height / 2 + 0.07, 0]} material={marbleMat} castShadow receiveShadow>
        <boxGeometry args={[width, height - 0.14, width]} />
      </mesh>
      {/* Top brass trim rim */}
      <mesh position={[0, height + 0.02, 0]} material={brassMat}>
        <boxGeometry args={[width + 0.08, 0.05, width + 0.08]} />
      </mesh>
      {/* Subtle glowing indicator ring when highlighted */}
      {highlighted && (
        <mesh position={[0, height + 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[width * 0.45, width * 0.52, 32]} />
          <meshStandardMaterial
            color="#ffe3a0"
            emissive="#ffca66"
            emissiveIntensity={2.2}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {/* Front brass title plaque */}
      <group position={[0, height * 0.58, width / 2 + 0.015]}>
        <mesh>
          <boxGeometry args={[0.62, 0.16, 0.015]} />
          <meshStandardMaterial color="#1f1814" roughness={0.4} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[0.6, 0.15]} />
          <meshStandardMaterial map={plaqueTex} roughness={0.4} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
};

const IntertwinedSculpture: React.FC<{ brassMat: THREE.Material; roseGoldMat: THREE.Material }> = ({
  brassMat,
  roseGoldMat,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.34;
    }
    if (coreRef.current) {
      const t = state.clock.elapsedTime;
      coreRef.current.position.y = 1.92 + Math.sin(t * 1.6) * 0.05;
    }
  });

  return (
    <group>
      {/* Sculpture stem */}
      <mesh position={[0, 1.24, 0]} material={brassMat} castShadow>
        <cylinderGeometry args={[0.06, 0.14, 0.36, 16]} />
      </mesh>
      <group ref={groupRef} position={[0, 1.92, 0]}>
        {/* Sculptural interlocking golden torus knot */}
        <mesh material={brassMat} castShadow>
          <torusKnotGeometry args={[0.42, 0.065, 140, 20, 2, 3]} />
        </mesh>
        {/* Counter-tilted rose gold infinity ring */}
        <mesh rotation={[Math.PI / 3, 0.4, 0]} material={roseGoldMat} castShadow>
          <torusGeometry args={[0.62, 0.022, 16, 72]} />
        </mesh>
        <mesh rotation={[-Math.PI / 3, -0.4, 0]} material={brassMat} castShadow>
          <torusGeometry args={[0.62, 0.022, 16, 72]} />
        </mesh>
      </group>
      {/* Floating warm pearl core */}
      <mesh ref={coreRef} position={[0, 1.92, 0]}>
        <sphereGeometry args={[0.11, 20, 20]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive="#ffca73"
          emissiveIntensity={1.6}
          roughness={0.15}
        />
      </mesh>
    </group>
  );
};

const ArmillaryGlobeSculpture: React.FC<{ brassMat: THREE.Material; roseGoldMat: THREE.Material }> = ({
  brassMat,
  roseGoldMat,
}) => {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerGroupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (outerRingRef.current) outerRingRef.current.rotation.y += delta * 0.25;
    if (innerGroupRef.current) {
      innerGroupRef.current.rotation.y -= delta * 0.42;
      innerGroupRef.current.rotation.z += delta * 0.14;
    }
  });

  return (
    <group>
      <mesh position={[0, 1.2, 0]} material={brassMat} castShadow>
        <cylinderGeometry args={[0.05, 0.12, 0.3, 16]} />
      </mesh>
      <group position={[0, 1.9, 0]}>
        {/* Outer meridian ring */}
        <mesh ref={outerRingRef} material={brassMat} castShadow>
          <torusGeometry args={[0.62, 0.026, 14, 64]} />
        </mesh>
        {/* Inner tilting equatorial & ecliptic rings + translucent crystal globe */}
        <group ref={innerGroupRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={roseGoldMat} castShadow>
            <torusGeometry args={[0.5, 0.022, 14, 64]} />
          </mesh>
          <mesh rotation={[0.41, 0, 0.35]} material={brassMat} castShadow>
            <torusGeometry args={[0.42, 0.018, 12, 48]} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.28, 24, 24]} />
            <meshPhysicalMaterial
              color="#78a6b8"
              roughness={0.15}
              metalness={0.2}
              clearcoat={0.9}
            />
          </mesh>
          {/* Golden latitude wireframe */}
          <mesh>
            <sphereGeometry args={[0.295, 14, 10]} />
            <meshStandardMaterial color="#e6c47e" wireframe metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

const ConstellationOrrerySculpture: React.FC<{ brassMat: THREE.Material }> = ({ brassMat }) => {
  const orbitARef = useRef<THREE.Group>(null);
  const orbitBRef = useRef<THREE.Group>(null);
  const orbitCRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (orbitARef.current) orbitARef.current.rotation.y += delta * 0.45;
    if (orbitBRef.current) orbitBRef.current.rotation.y -= delta * 0.3;
    if (orbitCRef.current) orbitCRef.current.rotation.y += delta * 0.22;
  });

  return (
    <group>
      <mesh position={[0, 1.24, 0]} material={brassMat} castShadow>
        <cylinderGeometry args={[0.04, 0.11, 0.36, 16]} />
      </mesh>
      <group position={[0, 1.88, 0]}>
        {/* Radiant central golden sun/star */}
        <mesh>
          <sphereGeometry args={[0.14, 20, 20]} />
          <meshStandardMaterial
            color="#fff6d8"
            emissive="#ffca6a"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>

        {/* Orbit 1 */}
        <group ref={orbitARef} rotation={[0.18, 0, 0.1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
            <torusGeometry args={[0.32, 0.008, 10, 48]} />
          </mesh>
          <mesh position={[0.32, 0, 0]}>
            <sphereGeometry args={[0.055, 16, 16]} />
            <meshStandardMaterial color="#f2c4ce" emissive="#e08d9f" emissiveIntensity={1.2} />
          </mesh>
        </group>

        {/* Orbit 2 */}
        <group ref={orbitBRef} rotation={[-0.22, 0.8, -0.15]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
            <torusGeometry args={[0.5, 0.009, 10, 56]} />
          </mesh>
          <mesh position={[0.5, 0, 0]}>
            <sphereGeometry args={[0.072, 16, 16]} />
            <meshStandardMaterial color="#d9e6ff" emissive="#9cb8f5" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[-0.5, 0, 0]}>
            <sphereGeometry args={[0.04, 14, 14]} />
            <meshStandardMaterial color="#ffefc8" emissive="#ffd27a" emissiveIntensity={1.5} />
          </mesh>
        </group>

        {/* Orbit 3 */}
        <group ref={orbitCRef} rotation={[0.32, 1.5, 0.22]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
            <torusGeometry args={[0.68, 0.01, 10, 64]} />
          </mesh>
          <mesh position={[0, 0, 0.68]}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshStandardMaterial color="#ffe7ba" emissive="#ffbe5c" emissiveIntensity={1.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

const LoveLetterLectern: React.FC<{
  marbleMat: THREE.Material;
  brassMat: THREE.Material;
  highlighted: boolean;
}> = ({ marbleMat, brassMat, highlighted }) => {
  const glowRef = useRef<THREE.Mesh>(null);
  const plaqueTex = useMemo(() => createPlaqueTexture('OUR LOVE LETTER', 'Press E to Read', 'dark'), []);
  useEffect(() => () => plaqueTex.dispose(), [plaqueTex]);

  useFrame((state) => {
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (highlighted ? 1.8 : 0.7) + Math.sin(state.clock.elapsedTime * 2) * 0.25;
    }
  });

  return (
    <group>
      {/* Sleek pedestal */}
      <mesh position={[0, 0.06, 0]} material={marbleMat} castShadow receiveShadow>
        <boxGeometry args={[0.85, 0.12, 0.68]} />
      </mesh>
      <mesh position={[0, 0.56, 0]} material={marbleMat} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.9, 0.42]} />
      </mesh>
      {/* Tilted brass lectern top */}
      <group position={[0, 1.08, 0]} rotation={[0.34, 0, 0]}>
        <mesh material={brassMat} castShadow>
          <boxGeometry args={[0.66, 0.04, 0.48]} />
        </mesh>
        {/* Open ivory parchment love letter */}
        <mesh position={[-0.145, 0.032, 0]} rotation={[0, 0, 0.06]}>
          <boxGeometry args={[0.27, 0.016, 0.36]} />
          <meshStandardMaterial color="#fbf3e4" roughness={0.85} />
        </mesh>
        <mesh position={[0.145, 0.032, 0]} rotation={[0, 0, -0.06]}>
          <boxGeometry args={[0.27, 0.016, 0.36]} />
          <meshStandardMaterial color="#f8eedc" roughness={0.85} />
        </mesh>
        {/* Wax heart seal */}
        <mesh ref={glowRef} position={[0.16, 0.048, 0.08]}>
          <cylinderGeometry args={[0.038, 0.04, 0.014, 16]} />
          <meshStandardMaterial
            color="#a62b38"
            emissive="#d94555"
            emissiveIntensity={0.8}
            roughness={0.35}
          />
        </mesh>
      </group>
      <mesh position={[0, 0.64, 0.22]}>
        <planeGeometry args={[0.46, 0.12]} />
        <meshStandardMaterial map={plaqueTex} roughness={0.4} />
      </mesh>
    </group>
  );
};

export const Sculptures: React.FC = () => {
  const { interactionTarget, setActiveModal } = useMuseum();

  const materials = useMemo(() => {
    const lightMarble = createMarbleTexture(false);
    const darkMarble = createMarbleTexture(true);

    return {
      marbleLight: new THREE.MeshStandardMaterial({
        map: lightMarble,
        roughness: 0.32,
        metalness: 0.05,
      }),
      marbleDark: new THREE.MeshStandardMaterial({
        map: darkMarble,
        roughness: 0.28,
        metalness: 0.08,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#ddb870',
        roughness: 0.22,
        metalness: 0.9,
      }),
      roseGold: new THREE.MeshStandardMaterial({
        color: '#dba08b',
        roughness: 0.24,
        metalness: 0.88,
      }),
    };
  }, []);

  return (
    <group>
      {SCULPTURES.map((sc) => {
        const isHighlighted =
          interactionTarget?.type === 'sculpture' && interactionTarget.id === sc.id;
        const isLetter = sc.kind === 'letter';
        const colliderHalf = isLetter ? 0.45 : 0.68;

        return (
          <RigidBody
            key={sc.id}
            type="fixed"
            colliders={false}
            position={sc.position}
          >
            <CuboidCollider args={[colliderHalf, 1.25, colliderHalf]} position={[0, 1.25, 0]} />
            <group
              onClick={(e) => {
                if (document.pointerLockElement) return;
                if (e.distance > 6.5) return;
                e.stopPropagation();
                setActiveModal({ type: 'sculpture', id: sc.id });
              }}
            >
              {sc.kind === 'intertwined' && (
                <>
                  <MarblePedestal
                    marbleMat={materials.marbleLight}
                    brassMat={materials.brass}
                    title={sc.title}
                    highlighted={isHighlighted}
                  />
                  <IntertwinedSculpture brassMat={materials.brass} roseGoldMat={materials.roseGold} />
                </>
              )}
              {sc.kind === 'globe' && (
                <>
                  <MarblePedestal
                    marbleMat={materials.marbleLight}
                    brassMat={materials.brass}
                    title={sc.title}
                    highlighted={isHighlighted}
                  />
                  <ArmillaryGlobeSculpture brassMat={materials.brass} roseGoldMat={materials.roseGold} />
                </>
              )}
              {sc.kind === 'orrery' && (
                <>
                  <MarblePedestal
                    marbleMat={materials.marbleDark}
                    brassMat={materials.brass}
                    title={sc.title}
                    highlighted={isHighlighted}
                  />
                  <ConstellationOrrerySculpture brassMat={materials.brass} />
                </>
              )}
              {sc.kind === 'letter' && (
                <LoveLetterLectern
                  marbleMat={materials.marbleLight}
                  brassMat={materials.brass}
                  highlighted={isHighlighted}
                />
              )}
            </group>
          </RigidBody>
        );
      })}
    </group>
  );
};
