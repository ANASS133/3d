import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { WALL_HEIGHT, WALL_THICKNESS } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';
import {
  createMarbleTexture,
  createParquetTextures,
  createPlaqueTexture,
  createPlasterTexture,
} from '../../utils/proceduralTextures';

interface WallBlockProps {
  position: [number, number, number];
  size: [number, number, number];
  material: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

const WallBlock: React.FC<WallBlockProps> = ({
  position,
  size,
  material,
  castShadow = true,
  receiveShadow = true,
}) => (
  <RigidBody type="fixed" colliders="cuboid" position={position}>
    <mesh material={material} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={size} />
    </mesh>
  </RigidBody>
);

const GalleryBench: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  woodMat: THREE.Material;
  velvetMat: THREE.Material;
  brassMat: THREE.Material;
}> = ({ position, rotationY = 0, woodMat, velvetMat, brassMat }) => (
  <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
    <CuboidCollider args={[1.05, 0.28, 0.36]} position={[0, 0.28, 0]} />
    {/* Tufted warm velvet seat cushion */}
    <mesh position={[0, 0.44, 0]} material={velvetMat} castShadow receiveShadow>
      <boxGeometry args={[2.0, 0.14, 0.64]} />
    </mesh>
    {/* Walnut wood frame */}
    <mesh position={[0, 0.34, 0]} material={woodMat} castShadow receiveShadow>
      <boxGeometry args={[2.06, 0.08, 0.68]} />
    </mesh>
    {/* Four sleek legs with brass feet */}
    {[
      [-0.86, 0.16, -0.24],
      [0.86, 0.16, -0.24],
      [-0.86, 0.16, 0.24],
      [0.86, 0.16, 0.24],
    ].map(([lx, ly, lz], i) => (
      <group key={i} position={[lx, ly, lz]}>
        <mesh material={woodMat} castShadow>
          <boxGeometry args={[0.07, 0.32, 0.07]} />
        </mesh>
        <mesh position={[0, -0.13, 0]} material={brassMat}>
          <boxGeometry args={[0.08, 0.06, 0.08]} />
        </mesh>
      </group>
    ))}
  </RigidBody>
);

const OlivePlanterTree: React.FC<{
  position: [number, number, number];
  marbleMat: THREE.Material;
  woodMat: THREE.Material;
  seedOffset?: number;
}> = ({ position, marbleMat, woodMat, seedOffset = 0 }) => {
  const foliagePositions: [number, number, number, number][] = [
    [0, 2.35, 0, 0.62],
    [0.42, 2.15, 0.25, 0.45],
    [-0.4, 2.2, -0.22, 0.48],
    [0.24, 2.55, -0.32, 0.42],
    [-0.28, 2.5, 0.32, 0.44],
    [0.08, 2.75, 0.05, 0.4],
  ];

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[0.52, 1.3, 0.52]} position={[0, 1.3, 0]} />
      {/* Travertine planter */}
      <mesh position={[0, 0.38, 0]} material={marbleMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.38, 0.76, 12]} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.74, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.05, 12]} />
        <meshStandardMaterial color="#3a2d22" roughness={0.95} />
      </mesh>
      {/* Trunk & organic branches */}
      <mesh position={[0, 1.38, 0]} rotation={[0.06, seedOffset, 0.05]} material={woodMat} castShadow>
        <cylinderGeometry args={[0.065, 0.11, 1.35, 8]} />
      </mesh>
      <mesh position={[0.2, 1.85, 0.1]} rotation={[0.2, 0, -0.45]} material={woodMat} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 0.7, 6]} />
      </mesh>
      <mesh position={[-0.2, 1.88, -0.1]} rotation={[-0.2, 0, 0.42]} material={woodMat} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 0.7, 6]} />
      </mesh>
      {/* Stylized botanical olive foliage clusters */}
      {foliagePositions.map(([fx, fy, fz, rad], idx) => (
        <mesh key={idx} position={[fx, fy, fz]} castShadow>
          <dodecahedronGeometry args={[rad, 1]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#5c7354' : '#738c67'}
            roughness={0.85}
          />
        </mesh>
      ))}
    </RigidBody>
  );
};

const CeilingWithSkylight: React.FC<{
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  holeW: number;
  holeD: number;
  material: THREE.Material;
  trimMat: THREE.Material;
}> = ({ centerX, centerZ, width, depth, holeW, holeD, material, trimMat }) => {
  const y = WALL_HEIGHT + 0.1;
  const thick = 0.2;
  const sideW = (width - holeW) / 2;
  const sideD = (depth - holeD) / 2;

  return (
    <group>
      {/* North strip */}
      <mesh position={[centerX, y, centerZ - (holeD + sideD) / 2]} material={material} receiveShadow>
        <boxGeometry args={[width, thick, sideD]} />
      </mesh>
      {/* South strip */}
      <mesh position={[centerX, y, centerZ + (holeD + sideD) / 2]} material={material} receiveShadow>
        <boxGeometry args={[width, thick, sideD]} />
      </mesh>
      {/* West strip */}
      <mesh position={[centerX - (holeW + sideW) / 2, y, centerZ]} material={material} receiveShadow>
        <boxGeometry args={[sideW, thick, holeD]} />
      </mesh>
      {/* East strip */}
      <mesh position={[centerX + (holeW + sideW) / 2, y, centerZ]} material={material} receiveShadow>
        <boxGeometry args={[sideW, thick, holeD]} />
      </mesh>

      {/* Skylight coffer trim frame */}
      <mesh position={[centerX, WALL_HEIGHT - 0.02, centerZ - holeD / 2]} material={trimMat}>
        <boxGeometry args={[holeW + 0.16, 0.18, 0.12]} />
      </mesh>
      <mesh position={[centerX, WALL_HEIGHT - 0.02, centerZ + holeD / 2]} material={trimMat}>
        <boxGeometry args={[holeW + 0.16, 0.18, 0.12]} />
      </mesh>
      <mesh position={[centerX - holeW / 2, WALL_HEIGHT - 0.02, centerZ]} material={trimMat}>
        <boxGeometry args={[0.12, 0.18, holeD]} />
      </mesh>
      <mesh position={[centerX + holeW / 2, WALL_HEIGHT - 0.02, centerZ]} material={trimMat}>
        <boxGeometry args={[0.12, 0.18, holeD]} />
      </mesh>
      {/* Skylight cross mullion ribs */}
      <mesh position={[centerX, WALL_HEIGHT + 0.04, centerZ]} material={trimMat}>
        <boxGeometry args={[holeW, 0.08, 0.07]} />
      </mesh>
      <mesh position={[centerX, WALL_HEIGHT + 0.04, centerZ]} material={trimMat}>
        <boxGeometry args={[0.07, 0.08, holeD]} />
      </mesh>
      {/* Frosted skylight glass */}
      <mesh position={[centerX, WALL_HEIGHT + 0.12, centerZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[holeW, holeD]} />
        <meshStandardMaterial
          color="#fff4df"
          transparent
          opacity={0.22}
          roughness={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export const Architecture: React.FC = () => {
  const { settings } = useMuseum();

  const materials = useMemo(() => {
    const parquet = createParquetTextures();
    const plaster = createPlasterTexture('#efe6d8');
    const warmPlaster = createPlasterTexture('#e7dcc9');
    const eveningPlaster = createPlasterTexture('#d8cec2');
    const marbleLight = createMarbleTexture(false);
    const marbleDark = createMarbleTexture(true);

    const floorMat = new THREE.MeshStandardMaterial({
      map: parquet.map,
      roughnessMap: parquet.roughnessMap,
      bumpMap: parquet.bumpMap,
      bumpScale: 0.015,
      roughness: 0.58,
      metalness: 0.04,
    });

    const conservatoryFloorMat = new THREE.MeshStandardMaterial({
      map: marbleLight,
      roughness: 0.32,
      metalness: 0.05,
    });

    const wallMat = new THREE.MeshStandardMaterial({
      map: plaster,
      roughness: 0.88,
      metalness: 0.02,
    });

    const westWallMat = new THREE.MeshStandardMaterial({
      map: warmPlaster,
      roughness: 0.88,
      metalness: 0.02,
    });

    const eastWallMat = new THREE.MeshStandardMaterial({
      map: eveningPlaster,
      roughness: 0.88,
      metalness: 0.02,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: '#f5efe6',
      roughness: 0.92,
    });

    const walnutMat = new THREE.MeshStandardMaterial({
      color: '#3c281b',
      roughness: 0.52,
      metalness: 0.08,
    });

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: '#2c241e',
      roughness: 0.4,
      metalness: 0.65,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d4af6a',
      roughness: 0.28,
      metalness: 0.85,
    });

    const velvetMat = new THREE.MeshStandardMaterial({
      color: '#6b3b3e',
      roughness: 0.9,
      metalness: 0.02,
    });

    const marbleMat = new THREE.MeshStandardMaterial({
      map: marbleLight,
      roughness: 0.35,
      metalness: 0.05,
    });

    const darkMarbleMat = new THREE.MeshStandardMaterial({
      map: marbleDark,
      roughness: 0.28,
      metalness: 0.08,
    });

    return {
      floorMat,
      conservatoryFloorMat,
      wallMat,
      westWallMat,
      eastWallMat,
      ceilingMat,
      walnutMat,
      bronzeMat,
      brassMat,
      velvetMat,
      marbleMat,
      darkMarbleMat,
    };
  }, []);

  const signs = useMemo(() => {
    return {
      west: createPlaqueTexture('WEST WING · ADVENTURES', '', 'header'),
      east: createPlaqueTexture('EAST WING · QUIET NIGHTS', '', 'header'),
      conservatory: createPlaqueTexture('THE CONSERVATORY · FOREVER', '', 'header'),
    };
  }, []);

  const welcomeTex = useMemo(
    () => createPlaqueTexture(settings.museumTitle, settings.coupleSubtitle, 'wall'),
    [settings.museumTitle, settings.coupleSubtitle]
  );

  useEffect(() => {
    return () => welcomeTex.dispose();
  }, [welcomeTex]);

  const H = WALL_HEIGHT;
  const T = WALL_THICKNESS;
  const halfH = H / 2;

  // Conservatory draped fairy lights positions
  const fairyLights = useMemo(() => {
    const pts: [number, number, number][] = [];
    const rows = [-8.0, -10.5, -13.0, -15.4];
    for (const z of rows) {
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const x = -6.2 + t * 12.4;
        const sag = Math.sin(t * Math.PI) * 0.55;
        pts.push([x, 4.45 - sag, z]);
      }
    }
    return pts;
  }, []);

  return (
    <group>
      {/* ================= FLOORS ================= */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.1, 0]}>
        <mesh material={materials.floorMat} receiveShadow>
          <boxGeometry args={[38.4, 0.2, 12.4]} />
        </mesh>
      </RigidBody>

      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.1, -11.6]}>
        <mesh material={materials.conservatoryFloorMat} receiveShadow>
          <boxGeometry args={[14.4, 0.2, 11.2]} />
        </mesh>
      </RigidBody>

      {/* Subtle brass threshold inlays under doorways */}
      <mesh position={[-7, 0.005, 0]} material={materials.brassMat}>
        <boxGeometry args={[0.42, 0.01, 2.24]} />
      </mesh>
      <mesh position={[7, 0.005, 0]} material={materials.brassMat}>
        <boxGeometry args={[0.42, 0.01, 2.24]} />
      </mesh>
      <mesh position={[0, 0.005, -6]} material={materials.brassMat}>
        <boxGeometry args={[3.24, 0.01, 0.42]} />
      </mesh>

      {/* ================= OUTER & PARTITION WALLS ================= */}
      {/* Main South Wall (Atrium + West + East) */}
      <WallBlock position={[0, halfH, 6]} size={[38.4, H, T]} material={materials.wallMat} />

      {/* West Wing Outer Walls */}
      <WallBlock position={[-19, halfH, 0]} size={[T, H, 12.4]} material={materials.westWallMat} />
      <WallBlock position={[-13.1, halfH, -6]} size={[12.2, H, T]} material={materials.westWallMat} />

      {/* East Wing Outer Walls */}
      <WallBlock position={[19, halfH, 0]} size={[T, H, 12.4]} material={materials.eastWallMat} />
      <WallBlock position={[13.1, halfH, -6]} size={[12.2, H, T]} material={materials.eastWallMat} />

      {/* West Partition Wall (with doorway at Z ∈ [-1.1, +1.1], H=3.0) */}
      <WallBlock position={[-7, halfH, -3.65]} size={[T, H, 5.1]} material={materials.wallMat} />
      <WallBlock position={[-7, halfH, 3.65]} size={[T, H, 5.1]} material={materials.wallMat} />
      <WallBlock position={[-7, 3.8, 0]} size={[T, 1.6, 2.2]} material={materials.wallMat} />

      {/* East Partition Wall (with doorway at Z ∈ [-1.1, +1.1], H=3.0) */}
      <WallBlock position={[7, halfH, -3.65]} size={[T, H, 5.1]} material={materials.wallMat} />
      <WallBlock position={[7, halfH, 3.65]} size={[T, H, 5.1]} material={materials.wallMat} />
      <WallBlock position={[7, 3.8, 0]} size={[T, 1.6, 2.2]} material={materials.wallMat} />

      {/* Atrium-Conservatory North Partition (with grand doorway X ∈ [-1.6, +1.6], H=3.3) */}
      <WallBlock position={[-4.4, halfH, -6]} size={[5.6, H, T]} material={materials.wallMat} />
      <WallBlock position={[4.4, halfH, -6]} size={[5.6, H, T]} material={materials.wallMat} />
      <WallBlock position={[0, 3.95, -6]} size={[3.2, 1.3, T]} material={materials.wallMat} />

      {/* Conservatory North Hero Wall */}
      <WallBlock position={[0, halfH, -17]} size={[14.4, H, T]} material={materials.wallMat} />

      {/* ================= CONSERVATORY GLASS SIDE WALLS ================= */}
      {([-7, 7] as const).map((xPos) => (
        <group key={xPos}>
          {/* Full-height solid collider so player cannot pass through glass */}
          <RigidBody type="fixed" colliders={false} position={[xPos, halfH, -11.6]}>
            <CuboidCollider args={[0.2, halfH, 5.6]} />
          </RigidBody>
          {/* Low marble knee-wall */}
          <mesh position={[xPos, 0.42, -11.6]} material={materials.marbleMat} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.84, 11.2]} />
          </mesh>
          {/* Top bronze beam */}
          <mesh position={[xPos, H - 0.12, -11.6]} material={materials.bronzeMat}>
            <boxGeometry args={[0.32, 0.24, 11.2]} />
          </mesh>
          {/* Vertical bronze window mullions */}
          {[-16.4, -14.2, -12.0, -9.8, -7.6].map((zM) => (
            <mesh key={zM} position={[xPos, 2.65, zM]} material={materials.bronzeMat} castShadow>
              <boxGeometry args={[0.22, 3.7, 0.16]} />
            </mesh>
          ))}
          {/* Horizontal transom bar */}
          <mesh position={[xPos, 3.35, -11.6]} material={materials.bronzeMat}>
            <boxGeometry args={[0.16, 0.12, 11.0]} />
          </mesh>
          {/* Translucent glass pane */}
          <mesh position={[xPos, 2.68, -11.6]}>
            <boxGeometry args={[0.04, 3.66, 10.9]} />
            <meshPhysicalMaterial
              color="#d8e9f0"
              transparent
              opacity={0.22}
              roughness={0.08}
              metalness={0.1}
            />
          </mesh>
        </group>
      ))}

      {/* ================= DOORWAY TRIM & ROOM SIGNS ================= */}
      {/* West Doorway Trim */}
      <group position={[-7, 0, 0]}>
        <mesh position={[0, 1.5, -1.12]} material={materials.walnutMat}>
          <boxGeometry args={[0.48, 3.04, 0.1]} />
        </mesh>
        <mesh position={[0, 1.5, 1.12]} material={materials.walnutMat}>
          <boxGeometry args={[0.48, 3.04, 0.1]} />
        </mesh>
        <mesh position={[0, 3.04, 0]} material={materials.walnutMat}>
          <boxGeometry args={[0.5, 0.14, 2.38]} />
        </mesh>
        <mesh position={[0.23, 3.45, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.5, 0.62]} />
          <meshBasicMaterial map={signs.west} transparent depthWrite={false} />
        </mesh>
      </group>

      {/* East Doorway Trim */}
      <group position={[7, 0, 0]}>
        <mesh position={[0, 1.5, -1.12]} material={materials.walnutMat}>
          <boxGeometry args={[0.48, 3.04, 0.1]} />
        </mesh>
        <mesh position={[0, 1.5, 1.12]} material={materials.walnutMat}>
          <boxGeometry args={[0.48, 3.04, 0.1]} />
        </mesh>
        <mesh position={[0, 3.04, 0]} material={materials.walnutMat}>
          <boxGeometry args={[0.5, 0.14, 2.38]} />
        </mesh>
        <mesh position={[-0.23, 3.45, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[2.5, 0.62]} />
          <meshBasicMaterial map={signs.east} transparent depthWrite={false} />
        </mesh>
      </group>

      {/* Conservatory Grand Arch Trim */}
      <group position={[0, 0, -6]}>
        <mesh position={[-1.62, 1.65, 0]} material={materials.bronzeMat}>
          <boxGeometry args={[0.14, 3.34, 0.5]} />
        </mesh>
        <mesh position={[1.62, 1.65, 0]} material={materials.bronzeMat}>
          <boxGeometry args={[0.14, 3.34, 0.5]} />
        </mesh>
        <mesh position={[0, 3.34, 0]} material={materials.bronzeMat}>
          <boxGeometry args={[3.42, 0.16, 0.52]} />
        </mesh>
        <mesh position={[0, 3.78, 0.23]}>
          <planeGeometry args={[3.2, 0.78]} />
          <meshBasicMaterial map={signs.conservatory} transparent depthWrite={false} />
        </mesh>
      </group>

      {/* ================= WELCOME WALL INSCRIPTION (ATRIUM SOUTH WALL) ================= */}
      <mesh position={[0, 2.35, 5.77]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[5.8, 1.82]} />
        <meshBasicMaterial map={welcomeTex} transparent depthWrite={false} />
      </mesh>

      {/* ================= BASEBOARDS & CROWN MOLDING ================= */}
      {/* Atrium & Wing South Baseboard */}
      <mesh position={[0, 0.08, 5.79]} material={materials.walnutMat}>
        <boxGeometry args={[37.8, 0.16, 0.04]} />
      </mesh>
      {/* West Outer Baseboard */}
      <mesh position={[-18.79, 0.08, 0]} material={materials.walnutMat}>
        <boxGeometry args={[0.04, 0.16, 11.8]} />
      </mesh>
      {/* East Outer Baseboard */}
      <mesh position={[18.79, 0.08, 0]} material={materials.walnutMat}>
        <boxGeometry args={[0.04, 0.16, 11.8]} />
      </mesh>
      {/* Conservatory North Baseboard */}
      <mesh position={[0, 0.08, -16.79]} material={materials.walnutMat}>
        <boxGeometry args={[13.8, 0.16, 0.04]} />
      </mesh>

      {/* Decorative Corner Pilasters in Atrium */}
      {[
        [-6.72, 2.3, -5.72],
        [6.72, 2.3, -5.72],
        [-6.72, 2.3, 5.72],
        [6.72, 2.3, 5.72],
      ].map(([px, py, pz], idx) => (
        <mesh key={idx} position={[px, py, pz]} material={materials.marbleMat} castShadow receiveShadow>
          <boxGeometry args={[0.28, H, 0.28]} />
        </mesh>
      ))}

      {/* ================= CEILINGS WITH SKYLIGHTS ================= */}
      {/* Grand Atrium Ceiling */}
      <CeilingWithSkylight
        centerX={0}
        centerZ={0}
        width={14.0}
        depth={12.0}
        holeW={5.6}
        holeD={4.4}
        material={materials.ceilingMat}
        trimMat={materials.walnutMat}
      />
      {/* West Wing Ceiling */}
      <CeilingWithSkylight
        centerX={-13}
        centerZ={0}
        width={12.0}
        depth={12.0}
        holeW={4.4}
        holeD={3.8}
        material={materials.ceilingMat}
        trimMat={materials.walnutMat}
      />
      {/* East Wing Ceiling */}
      <CeilingWithSkylight
        centerX={13}
        centerZ={0}
        width={12.0}
        depth={12.0}
        holeW={4.4}
        holeD={3.8}
        material={materials.ceilingMat}
        trimMat={materials.walnutMat}
      />

      {/* Conservatory Pitched Glass Roof */}
      <group position={[0, H, -11.5]}>
        {/* Left & Right sloped glass panels */}
        <mesh position={[-3.55, 0.65, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[7.3, 0.06, 11.2]} />
          <meshPhysicalMaterial color="#e8f3f8" transparent opacity={0.18} roughness={0.1} />
        </mesh>
        <mesh position={[3.55, 0.65, 0]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[7.3, 0.06, 11.2]} />
          <meshPhysicalMaterial color="#e8f3f8" transparent opacity={0.18} roughness={0.1} />
        </mesh>
        {/* Ridge beam */}
        <mesh position={[0, 1.3, 0]} material={materials.bronzeMat}>
          <boxGeometry args={[0.22, 0.22, 11.4]} />
        </mesh>
        {/* Transverse roof rafters */}
        {[-4.8, -2.4, 0, 2.4, 4.8].map((rz) => (
          <group key={rz} position={[0, 0, rz]}>
            <mesh position={[-3.55, 0.65, 0]} rotation={[0, 0, 0.18]} material={materials.bronzeMat}>
              <boxGeometry args={[7.3, 0.14, 0.14]} />
            </mesh>
            <mesh position={[3.55, 0.65, 0]} rotation={[0, 0, -0.18]} material={materials.bronzeMat}>
              <boxGeometry args={[7.3, 0.14, 0.14]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Conservatory Warm Draped Fairy Lights */}
      <group>
        {fairyLights.map(([fx, fy, fz], i) => (
          <mesh key={i} position={[fx, fy, fz]}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshStandardMaterial
              color="#fff4d2"
              emissive="#ffcf77"
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* ================= GALLERY BENCHES ================= */}
      <GalleryBench
        position={[-3.8, 0, 2.8]}
        rotationY={Math.PI / 6}
        woodMat={materials.walnutMat}
        velvetMat={materials.velvetMat}
        brassMat={materials.brassMat}
      />
      <GalleryBench
        position={[3.8, 0, 2.8]}
        rotationY={-Math.PI / 6}
        woodMat={materials.walnutMat}
        velvetMat={materials.velvetMat}
        brassMat={materials.brassMat}
      />
      <GalleryBench
        position={[-13, 0, 3.3]}
        rotationY={0}
        woodMat={materials.walnutMat}
        velvetMat={materials.velvetMat}
        brassMat={materials.brassMat}
      />
      <GalleryBench
        position={[13, 0, 3.3]}
        rotationY={0}
        woodMat={materials.walnutMat}
        velvetMat={materials.velvetMat}
        brassMat={materials.brassMat}
      />

      {/* ================= CONSERVATORY REFLECTING POOL & TREES ================= */}
      <RigidBody type="fixed" colliders={false} position={[0, 0, -10.6]}>
        <CuboidCollider args={[1.65, 0.3, 1.65]} position={[0, 0.3, 0]} />
        {/* Outer octagonal marble rim */}
        <mesh position={[0, 0.18, 0]} material={materials.marbleMat} castShadow receiveShadow>
          <cylinderGeometry args={[1.75, 1.85, 0.36, 16]} />
        </mesh>
        {/* Inner dark marble basin */}
        <mesh position={[0, 0.24, 0]} material={materials.darkMarbleMat}>
          <cylinderGeometry args={[1.48, 1.48, 0.26, 16]} />
        </mesh>
        {/* Shimmering tranquil water surface */}
        <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.46, 28]} />
          <meshPhysicalMaterial
            color="#203846"
            roughness={0.08}
            metalness={0.35}
            reflectivity={0.95}
          />
        </mesh>
        {/* Floating golden candle lanterns on the water */}
        {[
          [-0.65, 0.37, -0.35],
          [0.55, 0.37, -0.5],
          [0.15, 0.37, 0.55],
          [-0.45, 0.37, 0.48],
          [0.72, 0.37, 0.2],
        ].map(([lx, ly, lz], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh material={materials.brassMat}>
              <cylinderGeometry args={[0.1, 0.12, 0.04, 10]} />
            </mesh>
            <mesh position={[0, 0.07, 0]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial
                color="#fff1cc"
                emissive="#ffba52"
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* Four Conservatory Corner Olive Trees */}
      <OlivePlanterTree position={[-5.4, 0, -7.8]} marbleMat={materials.marbleMat} woodMat={materials.walnutMat} seedOffset={0.4} />
      <OlivePlanterTree position={[5.4, 0, -7.8]} marbleMat={materials.marbleMat} woodMat={materials.walnutMat} seedOffset={1.9} />
      <OlivePlanterTree position={[-5.4, 0, -15.2]} marbleMat={materials.marbleMat} woodMat={materials.walnutMat} seedOffset={3.1} />
      <OlivePlanterTree position={[5.4, 0, -15.2]} marbleMat={materials.marbleMat} woodMat={materials.walnutMat} seedOffset={4.7} />
    </group>
  );
};
