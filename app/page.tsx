'use client';

import React, { useState, useEffect } from 'react';
import {
  DndContext,
  useSensor,
  useSensors,
  PointerSensor,
  DragEndEvent,
} from '@dnd-kit/core';
import { useTeamStore } from '@/store/useTeamStore';
import { calculateTeamPower, calculateMatchBalance } from '@/lib/teamPower';
import { MemberPool } from '@/components/MemberPool';
import { TeamZone } from '@/components/TeamZone';
import { PlayerListModal } from '@/components/PlayerListModal';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shuffle,
  RotateCcw,
  BookOpen,
  X,
  AlertTriangle,
  CheckCircle2,
  Sword,
  Shield,
  Users,
  Flame,
} from 'lucide-react';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);

  const { players, movePlayer, resetAll, shuffleTeams, syncPlayers, toast, clearToast } = useTeamStore();

  useEffect(() => {
    syncPlayers();
    setMounted(true);
  }, [syncPlayers]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => clearToast(), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast, clearToast]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
          </div>
          <p className="text-blue-300 text-sm font-bold tracking-widest uppercase">Loading...</p>
        </div>
      </div>
    );
  }

  const poolPlayers = players.filter((p) => p.zone === 'pool');
  const teamAPlayers = players.filter((p) => p.zone === 'teamA');
  const teamBPlayers = players.filter((p) => p.zone === 'teamB');

  const powerA = calculateTeamPower(teamAPlayers);
  const powerB = calculateTeamPower(teamBPlayers);
  const hasAnyTeam = powerA !== null || powerB !== null;
  const { rateA, rateB } = calculateMatchBalance(powerA, powerB);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    movePlayer(active.id as string, over.id as 'pool' | 'teamA' | 'teamB');
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <main className="min-h-screen bg-[#070b14] text-[#e8eaf6] flex flex-col relative overflow-hidden select-none">

        {/* ── 背景装飾 ────────────────────────── */}
        <div className="pointer-events-none fixed inset-0 z-0">
          {/* 上部グロー */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-blue-600/8 blur-[120px] rounded-full" />
          {/* 左ブルー */}
          <div className="absolute top-1/3 -left-32 w-64 h-64 bg-blue-800/12 blur-[80px] rounded-full" />
          {/* 右パープル */}
          <div className="absolute bottom-1/4 -right-32 w-64 h-64 bg-purple-800/10 blur-[80px] rounded-full" />
        </div>

        {/* ── ヘッダー ────────────────────────── */}
        <header className="relative z-20 border-b border-[#1e3058] bg-[#070b14]/95 backdrop-blur-xl">
          {/* ゴールドライン */}
          <div className="h-0.5 bg-gradient-to-r from-transparent via-yellow-500/60 to-transparent" />

          <div className="max-w-[1800px] mx-auto px-6 py-3 flex items-center justify-between gap-4">
            {/* ロゴ */}
            <div className="flex items-center gap-4">
              <div className="relative w-10 h-10 flex items-center justify-center">
                <div className="absolute inset-0 bg-yellow-500/10 rounded-lg border border-yellow-500/30 rotate-45 scale-75" />
                <Sword className="w-5 h-5 text-yellow-400 relative z-10" />
              </div>
              <div>
                <h1 className="game-title text-xl md:text-2xl">
                  THE SPIKE
                </h1>
                <p className="text-[10px] text-[#445577] font-bold tracking-[0.2em] uppercase">
                  Team Manager
                </p>
              </div>
            </div>

            {/* ステータスバー */}
            <div className="hidden lg:flex items-center gap-6">
              <div className="flex items-center gap-2 text-xs">
                <Users className="w-4 h-4 text-blue-400" />
                <span className="text-[#8899bb]">選手数</span>
                <span className="font-bold text-white">{players.length}</span>
              </div>
              <div className="w-px h-5 bg-[#1e3058]" />
              <div className="flex items-center gap-2 text-xs">
                <Flame className="w-4 h-4 text-orange-400" />
                <span className="text-[#8899bb]">編成済</span>
                <span className="font-bold text-orange-300">{teamAPlayers.length + teamBPlayers.length}</span>
              </div>
              <div className="w-px h-5 bg-[#1e3058]" />
              <div className="flex items-center gap-2 text-xs">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span className="text-[#8899bb]">控室</span>
                <span className="font-bold text-emerald-300">{poolPlayers.length}</span>
              </div>
            </div>

            {/* アクションボタン */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsRosterOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold rounded border border-[#1e3058] bg-[#0d1426]/80 text-[#8899bb] hover:border-blue-500/40 hover:text-blue-300 hover:bg-blue-500/5 transition-all duration-200 cursor-pointer tracking-wider uppercase"
              >
                <BookOpen className="w-3.5 h-3.5" />
                図鑑
              </button>

              <button
                onClick={shuffleTeams}
                className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold rounded border border-blue-500/30 bg-blue-500/8 text-blue-400 hover:bg-blue-500/15 hover:border-blue-400/50 hover:text-blue-300 transition-all duration-200 cursor-pointer tracking-wider uppercase"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Shuffle
              </button>

              <button
                onClick={() => setIsResetOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold rounded border border-red-500/25 bg-red-500/5 text-red-400 hover:bg-red-500/12 hover:border-red-400/40 transition-all duration-200 cursor-pointer tracking-wider uppercase"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-[#1e3058] to-transparent" />
        </header>

        {/* ── メインコンテンツ ─────────────────── */}
        <div className="relative z-10 flex-1 max-w-[1800px] w-full mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">

          {/* ページタイトル */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-1 h-8 bg-gradient-to-b from-yellow-400 to-orange-500 rounded-full" />
              <div>
                <h2 className="text-lg font-black text-white tracking-wide">チーム編成</h2>
                <p className="text-[10px] text-[#445577] tracking-widest uppercase">Battle Formation</p>
              </div>
            </div>
            <div className="flex-1 h-px bg-gradient-to-r from-[#1e3058]/80 to-transparent" />
          </div>

          {/* 3カラムレイアウト: チームA | 控室 | チームB */}
          <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr_340px] gap-6 items-start">

            {/* チームA */}
            <TeamZone zone="teamA" players={teamAPlayers} winRate={hasAnyTeam ? rateA : null} />

            {/* 選手控室（中央・メイン） */}
            <MemberPool players={poolPlayers} />

            {/* チームB */}
            <TeamZone zone="teamB" players={teamBPlayers} winRate={hasAnyTeam ? rateB : null} />
          </div>
        </div>

        {/* ── 選手一覧モーダル ──────────────────── */}
        <PlayerListModal players={players} isOpen={isRosterOpen} onOpenChange={setIsRosterOpen} />

        {/* ── リセット確認ダイアログ ─────────────── */}
        <Dialog.Root open={isResetOpen} onOpenChange={setIsResetOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 animate-in fade-in duration-200" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-md bg-[#0d1426] border border-[#1e3058] rounded-xl p-6 shadow-2xl z-50 animate-in fade-in-0 zoom-in-95 duration-200 focus:outline-none">
              <div className="h-0.5 bg-gradient-to-r from-red-500/50 to-transparent mb-5 -mx-6 -mt-6 rounded-t-xl" />
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400 shrink-0" />
                <Dialog.Title className="font-black text-white text-lg tracking-wide">
                  編成リセット
                </Dialog.Title>
              </div>
              <Dialog.Description className="text-[#8899bb] text-sm leading-relaxed mb-6">
                全選手を「選手控室」へ戻します。この操作は取り消せません。
              </Dialog.Description>
              <div className="flex gap-3 justify-end">
                <Dialog.Close asChild>
                  <button className="px-5 py-2 text-xs font-bold text-[#8899bb] hover:text-white transition-colors cursor-pointer tracking-wider uppercase">
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  onClick={() => { resetAll(); setIsResetOpen(false); }}
                  className="px-5 py-2 text-xs font-bold rounded border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-200 cursor-pointer tracking-wider uppercase"
                >
                  Reset All
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* ── トースト通知 ──────────────────────── */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="fixed bottom-6 right-6 z-50 max-w-sm"
            >
              <div className={`flex items-start gap-3 p-4 rounded-lg border backdrop-blur-xl shadow-2xl ${
                toast.type === 'error'
                  ? 'bg-red-950/80 border-red-500/30'
                  : 'bg-[#0d1426]/95 border-blue-500/30'
              }`}>
                {toast.type === 'error'
                  ? <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  : <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                }
                <div className="flex-1">
                  <p className="font-bold text-xs text-white mb-0.5">
                    {toast.type === 'error' ? 'ERROR' : 'NOTICE'}
                  </p>
                  <p className="text-[11px] text-[#8899bb] leading-relaxed">{toast.message}</p>
                </div>
                <button onClick={clearToast} className="p-0.5 hover:bg-white/10 rounded transition-all cursor-pointer">
                  <X className="w-4 h-4 text-[#445577] hover:text-white" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </DndContext>
  );
}
