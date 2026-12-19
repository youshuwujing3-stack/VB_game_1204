'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Player, Position } from '@/data/players';
import { PlayerCard } from './PlayerCard';
import { UserPlus } from 'lucide-react';

interface TeamZoneProps {
  zone: 'teamA' | 'teamB';
  players: Player[];
  onRemovePlayer?: (id: string) => void;
}

const SLOT_POSITIONS: Position[] = ['WS', 'MB', 'Se'];

/**
 * チーム内の選手を WS / MB / Se の3コートスロットに割り当てる
 * 該当ポジションの選手を優先配置し、重複ポジションがある場合は空きスロットへ収める
 */
function assignCourtSlots(players: Player[]): (Player | null)[] {
  const slots: (Player | null)[] = [null, null, null];
  const extras: Player[] = [];

  for (const player of players) {
    const idx = SLOT_POSITIONS.indexOf(player.position);
    if (idx !== -1 && slots[idx] === null) {
      slots[idx] = player;
    } else {
      extras.push(player);
    }
  }

  for (const extra of extras) {
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      slots[emptyIdx] = extra;
    }
  }

  return slots;
}

export const TeamZone: React.FC<TeamZoneProps> = ({ zone, players, onRemovePlayer }) => {
  const { setNodeRef, isOver } = useDroppable({ id: zone });
  const isA = zone === 'teamA';
  const slots = assignCourtSlots(players);

  // デスクトップ用：ネットを挟んで対称な3v3コート座標
  // index 0 = WS（前衛アウトサイド）, index 1 = MB（ネット際中央）, index 2 = Se（後衛セッター）
  const slotPositions = isA
    ? [
        'md:absolute md:top-[5%] md:left-[34%]',
        'md:absolute md:top-[30%] md:right-[5%]',
        'md:absolute md:bottom-[5%] md:left-[7%]',
      ]
    : [
        'md:absolute md:top-[5%] md:right-[34%]',
        'md:absolute md:top-[30%] md:left-[5%]',
        'md:absolute md:bottom-[5%] md:right-[7%]',
      ];

  return (
    <div
      ref={setNodeRef}
      className={`
        relative w-full h-full min-h-[250px] md:min-h-[400px] lg:min-h-[430px]
        transition-all duration-200 rounded-md
        ${isOver
          ? isA
            ? 'bg-blue-500/20 ring-2 ring-blue-300/80'
            : 'bg-red-500/20 ring-2 ring-red-300/80'
          : ''
        }
      `}
    >
      {/* コート内チームラベル */}
      <div
        className={`flex items-center gap-2 px-3 pt-2.5 md:pt-3 md:absolute md:top-1 ${
          isA ? 'md:left-3 justify-start' : 'md:right-3 justify-end'
        }`}
      >
        <span
          className={`text-xs sm:text-sm font-black tracking-[0.18em] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)] ${
            isA ? 'text-sky-100' : 'text-rose-100'
          }`}
        >
          {isA ? 'TEAM A' : 'TEAM B'}
        </span>
        <span
          className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded border backdrop-blur-xs ${
            isA
              ? 'bg-blue-950/70 text-sky-200 border-sky-300/40'
              : 'bg-red-950/70 text-rose-200 border-rose-300/40'
          }`}
        >
          {players.length}/3
        </span>
      </div>

      {/* モバイルは横3列、デスクトップはコート上の3ポジションに配置 */}
      <div className="grid grid-cols-3 gap-2 p-3 pt-2 md:block md:p-0 md:w-full md:h-full">
        {slots.map((player, idx) => {
          const posLabel = SLOT_POSITIONS[idx];
          return (
            <div
              key={posLabel}
              className={`flex items-center justify-center z-10 ${slotPositions[idx]}`}
            >
              {player ? (
                <PlayerCard
                  player={player}
                  dragId={`${zone}:${player.id}`}
                  variant="court"
                  onRemove={onRemovePlayer ? () => onRemovePlayer(player.id) : undefined}
                />
              ) : (
                <div
                  className={`
                    w-[104px] h-[146px] sm:w-[122px] sm:h-[172px] lg:w-[132px] lg:h-[184px]
                    rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5
                    transition-colors duration-200 backdrop-blur-[1px]
                    ${isOver
                      ? isA
                        ? 'border-sky-200 bg-blue-900/45 text-sky-100'
                        : 'border-rose-200 bg-red-900/45 text-rose-100'
                      : 'border-white/45 bg-black/25 text-white/75'
                    }
                  `}
                >
                  <UserPlus className="w-5 h-5 opacity-80" />
                  <span className="text-xs font-black tracking-widest">{posLabel}</span>
                  <span className="text-[9px] font-medium opacity-75">DROP</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
