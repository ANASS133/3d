import React from 'react';
import { Compass, MapPin, X } from 'lucide-react';
import { ROOMS } from '../../data/museumLayout';
import { useMuseum } from '../../state/MuseumContext';

export const MinimapModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    activeRoom,
    memories,
    playerPosRef,
    anassStateRef,
    teleportToRoom,
    openDoors,
    requestPointerLock,
  } = useMuseum();

  if (activeModal?.type !== 'map') return null;

  const close = () => {
    setActiveModal(null);
    setTimeout(() => requestPointerLock(), 80);
  };

  // World bounds: X in [-20, 20], Z in [-18, 7]
  const toSvgX = (wx: number) => ((wx + 20) / 40) * 440 + 20;
  const toSvgY = (wz: number) => ((wz + 18) / 25) * 275 + 20;

  const p = playerPosRef.current;
  const anass = anassStateRef.current;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={close}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl border border-[#d8b26e]/35 bg-[#14100d]/96 shadow-[0_30px_90px_rgba(0,0,0,0.85)] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={close}
          className="absolute right-5 top-5 rounded-full bg-white/5 hover:bg-white/15 p-2 text-[#e8dccb] transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#d8b26e] mb-1">
          <Compass className="w-3.5 h-3.5" />
          Architectural Floorplan
        </div>
        <h2 className="font-serif-display text-3xl font-semibold text-[#fbf3e6] mb-5">
          Explore the Four Galleries
        </h2>

        {/* Architectural SVG Map */}
        <div className="rounded-2xl border border-white/10 bg-[#0d0a08] p-3 mb-5">
          <svg viewBox="0 0 480 315" className="w-full h-auto">
            {/* Conservatory */}
            <rect
              x={toSvgX(-7)}
              y={toSvgY(-17)}
              width={toSvgX(7) - toSvgX(-7)}
              height={toSvgY(-6) - toSvgY(-17)}
              fill={activeRoom.id === 'conservatory' ? 'rgba(216,178,110,0.18)' : 'rgba(255,255,255,0.03)'}
              stroke="#d8b26e"
              strokeOpacity={0.55}
              strokeWidth={1.6}
              rx={4}
            />
            {/* Reflecting pool */}
            <circle cx={toSvgX(0)} cy={toSvgY(-10.6)} r={14} fill="rgba(72,130,160,0.35)" stroke="#92c2d6" strokeWidth={1} />

            {/* West Wing */}
            <rect
              x={toSvgX(-19)}
              y={toSvgY(-6)}
              width={toSvgX(-7) - toSvgX(-19)}
              height={toSvgY(6) - toSvgY(-6)}
              fill={activeRoom.id === 'west' ? 'rgba(216,178,110,0.18)' : 'rgba(255,255,255,0.03)'}
              stroke="#d8b26e"
              strokeOpacity={0.55}
              strokeWidth={1.6}
              rx={4}
            />
            {/* Grand Atrium */}
            <rect
              x={toSvgX(-7)}
              y={toSvgY(-6)}
              width={toSvgX(7) - toSvgX(-7)}
              height={toSvgY(6) - toSvgY(-6)}
              fill={activeRoom.id === 'atrium' ? 'rgba(216,178,110,0.18)' : 'rgba(255,255,255,0.03)'}
              stroke="#d8b26e"
              strokeOpacity={0.75}
              strokeWidth={1.8}
              rx={4}
            />
            {/* East Wing */}
            <rect
              x={toSvgX(7)}
              y={toSvgY(-6)}
              width={toSvgX(19) - toSvgX(7)}
              height={toSvgY(6) - toSvgY(-6)}
              fill={activeRoom.id === 'east' ? 'rgba(216,178,110,0.18)' : 'rgba(255,255,255,0.03)'}
              stroke="#d8b26e"
              strokeOpacity={0.55}
              strokeWidth={1.6}
              rx={4}
            />

            {/* Door indicators */}
            <line
              x1={toSvgX(-7)}
              y1={toSvgY(-1.2)}
              x2={toSvgX(-7)}
              y2={toSvgY(1.2)}
              stroke={openDoors['door-west'] ? '#5eead4' : '#f59e0b'}
              strokeWidth={3.5}
            />
            <line
              x1={toSvgX(7)}
              y1={toSvgY(-1.2)}
              x2={toSvgX(7)}
              y2={toSvgY(1.2)}
              stroke={openDoors['door-east'] ? '#5eead4' : '#f59e0b'}
              strokeWidth={3.5}
            />
            <line
              x1={toSvgX(-1.6)}
              y1={toSvgY(-6)}
              x2={toSvgX(1.6)}
              y2={toSvgY(-6)}
              stroke={openDoors['door-conservatory'] ? '#5eead4' : '#f59e0b'}
              strokeWidth={3.5}
            />

            {/* Room Labels */}
            <text x={toSvgX(0)} y={toSvgY(-13.4)} textAnchor="middle" fill="#e6cfa5" fontSize={10} letterSpacing={1.5}>
              CONSERVATORY
            </text>
            <text x={toSvgX(-13)} y={toSvgY(0.4)} textAnchor="middle" fill="#e6cfa5" fontSize={10} letterSpacing={1.5}>
              WEST WING
            </text>
            <text x={toSvgX(0)} y={toSvgY(0.4)} textAnchor="middle" fill="#f7e4c1" fontSize={10.5} letterSpacing={1.5}>
              GRAND ATRIUM
            </text>
            <text x={toSvgX(13)} y={toSvgY(0.4)} textAnchor="middle" fill="#e6cfa5" fontSize={10} letterSpacing={1.5}>
              EAST WING
            </text>

            {/* Artwork frame dots */}
            {memories.map((m) => (
              <circle
                key={m.id}
                cx={toSvgX(m.position[0])}
                cy={toSvgY(m.position[2])}
                r={m.customPhotoUrl ? 4.2 : 3}
                fill={m.customPhotoUrl ? '#f0c46c' : '#574a3c'}
                stroke="#f5e0b8"
                strokeWidth={0.8}
              />
            ))}

            {/* Live Anass Guide Marker */}
            <g transform={`translate(${toSvgX(anass.x)}, ${toSvgY(anass.z)})`}>
              <circle r={5.5} fill="#d8b26e" stroke="#14100d" strokeWidth={1.2} />
              <text y={-8} textAnchor="middle" fill="#e6c88c" fontSize={7.5}>
                Anass
              </text>
            </g>

            {/* Live Mariam Marker */}
            <g transform={`translate(${toSvgX(p.x)}, ${toSvgY(p.z)}) rotate(${(-p.yaw * 180) / Math.PI})`}>
              <circle r={7.5} fill="rgba(231,154,166,0.32)" />
              <polygon points="0,-7 5,5 0,2 -5,5" fill="#f7c8d0" stroke="#c4838d" strokeWidth={1.1} />
            </g>
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#baa894] pt-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#f7c8d0]" /> Mariam
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d8b26e]" /> Anass (Guide)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#f0c46c]" /> Your Photo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1 bg-[#5eead4] inline-block" /> Open Door
            </span>
          </div>
        </div>

        {/* Quick Teleport Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {ROOMS.map((room) => (
            <button
              key={room.id}
              onClick={() => teleportToRoom(room.id)}
              className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                activeRoom.id === room.id
                  ? 'border-[#d8b26e] bg-[#d8b26e]/20'
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#d8b26e] mb-0.5">
                <MapPin className="w-3 h-3" />
                {activeRoom.id === room.id ? 'Here' : 'Jump'}
              </div>
              <div className="text-xs font-semibold text-[#fbf3e6]">{room.name}</div>
              <div className="text-[11px] text-[#b8a792] truncate">{room.subtitle}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

