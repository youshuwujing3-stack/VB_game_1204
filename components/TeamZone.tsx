'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Player, POSITION_ORDER } from '@/data/players';
import { PlayerCard } from './PlayerCard';
import { TeamPowerPanel } from './TeamPowerPanel';
import { Swords, Shield, UserPlus } from 'lucide-react';

interface TeamZoneProps {
  zone: 'teamA' | 'teamB';
  players: Player[];
  winRate?: number | null;
}

export const TeamZone: React.FC<TeamZoneProps> = ({ zone, players, winRate }) => {
  const { setNodeRef, isOver } = useDroppable({ id: zone });

  const isFull = players.length >= 3;
  const isA = zone === 'teamA';

  const sortedPlayers = [...players].sort((a, b) => {
    const orderA = POSITION_ORDER[a.position];
    const orderB = POSITION_ORDER[b.position];
    if (orderA !== orderB) return orderA - orderB;
    return a.id.localeCompare(b.id);
  });

  const emptySlots = 3 - sortedPlayers.length;

  // チームA=青・チームB=赤 のアクセントカラー
  const teamColor = isA ? 'blue' : 'red';
  const teamGlow = isA
    ? 'shadow-[0_0_20px_rgba(59,130,246,0.12)]'
    : 'shadow-[0_0_20px_rgba(239,68,68,0.12)]';
  const headerGrad = isA
    ? 'from-blue-500/20 to-transparent'
    : 'from-red-500/20 to-transparent';
  const topLine = isA
    ? 'from-blue-500/60 via-blue-400/30 to-transparent'
    : 'from-red-500/60 via-red-400/30 to-transparent';
  const countBadge = isFull
    ? (isA ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' : 'bg-red-500/20 text-red-300 border-red-500/40')
    : 'bg-[#070b14] text-[#445577] border-[#1e3058]';
  const fullBorder = isFull
    ? (isA ? 'border-blue-500/40' : 'border-red-500/40')
    : isOver
      ? 'border-purple-500/50'
      : 'border-[#1e3058]';

  return (
    <div className="flex flex-col gap-3">
      {/* チームゾーン本体 */}
      <div
        ref={setNodeRef}
        className={`
          relative flex flex-col gap-3 p-4 rounded-xl border bg-[#0d1426]/70 backdrop-blur-sm
          transition-all duration-300 min-h-[460px]
          ${fullBorder}
          ${isFull ? teamGlow : ''}
          ${isOver ? 'drop-zone-active' : ''}
        `}
      >
        {/* 上部カラーライン */}
        <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${topLine} rounded-t-xl`} />

        {/* チームヘッダー */}
        <div className={`flex items-center justify-between px-2 py-2 rounded-lg bg-gradient-to-r ${headerGrad}`}>
          <div className="flex items-center gap-2.5">
            {isA
              ? <Swords className="w-4 h-4 text-blue-400" />
              : <Shield className="w-4 h-4 text-red-400" />
            }
            <div>
              <p className="text-[9px] font-bold tracking-[0.25em] uppercase text-[#445577]">
                {isA ? 'ATTACK' : 'DEFENSE'}
              </p>
              <h2 className={`font-black text-base tracking-wider ${isA ? 'text-blue-200' : 'text-red-200'}`}>
                {isA ? 'TEAM A' : 'TEAM B'}
              </h2>
            </div>
          </div>
          <span className={`text-[10px] font-black px-2.5 py-1 rounded border font-mono tracking-widest ${countBadge}`}>
            {players.length} / 3
          </span>
        </div>

        {/* 仕切り線 */}
        <div className="h-px bg-gradient-to-r from-[#1e3058]/80 to-transparent" />

        {/* 選手スロット */}
        <div className="flex flex-col gap-2 flex-1">
          {sortedPlayers.map(p => (
            <PlayerCard key={p.id} player={p} compact />
          ))}

          {/* 空きスロット */}
          {Array.from({ length: emptySlots }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className={`
                flex items-center gap-3 px-3 py-3 rounded-lg border border-dashed
                transition-all duration-200
                ${isOver
                  ? 'border-purple-500/40 bg-purple-500/5 text-purple-400'
                  : 'border-[#1e3058] bg-[#070b14]/30 text-[#445577]'
                }
              `}
            >
              <div className={`w-12 h-12 rounded border flex items-center justify-center shrink-0 ${
                isOver ? 'border-purple-500/30 bg-purple-500/8' : 'border-[#1e3058] bg-[#070b14]'
              }`}>
                <UserPlus className="w-4 h-4 opacity-50" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wide opacity-70">SLOT {players.length + idx + 1}</p>
                <p className="text-[9px] opacity-50 tracking-wider">Drop player here</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* チーム力パネル */}
      <TeamPowerPanel players={players} winRate={winRate} />
    </div>
  );
};
