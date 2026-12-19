'use client';

import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Player, Position, POSITION_ORDER, RANK_ORDER, getPlayerReading } from '@/data/players';
import { PlayerCard } from './PlayerCard';
import { Users2 } from 'lucide-react';

interface MemberPoolProps {
  players: Player[];
  teamAIds: string[];
  teamBIds: string[];
}

type FilterTab = 'ALL' | Position;

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'ALL' },
  { key: 'WS', label: 'WS' },
  { key: 'MB', label: 'MB' },
  { key: 'Se', label: 'Se' },
];

export const MemberPool: React.FC<MemberPoolProps> = ({ players, teamAIds, teamBIds }) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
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

  const filteredPlayers =
    activeTab === 'ALL'
      ? sortedPlayers
      : sortedPlayers.filter((p) => p.position === activeTab);

  const countByTab = (tab: FilterTab) =>
    tab === 'ALL' ? players.length : players.filter((p) => p.position === tab).length;

  return (
    <section
      ref={setNodeRef}
      className={`
        w-full bg-[#15171e] border-t transition-colors duration-200
        ${isOver ? 'border-emerald-400 bg-emerald-950/25' : 'border-[#2a2e3b]'}
      `}
    >
      <div className="max-w-[1520px] mx-auto px-4 md:px-6 pt-2.5 pb-3">
        {/* タブバー */}
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-1">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`
                    px-3.5 py-1.5 text-xs font-black tracking-wider rounded-t-md border-b-2 transition-colors cursor-pointer
                    ${isActive
                      ? 'bg-[#222632] text-white border-amber-400'
                      : 'text-neutral-400 border-transparent hover:text-neutral-200 hover:bg-[#1c1f29]'
                    }
                  `}
                >
                  {tab.label}
                  <span className="ml-1.5 text-[10px] font-mono opacity-75">
                    {countByTab(tab.key)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] text-neutral-400">
            <Users2 className="w-3.5 h-3.5" />
            <span>控え室（ドラッグでコートへ配置・クリックで詳細）</span>
          </div>
        </div>

        {/* 横スクロール 選手ドック */}
        {filteredPlayers.length === 0 ? (
          <div className="h-[152px] rounded-xl border border-dashed border-[#2b2f3d] bg-[#121318] flex items-center justify-center text-xs text-neutral-500">
            該当ポジションの選手は全員コートに配置されています
          </div>
        ) : (
          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-1">
            {filteredPlayers.map((p) => {
              const badges: ('A' | 'B')[] = [];
              if (teamAIds.includes(p.id)) badges.push('A');
              if (teamBIds.includes(p.id)) badges.push('B');
              return (
                <PlayerCard
                  key={p.id}
                  player={p}
                  dragId={`pool:${p.id}`}
                  variant="dock"
                  teamBadges={badges}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
