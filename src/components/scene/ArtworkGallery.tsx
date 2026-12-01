import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useMuseum } from '../../state/MuseumContext';
import { MemoryExhibit } from '../../types/museum';
import {
  createFittedPhotoTexture,
  createLightWashTexture,
  createPlaceholderArtTexture,
  createPlaqueTexture,
} from '../../utils/proceduralTextures';

interface FramedArtworkProps {
  memory: MemoryExhibit;
  isHighlighted: boolean;
  washTexture: THREE.Texture;
  frameGoldMat: THREE.Material;
  frameWoodMat: THREE.Material;
  matBoardMat: THREE.Material;
  plaqueMat: THREE.Material;
  onSelect: () => void;
}

const FramedArtwork: React.FC<FramedArtworkProps> = ({
  memory,
  isHighlighted,
  washTexture,
  frameGoldMat,
  frameWoodMat,
  matBoardMat,
  plaqueMat,
  onSelect,
}) => {
  const [width, height] = memory.size;
  const photoSource = memory.customPhotoUrl || memory.staticPhotoUrl;

  const placeholderTex = useMemo(
    () => createPlaceholderArtTexture(memory),
    [memory.id, memory.title, memory.palette, memory.motif, width, height]
  );

  const plaqueTex = useMemo(
    () => createPlaqueTexture(memory.title, memory.date, 'dark'),
    [memory.title, memory.date]
  );

  const [photoTex, setPhotoTex] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    return () => {
      placeholderTex.dispose();
    };
  }, [placeholderTex]);

  useEffect(() => {
    return () => {
      plaqueTex.dispose();
    };
  }, [plaqueTex]);

  useEffect(() => {
    let active = true;
    let created: THREE.CanvasTexture | null = null;
    if (!photoSource) {
      setPhotoTex(null);
      return;
    }
    createFittedPhotoTexture(photoSource, width, height)
      .then((tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        created = tex;
        setPhotoTex(tex);
      })
      .catch(() => {
        if (active) setPhotoTex(null);
      });

    return () => {
      active = false;
      if (created) created.dispose();
    };
  }, [photoSource, width, height]);

  const activeTexture = photoTex ?? placeholderTex;
  const matPad = 0.085;
  const outerW = width + matPad * 2;
  const outerH = height + matPad * 2;
  const border = 0.058;

  return (
    <group
      position={memory.position}
      rotation={memory.rotation}
      onClick={(e) => {
        if (document.pointerLockElement) return;
        if (e.distance > 6.5) return;
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Subtle wall gallery spotlight light-wash decal behind & above frame */}
      <mesh position={[0, 0.22, -0.008]}>
        <planeGeometry args={[outerW * 1.95, outerH * 1.85]} />
        <meshBasicMaterial
          map={washTexture}
          transparent
          opacity={isHighlighted ? 0.82 : 0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Outer dark walnut shadow-box backing */}
      <mesh position={[0, 0, 0.012]} material={frameWoodMat} castShadow receiveShadow>
        <boxGeometry args={[outerW + border * 2, outerH + border * 2, 0.045]} />
      </mesh>

      {/* Brushed champagne gold outer frame rails */}
      {/* Top rail */}
      <mesh position={[0, outerH / 2 + border / 2, 0.042]} material={frameGoldMat} castShadow>
        <boxGeometry args={[outerW + border * 2 + 0.01, border, 0.048]} />
      </mesh>
      {/* Bottom rail */}
      <mesh position={[0, -(outerH / 2 + border / 2), 0.042]} material={frameGoldMat} castShadow>
        <boxGeometry args={[outerW + border * 2 + 0.01, border, 0.048]} />
      </mesh>
      {/* Left rail */}
      <mesh position={[-(outerW / 2 + border / 2), 0, 0.042]} material={frameGoldMat} castShadow>
        <boxGeometry args={[border, outerH, 0.048]} />
      </mesh>
      {/* Right rail */}
      <mesh position={[outerW / 2 + border / 2, 0, 0.042]} material={frameGoldMat} castShadow>
        <boxGeometry args={[border, outerH, 0.048]} />
      </mesh>

      {/* Archival cream passe-partout mat board */}
      <mesh position={[0, 0, 0.036]} material={matBoardMat}>
        <planeGeometry args={[outerW, outerH]} />
      </mesh>

      {/* Artwork / Personal Photo Canvas */}
      <mesh position={[0, 0, 0.041]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={activeTexture}
          roughness={0.34}
          metalness={0.02}
          emissive="#ffffff"
          emissiveMap={activeTexture}
          emissiveIntensity={isHighlighted ? 0.22 : 0.08}
        />
      </mesh>

      {/* Highlight golden outline pulse when player looks closely */}
      {isHighlighted && (
        <mesh position={[0, 0, 0.068]}>
          <ringGeometry args={[Math.min(outerW, outerH) * 0.01, Math.min(outerW, outerH) * 0.011, 4]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
      {isHighlighted && (
        <group position={[0, 0, 0.067]}>
          <mesh position={[0, outerH / 2 + border + 0.012, 0]}>
            <boxGeometry args={[outerW + border * 2 + 0.04, 0.016, 0.01]} />
            <meshStandardMaterial color="#ffe5a3" emissive="#ffd166" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          <mesh position={[0, -(outerH / 2 + border + 0.012), 0]}>
            <boxGeometry args={[outerW + border * 2 + 0.04, 0.016, 0.01]} />
            <meshStandardMaterial color="#ffe5a3" emissive="#ffd166" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Museum Brass Picture Light Fixture Above Frame */}
      <group position={[0, outerH / 2 + border + 0.14, 0.02]}>
        {/* Mounting stem */}
        <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]} material={frameGoldMat}>
          <cylinderGeometry args={[0.014, 0.014, 0.18, 8]} />
        </mesh>
        {/* Brass hood bar */}
        <mesh position={[0, 0, 0.19]} rotation={[0, 0, Math.PI / 2]} material={frameGoldMat}>
          <cylinderGeometry args={[0.024, 0.024, Math.min(0.65, width * 0.48), 10]} />
        </mesh>
        {/* Warm emissive bulb strip */}
        <mesh position={[0, -0.016, 0.19]}>
          <boxGeometry args={[Math.min(0.58, width * 0.42), 0.012, 0.02]} />
          <meshStandardMaterial
            color="#fff6db"
            emissive="#ffd68a"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Engraved Museum Nameplate Underneath */}
      <group position={[0, -(outerH / 2 + border + 0.16), 0.015]}>
        <mesh material={plaqueMat}>
          <boxGeometry args={[Math.min(0.66, width * 0.56), 0.16, 0.014]} />
        </mesh>
        <mesh position={[0, 0, 0.009]}>
          <planeGeometry args={[Math.min(0.64, width * 0.54), 0.15]} />
          <meshStandardMaterial map={plaqueTex} roughness={0.42} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
};

export const ArtworkGallery: React.FC = () => {
  const { memories, interactionTarget, setActiveModal } = useMuseum();

  const shared = useMemo(() => {
    const washTexture = createLightWashTexture();
    const frameGoldMat = new THREE.MeshStandardMaterial({
      color: '#cfa968',
      roughness: 0.28,
      metalness: 0.85,
    });
    const frameWoodMat = new THREE.MeshStandardMaterial({
      color: '#2e1f16',
      roughness: 0.55,
      metalness: 0.08,
    });
    const matBoardMat = new THREE.MeshStandardMaterial({
      color: '#f5efe6',
      roughness: 0.92,
    });
    const plaqueMat = new THREE.MeshStandardMaterial({
      color: '#221914',
      roughness: 0.42,
      metalness: 0.35,
    });
    return { washTexture, frameGoldMat, frameWoodMat, matBoardMat, plaqueMat };
  }, []);

  return (
    <group>
      {memories.map((memory) => (
        <FramedArtwork
          key={memory.id}
          memory={memory}
          isHighlighted={interactionTarget?.type === 'memory' && interactionTarget.id === memory.id}
          washTexture={shared.washTexture}
          frameGoldMat={shared.frameGoldMat}
          frameWoodMat={shared.frameWoodMat}
          matBoardMat={shared.matBoardMat}
          plaqueMat={shared.plaqueMat}
          onSelect={() => setActiveModal({ type: 'memory', id: memory.id })}
        />
      ))}
    </group>
  );
};
