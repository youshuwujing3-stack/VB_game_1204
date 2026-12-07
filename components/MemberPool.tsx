'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Player, POSITION_ORDER, RANK_ORDER, getPlayerReading } from '@/data/players';
import { PlayerCard } from './PlayerCard';
import { Users2, Package } from 'lucide-react';

interface MemberPoolProps {
  players: Player[];
}

const POS_LABELS: Record<string, string> = {
  WS: 'Wing Spiker',
  MB: 'Middle Blocker',
  Se: 'Setter',
};

export const MemberPool: React.FC<MemberPoolProps> = ({ players }) => {
  const { setNodeRef, isOver } = useDroppable({ id: 'pool' });

  const sortedPlayers = [...players].sort((a, b) => {
    const orderA = POSITION_ORDER[a.position];
    const orderB = POSITION_ORDER[b.position];
    if (orderA !== orderB) return orderA - orderB;

    const rankA = RANK_ORDER[a.rank];
    const rankB = RANK_ORDER[b.rank];
    if (rankA !== rankB) return rankA - rankB;

    return getPlayerReading(a).localeCompare(getPlayerReading(b), 'ja');
  });

  // ポジション別グループ化
  const groups = ['WS', 'MB', 'Se'].map(pos => ({
    pos,
    players: sortedPlayers.filter(p => p.position === pos),
  })).filter(g => g.players.length > 0);

  const posHeaderColor: Record<string, string> = {
    WS: 'text-red-400 border-red-400/30',
    MB: 'text-purple-400 border-purple-400/30',
    Se: 'text-cyan-400 border-cyan-400/30',
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* ヘッダー */}
      <div className="flex items-center justify-between border-b border-[#1e3058]/60 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="relative w-6 h-6 flex items-center justify-center">
            <div className="absolute inset-0 bg-emerald-500/10 rounded border border-emerald-500/30" />
            <Package className="w-3.5 h-3.5 text-emerald-400 relative z-10" />
          </div>
          <div>
            <p className="text-[9px] font-bold tracking-[0.2em] uppercase text-[#445577]">Available</p>
            <h2 className="font-black text-white text-sm tracking-wider">選手控室</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Users2 className="w-3.5 h-3.5 text-[#445577]" />
          <span className="text-[11px] font-black font-mono text-emerald-300 border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-0.5 rounded">
            {players.length}名
          </span>
        </div>
      </div>

      {/* ドロップエリア */}
      <div
        ref={setNodeRef}
        className={`
          flex-1 p-4 rounded-xl border transition-all duration-300 min-h-[460px]
          ${isOver
            ? 'border-emerald-500/50 bg-emerald-500/5 shadow-[inset_0_0_30px_rgba(16,185,129,0.08)]'
            : 'border-[#1e3058] bg-[#0d1426]/50'
          }
        `}
      >
        {sortedPlayers.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[360px] text-[#445577] gap-3">
            <div className="w-16 h-16 rounded-full border border-dashed border-[#1e3058] flex items-center justify-center">
              <Users2 className="w-7 h-7 opacity-40" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold tracking-wider">ALL DEPLOYED</p>
              <p className="text-[11px] opacity-70 mt-1">全選手が編成されています</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map(({ pos, players: groupPlayers }) => (
              <div key={pos}>
                {/* ポジショングループ見出し */}
                <div className={`flex items-center gap-2 mb-2.5 pb-1.5 border-b ${posHeaderColor[pos]}`}>
                  <span className={`text-[10px] font-black tracking-[0.2em] uppercase ${posHeaderColor[pos].split(' ')[0]}`}>
                    {pos}
                  </span>
                  <span className="text-[10px] text-[#445577] font-medium">
                    {POS_LABELS[pos]}
                  </span>
                  <span className={`ml-auto text-[9px] font-mono font-bold ${posHeaderColor[pos].split(' ')[0]}`}>
                    ×{groupPlayers.length}
                  </span>
                </div>

                {/* 選手カードグリッド */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                  {groupPlayers.map(p => (
                    <PlayerCard key={p.id} player={p} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
