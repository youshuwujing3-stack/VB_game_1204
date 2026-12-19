'use client';

import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Player, POSITION_ORDER, RANK_ORDER, getPlayerReading } from '@/data/players';
import { X, Database, Sparkles, Shield, Zap, Award } from 'lucide-react';

interface PlayerListModalProps {
  players: Player[];
  teamAIds: string[];
  teamBIds: string[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PlayerListModal: React.FC<PlayerListModalProps> = ({
  players,
  teamAIds,
  teamBIds,
  isOpen,
  onOpenChange,
}) => {
  const sortedPlayers = [...players].sort((a, b) => {
    const orderA = POSITION_ORDER[a.position];
    const orderB = POSITION_ORDER[b.position];
    if (orderA !== orderB) return orderA - orderB;

    const rankA = RANK_ORDER[a.rank];
    const rankB = RANK_ORDER[b.rank];
    if (rankA !== rankB) return rankA - rankB;

    return getPlayerReading(a).localeCompare(getPlayerReading(b), 'ja');
  });

  const getRankBadge = (rank: string) => {
    switch (rank) {
      case 'S+': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'S':  return 'text-slate-300 bg-slate-500/10 border-slate-400/25';
      case 'S-': return 'text-orange-400 bg-orange-500/10 border-orange-500/25';
      default:   return 'text-slate-400 bg-slate-700/10 border-slate-600/25';
    }
  };

  const getPosBadge = (pos: string) => {
    switch (pos) {
      case 'WS': return 'text-red-400 bg-red-500/10 border-red-500/25';
      case 'MB': return 'text-purple-400 bg-purple-500/10 border-purple-500/25';
      case 'Se': return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25';
      default:   return 'text-slate-400 border-slate-600/25';
    }
  };

  const getPlayerStatus = (id: string) => {
    const inA = teamAIds.includes(id);
    const inB = teamBIds.includes(id);
    if (inA && inB) {
      return { label: 'Team A & B', cls: 'text-amber-300 bg-amber-500/15 border-amber-500/35' };
    }
    if (inA) {
      return { label: 'Team A', cls: 'text-blue-400 bg-blue-500/10 border-blue-500/25' };
    }
    if (inB) {
      return { label: 'Team B', cls: 'text-red-400 bg-red-500/10 border-red-500/25' };
    }
    return { label: '控室', cls: 'text-[#445577] bg-[#070b14] border-[#1e3058]' };
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 animate-in fade-in duration-200" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] max-w-6xl bg-[#070b14] border border-[#1e3058] rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.8)] z-50 max-h-[88vh] flex flex-col animate-in fade-in-0 zoom-in-95 duration-200 focus:outline-none overflow-hidden">

          {/* 上部カラーライン */}
          <div className="h-0.5 bg-gradient-to-r from-blue-500/70 via-purple-500/50 to-red-500/30" />

          {/* ヘッダー */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e3058]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded border border-blue-500/30 bg-blue-500/8 flex items-center justify-center">
                <Database className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <Dialog.Title className="font-black text-white text-lg tracking-wide">PLAYER ROSTER</Dialog.Title>
                <p className="text-[10px] text-[#445577] tracking-widest uppercase">全{sortedPlayers.length}名 選手データ</p>
              </div>
            </div>
            <Dialog.Close className="w-8 h-8 rounded border border-[#1e3058] bg-[#0d1426] flex items-center justify-center text-[#445577] hover:border-[#3b6fd4] hover:text-white transition-all cursor-pointer">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          {/* テーブル */}
          <div className="overflow-auto flex-1">
            <table className="w-full text-left border-collapse text-[11px] select-none">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[#1e3058] bg-[#0d1426] text-[#445577] font-bold tracking-[0.15em] uppercase text-[9px]">
                  <th className="px-5 py-3 min-w-[160px]">選手</th>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Pos</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">性別</th>
                  <th className="px-4 py-3">身長</th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-red-400" />ATK</span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1"><Shield className="w-3 h-3 text-blue-400" />DEF</span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" />SPD</span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1"><Award className="w-3 h-3 text-emerald-400" />JMP</span>
                  </th>
                  <th className="px-4 py-3 text-center">Skills</th>
                </tr>
              </thead>
              <tbody>
                {sortedPlayers.map((player, i) => (
                  <tr
                    key={player.id}
                    className={`border-b border-[#1e3058]/40 hover:bg-blue-500/5 transition-colors ${i % 2 === 0 ? 'table-row-even' : 'table-row-odd'}`}
                  >
                    {/* 選手名 */}
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-9 h-9 rounded overflow-hidden border border-[#1e3058] bg-[#070b14] shrink-0">
                          {player.image ? (
                            <img
                              src={player.image}
                              alt={player.name}
                              className="w-full h-full object-cover object-top"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                                const sib = e.currentTarget.nextElementSibling as HTMLElement;
                                if (sib) sib.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#445577] bg-[#111c35]"
                            style={{ display: player.image ? 'none' : 'flex' }}
                          >
                            {player.name.substring(0, 1)}
                          </div>
                        </div>
                        <span className="font-bold text-white text-[12px] hover:text-blue-200 transition-colors">{player.name}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${getRankBadge(player.rank)}`}>
                        {player.rank}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPosBadge(player.position)}`}>
                        {player.position}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {(() => {
                        const st = getPlayerStatus(player.id);
                        return (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${st.cls}`}>
                            {st.label}
                          </span>
                        );
                      })()}
                    </td>

                    <td className="px-4 py-3 text-[#8899bb]">{player.gender}</td>
                    <td className="px-4 py-3 font-mono text-[#8899bb]">{player.height}</td>

                    {[player.attack, player.defense, player.speed, player.jump].map((stat, idx) => {
                      const isMax = stat.current >= stat.max;
                      return (
                        <td key={idx} className="px-4 py-3 font-mono whitespace-nowrap">
                          <span className={isMax ? 'text-yellow-400 font-black' : 'text-white font-bold'}>
                            {isMax ? 'MAX' : stat.current}
                          </span>
                          <span className="text-[#64748b]">/{stat.max}</span>
                        </td>
                      );
                    })}

                    <td className="px-4 py-3 text-center">
                      <span className="font-mono font-black text-blue-300">{player.skills.length}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* フッター */}
          <div className="px-6 py-3 border-t border-[#1e3058] bg-[#0d1426]/60 flex items-center justify-between">
            <p className="text-[10px] text-[#445577] tracking-wider">Total: {sortedPlayers.length} Players</p>
            <Dialog.Close className="text-[10px] font-bold text-[#445577] hover:text-white transition-colors cursor-pointer tracking-widest uppercase px-4 py-1.5 border border-[#1e3058] rounded hover:border-[#3b6fd4]">
              Close
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
