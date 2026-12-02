import React, { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Sky, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Physics } from '@react-three/rapier';
import { useMuseum } from '../../state/MuseumContext';
import { LightingMood } from '../../types/museum';
import { Architecture } from './Architecture';
import { ArtworkGallery } from './ArtworkGallery';
import { Characters } from './Characters';
import { InteractiveDoors } from './InteractiveDoors';
import { PlayerController } from './PlayerController';
import { Sculptures } from './Sculptures';

const MOOD_PRESETS: Record<
  LightingMood,
  {
    bg: string;
    fog: string;
    ambientColor: string;
    ambientIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    roomLightColor: string;
    roomLightIntensity: number;
    conservatoryColor: string;
    conservatoryIntensity: number;
    showStars: boolean;
  }
> = {
  golden: {
    bg: '#1c1512',
    fog: '#241b16',
    ambientColor: '#ffecd2',
    ambientIntensity: 0.45,
    hemiSky: '#ffe3ba',
    hemiGround: '#59412e',
    hemiIntensity: 0.58,
    sunColor: '#ffd294',
    sunIntensity: 1.55,
    sunPos: [10, 18, 6],
    roomLightColor: '#ffdda8',
    roomLightIntensity: 14,
    conservatoryColor: '#ffd08e',
    conservatoryIntensity: 16,
    showStars: false,
  },
  candlelight: {
    bg: '#090c18',
    fog: '#111524',
    ambientColor: '#a6b2d4',
    ambientIntensity: 0.26,
    hemiSky: '#3b4a78',
    hemiGround: '#3d281b',
    hemiIntensity: 0.36,
    sunColor: '#9fb4e8',
    sunIntensity: 0.55,
    sunPos: [-8, 16, -6],
    roomLightColor: '#ffbe73',
    roomLightIntensity: 17,
    conservatoryColor: '#ffba66',
    conservatoryIntensity: 20,
    showStars: true,
  },
  daylight: {
    bg: '#bfd6e8',
    fog: '#dcd6cc',
    ambientColor: '#fffaf2',
    ambientIntensity: 0.62,
    hemiSky: '#e8f3ff',
    hemiGround: '#7a634b',
    hemiIntensity: 0.72,
    sunColor: '#fff6e3',
    sunIntensity: 1.85,
    sunPos: [12, 24, 10],
    roomLightColor: '#fff2db',
    roomLightIntensity: 12,
    conservatoryColor: '#fff4de',
    conservatoryIntensity: 14,
    showStars: false,
  },
};

const LightingRig: React.FC = () => {
  const { lightingMood } = useMuseum();
  const m = MOOD_PRESETS[lightingMood];

  return (
    <>
      <color attach="background" args={[m.bg]} />
      <fog attach="fog" args={[m.fog, 22, 54]} />

      {lightingMood === 'golden' && (
        <Sky
          distance={4500}
          sunPosition={[14, 4, -18]}
          inclination={0.48}
          azimuth={0.25}
          turbidity={8}
          rayleigh={2.2}
        />
      )}
      {lightingMood === 'daylight' && (
        <Sky
          distance={4500}
          sunPosition={[15, 22, 10]}
          turbidity={4}
          rayleigh={1.1}
        />
      )}
      {m.showStars && <Stars radius={80} depth={40} count={2200} factor={3.2} saturation={0.4} fade speed={0.5} />}

      {/* Offline procedural gallery IBL for realistic fabric sheen, gold & skin reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={lightingMood === 'candlelight' ? 1.3 : 2.1}
          color={lightingMood === 'candlelight' ? '#ffd08f' : '#fff2db'}
          scale={[16, 10, 1]}
          position={[0, 8, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#ffe0ad"
          scale={8}
          position={[10, 4, 8]}
          target={[0, 1.5, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.85}
          color={lightingMood === 'candlelight' ? '#7089c7' : '#f2dfc4'}
          scale={[14, 5, 1]}
          position={[-12, 3, -6]}
          rotation={[0, Math.PI / 2, 0]}
        />
      </Environment>

      <ambientLight color={m.ambientColor} intensity={m.ambientIntensity} />
      <hemisphereLight args={[m.hemiSky, m.hemiGround, m.hemiIntensity]} />

      {/* Main directional sunlight casting crisp shadows through the skylights */}
      <directionalLight
        position={m.sunPos}
        color={m.sunColor}
        intensity={m.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={55}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />

      {/* Four warm gallery fill lights (1 per room, non-shadow for 60fps smoothness) */}
      <pointLight
        position={[0, 3.85, 0]}
        color={m.roomLightColor}
        intensity={m.roomLightIntensity}
        distance={16}
        decay={1.6}
      />
      <pointLight
        position={[-13, 3.85, 0]}
        color={m.roomLightColor}
        intensity={m.roomLightIntensity}
        distance={15}
        decay={1.6}
      />
      <pointLight
        position={[13, 3.85, 0]}
        color={lightingMood === 'candlelight' ? '#ffc985' : m.roomLightColor}
        intensity={m.roomLightIntensity}
        distance={15}
        decay={1.6}
      />
      <pointLight
        position={[0, 4.1, -11.5]}
        color={m.conservatoryColor}
        intensity={m.conservatoryIntensity}
        distance={16}
        decay={1.5}
      />

      {/* Gentle floating golden light motes in Atrium & Conservatory */}
      <Sparkles
        position={[0, 2.3, 0]}
        scale={[10, 3.4, 9]}
        count={42}
        size={2.2}
        speed={0.22}
        opacity={0.42}
        color="#ffe2a3"
      />
      <Sparkles
        position={[0, 2.5, -11.5]}
        scale={[11, 3.8, 9]}
        count={56}
        size={2.6}
        speed={0.26}
        opacity={0.55}
        color="#ffda8e"
      />
    </>
  );
};

const CinematicPostEffects: React.FC = () => {
  const { cinematicPost, lightingMood } = useMuseum();
  if (!cinematicPost) return null;

  return (
    <EffectComposer multisampling={0}>
      <SMAA />
      <Bloom
        mipmapBlur
        luminanceThreshold={lightingMood === 'candlelight' ? 0.92 : 1.08}
        intensity={lightingMood === 'candlelight' ? 0.55 : 0.36}
        radius={0.62}
      />
      <Vignette eskil={false} offset={0.28} darkness={0.38} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};

export const MuseumScene: React.FC = () => {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 62, near: 0.1, far: 140, position: [0, 1.74, 4.3] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <LightingRig />
        <Suspense fallback={null}>
          <Physics gravity={[0, -18, 0]}>
            <Architecture />
            <InteractiveDoors />
            <ArtworkGallery />
            <Sculptures />
            <Characters />
            <PlayerController />
          </Physics>
        </Suspense>
        <CinematicPostEffects />
      </Canvas>
    </div>
  );
};
