'use client';

import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Player } from '@/data/players';
import { SkillTooltip } from './SkillTooltip';
import { motion, AnimatePresence } from 'framer-motion';
import { Mars, Venus, ChevronDown, Award, Shield, Zap, Sparkles, GripVertical } from 'lucide-react';

interface PlayerCardProps {
  player: Player;
  compact?: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, compact = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: player.id });

  const style: React.CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, cursor: 'grabbing', zIndex: 999 }
    : { cursor: 'grab' };

  const getStatPercent = (current: number, max: number) =>
    Math.min(100, Math.max(0, (current / max) * 100));

  const getRankCardClass = (rank: string) => {
    switch (rank) {
      case 'S+': return 'rank-splus-card';
      case 'S':  return 'rank-s-card';
      case 'S-': return 'rank-sminus-card';
      default:   return '';
    }
  };

  const getRankBadge = (rank: string) => {
    switch (rank) {
      case 'S+': return 'bg-gradient-to-r from-yellow-400/20 to-amber-500/10 text-yellow-400 border-yellow-500/40';
      case 'S':  return 'bg-slate-500/15 text-slate-300 border-slate-400/30';
      case 'S-': return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
      default:   return 'bg-slate-700/20 text-slate-400 border-slate-600/30';
    }
  };

  const getPosBadge = (pos: string) => {
    switch (pos) {
      case 'WS': return 'text-red-400 bg-red-500/12 border-red-500/30';
      case 'MB': return 'text-purple-400 bg-purple-500/12 border-purple-500/30';
      case 'Se': return 'text-cyan-400 bg-cyan-500/12 border-cyan-500/30';
      default:   return 'text-slate-400 bg-slate-500/12 border-slate-500/30';
    }
  };

  const getPosLeftBorder = (pos: string) => {
    switch (pos) {
      case 'WS': return 'border-l-red-400';
      case 'MB': return 'border-l-purple-400';
      case 'Se': return 'border-l-cyan-400';
      default:   return 'border-l-slate-500';
    }
  };

  const statConfigs = [
    { label: 'ATK', val: player.attack,  icon: <Sparkles className="w-3 h-3" />, color: 'bg-gradient-to-r from-red-500 to-red-400' },
    { label: 'DEF', val: player.defense, icon: <Shield className="w-3 h-3" />,   color: 'bg-gradient-to-r from-blue-500 to-blue-400' },
    { label: 'SPD', val: player.speed,   icon: <Zap className="w-3 h-3" />,      color: 'bg-gradient-to-r from-amber-500 to-yellow-400' },
    { label: 'JMP', val: player.jump,    icon: <Award className="w-3 h-3" />,    color: 'bg-gradient-to-r from-emerald-500 to-green-400' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      className="w-full"
    >
      <SkillTooltip skills={player.skills} disabled={isDragging}>
        <div
          ref={setNodeRef}
          style={style}
          {...listeners}
          {...attributes}
          onClick={() => { if (!isDragging) setIsExpanded(!isExpanded); }}
          className={`
            group relative overflow-hidden rounded-lg border border-[#1e3058] bg-[#0d1426]/80
            backdrop-blur-sm transition-all duration-250 select-none player-card-hover
            border-l-[3px] ${getPosLeftBorder(player.position)}
            ${getRankCardClass(player.rank)}
            ${isDragging ? 'opacity-40 scale-[1.03] shadow-[0_0_30px_rgba(74,143,255,0.3)] border-blue-500/50' : ''}
          `}
        >
          {/* S+ シマー */}
          {player.rank === 'S+' && !isDragging && (
            <div className="absolute inset-0 shimmer-gold-anim pointer-events-none" />
          )}

          {/* ドラッグハンドル */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-30 transition-opacity pointer-events-none">
            <GripVertical className="w-3 h-3 text-[#8899bb]" />
          </div>

          <div className="p-3 flex flex-col gap-2">
            {/* メインレイアウト */}
            <div className="flex items-center gap-3">
              {/* 大きめ画像 */}
              <div className={`relative shrink-0 rounded overflow-hidden border border-[#1e3058] bg-[#070b14] shadow-lg
                ${compact ? 'w-12 h-12' : 'w-16 h-16'}
              `}>
                {player.image ? (
                  <img
                    src={player.image}
                    alt={player.name}
                    className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-500 pointer-events-none"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                      const sib = e.currentTarget.nextElementSibling as HTMLElement;
                      if (sib) sib.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className="absolute inset-0 flex items-center justify-center text-xs font-bold bg-[#111c35] text-[#445577]"
                  style={{ display: player.image ? 'none' : 'flex' }}
                >
                  {player.name.substring(0, 2)}
                </div>

                {/* ランクオーバーレイ（右下） */}
                <div className={`absolute bottom-0.5 right-0.5 text-[7px] font-black px-1 py-0.5 rounded ${getRankBadge(player.rank)} border`}>
                  {player.rank}
                </div>
              </div>

              {/* 名前・バッジ */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <h3 className="font-black text-white text-[13px] tracking-wide truncate group-hover:text-blue-100 transition-colors">
                    {player.name}
                  </h3>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#445577] shrink-0 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPosBadge(player.position)}`}>
                    {player.position}
                  </span>
                  <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded border border-[#1e3058] bg-[#070b14]/60 text-[#8899bb]">
                    {player.gender === '男'
                      ? <><Mars className="w-2.5 h-2.5 text-blue-400" /><span>男</span></>
                      : <><Venus className="w-2.5 h-2.5 text-pink-400" /><span>女</span></>
                    }
                  </span>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
                    SKL {player.skillScore}
                  </span>
                  <span className="text-[9px] font-mono text-[#445577] ml-auto">{player.height}cm</span>
                </div>
              </div>
            </div>

            {/* 展開パネル */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="pt-2.5 border-t border-[#1e3058]/60 flex flex-col gap-2">
                    {/* ステータスバー */}
                    <div className="bg-[#070b14]/60 rounded p-2 border border-[#1e3058]/50 flex flex-col gap-1.5">
                      {statConfigs.map((s, i) => {
                        const pct = getStatPercent(s.val.current, s.val.max);
                        const isMax = s.val.current >= s.val.max;
                        return (
                          <div key={i} className="flex items-center gap-2 text-[10px]">
                            <span className="text-[#445577] w-8 font-bold shrink-0">{s.label}</span>
                            <div className="stat-bar flex-1">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.5, ease: 'easeOut', delay: i * 0.05 }}
                                className={`stat-bar-fill ${s.color}`}
                              />
                            </div>
                            <span className="font-mono min-w-[56px] text-right shrink-0 whitespace-nowrap">
                              <span className={isMax ? 'font-black text-yellow-400' : 'font-bold text-white'}>
                                {isMax ? 'MAX' : s.val.current}
                              </span>
                              <span className="text-[#64748b]">/{s.val.max}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* スキル */}
                    <div className="flex flex-wrap gap-1">
                      {player.skills.map((sk, idx) => (
                        <span key={idx} className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/8 text-blue-300/80 border border-blue-500/15 font-medium">
                          {sk.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </SkillTooltip>
    </motion.div>
  );
};
