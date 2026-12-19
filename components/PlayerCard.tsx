'use client';

import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import * as Dialog from '@radix-ui/react-dialog';
import { Player } from '@/data/players';
import { calculatePlayerPower } from '@/lib/teamPower';
import { SkillTooltip } from './SkillTooltip';
import { Mars, Venus, X, Sparkles, Shield, Zap, Award } from 'lucide-react';

interface PlayerCardProps {
  player: Player;
  dragId?: string;
  variant?: 'court' | 'dock';
  isOverlay?: boolean;
  teamBadges?: ('A' | 'B')[];
  onRemove?: () => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  dragId,
  variant = 'dock',
  isOverlay = false,
  teamBadges,
  onRemove,
}) => {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId ?? player.id,
    disabled: isOverlay,
  });

  const isCourt = variant === 'court';

  const getFrameClass = (rank: string) => {
    switch (rank) {
      case 'S+':
        return 'tcard-splus';
      case 'S':
        return 'tcard-s';
      case 'S-':
        return 'tcard-sminus';
      default:
        return 'tcard-s';
    }
  };

  const getRankBadgeClass = (rank: string) => {
    switch (rank) {
      case 'S+':
        return 'bg-gradient-to-b from-amber-300 to-amber-500 text-neutral-950 border-amber-200';
      case 'S':
        return 'bg-gradient-to-b from-slate-200 to-slate-400 text-neutral-950 border-white/70';
      case 'S-':
        return 'bg-gradient-to-b from-orange-300 to-orange-500 text-neutral-950 border-orange-200';
      default:
        return 'bg-slate-600 text-white border-slate-400';
    }
  };

  const getPosBadgeClass = (pos: string) => {
    switch (pos) {
      case 'WS':
        return 'bg-red-600/95 text-white border-red-300/60';
      case 'MB':
        return 'bg-purple-600/95 text-white border-purple-300/60';
      case 'Se':
        return 'bg-sky-600/95 text-white border-sky-300/60';
      default:
        return 'bg-slate-700 text-white border-slate-400/50';
    }
  };

  const statConfigs = [
    { label: 'ATK', val: player.attack, icon: <Sparkles className="w-3.5 h-3.5 text-red-400" />, color: 'bg-red-500' },
    { label: 'DEF', val: player.defense, icon: <Shield className="w-3.5 h-3.5 text-blue-400" />, color: 'bg-blue-500' },
    { label: 'SPD', val: player.speed, icon: <Zap className="w-3.5 h-3.5 text-amber-400" />, color: 'bg-amber-400' },
    { label: 'JMP', val: player.jump, icon: <Award className="w-3.5 h-3.5 text-emerald-400" />, color: 'bg-emerald-400' },
  ];

  const cardBody = (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay ? {} : attributes)}
      onClick={() => {
        if (!isDragging && !isOverlay) setIsDetailOpen(true);
      }}
      className={`
        group relative rounded-xl p-[2.5px] select-none transition-transform duration-150
        ${getFrameClass(player.rank)}
        ${isCourt ? 'w-[112px] sm:w-[126px] lg:w-[136px]' : 'w-[104px] sm:w-[112px] shrink-0'}
        ${isOverlay ? 'cursor-grabbing scale-105 shadow-2xl' : 'cursor-grab hover:-translate-y-1'}
        ${isDragging && !isOverlay ? 'opacity-30' : ''}
      `}
    >
      {/* コート配置時のクイック解除ボタン */}
      {isCourt && onRemove && !isOverlay && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="控え室へ戻す"
          className="absolute -top-2 -left-2 z-20 w-5 h-5 rounded-full bg-neutral-900/95 border border-white/25 text-neutral-300 hover:bg-red-600 hover:text-white hover:border-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
        >
          <X className="w-3 h-3" />
        </button>
      )}

      <div className="rounded-[9.5px] overflow-hidden bg-[#171922] flex flex-col h-full">
        {/* 選手ポートレート */}
        <div className={`relative w-full overflow-hidden bg-[#0e1017] ${isCourt ? 'h-[116px] sm:h-[130px] lg:h-[140px]' : 'h-[98px] sm:h-[106px]'}`}>
          {player.image ? (
            <img
              src={player.image}
              alt={player.name}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300 pointer-events-none"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const sib = e.currentTarget.nextElementSibling as HTMLElement;
                if (sib) sib.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className="absolute inset-0 flex items-center justify-center text-sm font-black bg-[#1e2230] text-neutral-400"
            style={{ display: player.image ? 'none' : 'flex' }}
          >
            {player.name.substring(0, 2)}
          </div>

          {/* ポートレート下部のグラデ */}
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#171922] via-[#171922]/40 to-transparent pointer-events-none" />

          {/* 編成済みチームバッジ（控え室ドック左上：A / B） */}
          {!isCourt && teamBadges && teamBadges.length > 0 && (
            <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 z-10">
              {teamBadges.includes('A') && (
                <span className="px-1 py-0.5 text-[8px] leading-none font-black rounded bg-blue-600 text-white border border-sky-300/70 shadow">
                  A
                </span>
              )}
              {teamBadges.includes('B') && (
                <span className="px-1 py-0.5 text-[8px] leading-none font-black rounded bg-red-600 text-white border border-rose-300/70 shadow">
                  B
                </span>
              )}
            </div>
          )}

          {/* ランクバッジ（右上） */}
          <span
            className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 text-[10px] leading-none font-black rounded border shadow-sm ${getRankBadgeClass(player.rank)}`}
          >
            {player.rank}
          </span>

          {/* ポジションバッジ（右下） */}
          <span
            className={`absolute bottom-1 right-1.5 px-1.5 py-0.5 text-[9px] leading-none font-black rounded border shadow-sm ${getPosBadgeClass(player.position)}`}
          >
            {player.position}
          </span>
        </div>

        {/* ネームプレート＆SKL */}
        <div className="px-2 pt-1 pb-1.5 bg-[#171922] flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-1">
            <h3 className="font-black text-white text-[11px] sm:text-[12px] leading-tight truncate">
              {player.name}
            </h3>
            {player.gender === '男' ? (
              <Mars className="w-2.5 h-2.5 text-sky-400 shrink-0" />
            ) : (
              <Venus className="w-2.5 h-2.5 text-pink-400 shrink-0" />
            )}
          </div>
          <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-amber-300 font-bold">SKL {player.skillScore}</span>
            <span className="text-neutral-500">{player.height}cm</span>
          </div>
        </div>
      </div>
    </div>
  );

  if (isOverlay) {
    return cardBody;
  }

  return (
    <>
      <SkillTooltip skills={player.skills} disabled={isDragging || isDetailOpen}>
        {cardBody}
      </SkillTooltip>

      {/* 選手詳細モーダル（クリックで表示） */}
      <Dialog.Root open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-md bg-[#181a21] border border-[#2f3444] rounded-2xl p-5 shadow-2xl z-50 focus:outline-none max-h-[88vh] overflow-y-auto">
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-20 h-24 rounded-xl p-[2px] shrink-0 ${getFrameClass(player.rank)}`}>
                <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#101218]">
                  <img
                    src={player.image}
                    alt={player.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <Dialog.Title className="text-lg font-black text-white truncate">
                    {player.name}
                  </Dialog.Title>
                  <Dialog.Close className="p-1 rounded-lg bg-[#20232d] text-neutral-400 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </Dialog.Close>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className={`px-2 py-0.5 text-[10px] font-black rounded border ${getRankBadgeClass(player.rank)}`}>
                    {player.rank}
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-black rounded border ${getPosBadgeClass(player.position)}`}>
                    {player.position}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#20232d] text-neutral-300 border border-[#2f3444] flex items-center gap-1">
                    {player.gender === '男' ? (
                      <><Mars className="w-3 h-3 text-sky-400" />男</>
                    ) : (
                      <><Venus className="w-3 h-3 text-pink-400" />女</>
                    )}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    SKL {player.skillScore}
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-2 text-xs text-neutral-400 font-mono">
                  <span>身長 {player.height}cm</span>
                  <span>•</span>
                  <span className="text-yellow-400 font-bold">
                    戦力 {Math.round(calculatePlayerPower(player))}
                  </span>
                </div>
              </div>
            </div>

            {/* 4ステータス */}
            <div className="bg-[#121318] rounded-xl p-3 border border-[#2b2f3d] flex flex-col gap-2 mb-4">
              {statConfigs.map((s) => {
                const pct = Math.min(100, Math.max(0, (s.val.current / s.val.max) * 100));
                const isMax = s.val.current >= s.val.max;
                return (
                  <div key={s.label} className="flex items-center gap-2.5 text-xs">
                    <div className="flex items-center gap-1.5 w-14 shrink-0 text-neutral-400 font-bold">
                      {s.icon}
                      <span>{s.label}</span>
                    </div>
                    <div className="stat-bar flex-1">
                      <div className={`stat-bar-fill ${s.color}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono min-w-[64px] text-right whitespace-nowrap">
                      <span className={isMax ? 'font-black text-yellow-400' : 'font-bold text-white'}>
                        {isMax ? 'MAX' : s.val.current}
                      </span>
                      <span className="text-neutral-500">/{s.val.max}</span>
                    </span>
                  </div>
                );
              })}
            </div>

            {/* スキル一覧 */}
            <div className="flex flex-col gap-2">
              <p className="text-[10px] font-bold tracking-widest uppercase text-neutral-400">
                SKILLS ({player.skills.length})
              </p>
              {player.skills.map((sk, idx) => (
                <div key={idx} className="bg-[#121318] rounded-lg p-2.5 border border-[#2b2f3d]">
                  <p className="text-xs font-bold text-amber-300 mb-1">{sk.name}</p>
                  <p className="text-[11px] text-neutral-300 leading-relaxed whitespace-pre-line">
                    {sk.description}
                  </p>
                </div>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
};
