'use client';

import React, { useState, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  useSensor,
  useSensors,
  PointerSensor,
  DragStartEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { useTeamStore } from '@/store/useTeamStore';
import { calculateTeamPower, calculateMatchBalance } from '@/lib/teamPower';
import { MemberPool } from '@/components/MemberPool';
import { TeamZone } from '@/components/TeamZone';
import { PlayerCard } from '@/components/PlayerCard';
import { PlayerListModal } from '@/components/PlayerListModal';
import { MatchSimulation } from '@/components/MatchSimulation';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shuffle,
  RotateCcw,
  BookOpen,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [arduinoSynced, setArduinoSynced] = useState<boolean>(false);

  const {
    players,
    teamAIds,
    teamBIds,
    movePlayer,
    resetAll,
    shuffleTeams,
    syncPlayers,
    toast,
    clearToast,
  } = useTeamStore();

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
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const playerById = new Map(players.map((p) => [p.id, p]));
  const teamAPlayers = teamAIds
    .map((id) => playerById.get(id))
    .filter((p): p is (typeof players)[number] => Boolean(p));
  const teamBPlayers = teamBIds
    .map((id) => playerById.get(id))
    .filter((p): p is (typeof players)[number] => Boolean(p));

  const powerA = calculateTeamPower(teamAPlayers);
  const powerB = calculateTeamPower(teamBPlayers);
  const hasAnyTeam = powerA !== null || powerB !== null;
  const { rateA, rateB, angle } = calculateMatchBalance(powerA, powerB);

  // 両チーム3名ずつ揃ったら自動で3D試合開始、3人未満になったら中断
  const isMatchActive = teamAPlayers.length === 3 && teamBPlayers.length === 3;

  // 編成・戦力が変わるたびに Mac のサーバ（/api/meter）経由で Arduino（192.168.4.1）へ即時送信
  useEffect(() => {
    if (!mounted || isMatchActive) return;
    fetch('/api/meter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ powerA, powerB }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.arduinoSynced === 'boolean') {
          setArduinoSynced(data.arduinoSynced);
        }
      })
      .catch(() => {
        setArduinoSynced(false);
      });
  }, [mounted, isMatchActive, powerA, powerB]);

  const handleMatchSyncArduino = React.useCallback(
    (liveAngle: number, liveRateA: number) => {
      fetch('/api/meter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          powerA,
          powerB,
          angle: liveAngle,
          rateA: liveRateA,
          hasAnyTeam: true,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (typeof data.arduinoSynced === 'boolean') {
            setArduinoSynced(data.arduinoSynced);
          }
        })
        .catch(() => {
          setArduinoSynced(false);
        });
    },
    [powerA, powerB]
  );

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#121318] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-white/15 border-t-amber-400 rounded-full animate-spin" />
          <p className="text-neutral-400 text-xs font-bold tracking-widest uppercase">Loading...</p>
        </div>
      </div>
    );
  }

  const parseDragId = (dragId: string): { sourceZone: 'pool' | 'teamA' | 'teamB'; playerId: string } => {
    const idx = dragId.indexOf(':');
    if (idx === -1) return { sourceZone: 'pool', playerId: dragId };
    return {
      sourceZone: dragId.slice(0, idx) as 'pool' | 'teamA' | 'teamB',
      playerId: dragId.slice(idx + 1),
    };
  };

  const activePlayer = activeId
    ? playerById.get(parseDragId(activeId).playerId) ?? null
    : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const { sourceZone, playerId } = parseDragId(active.id as string);
    movePlayer(playerId, over.id as 'pool' | 'teamA' | 'teamB', sourceZone);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <main className="min-h-screen bg-[#121318] text-[#f4f4f6] flex flex-col select-none">

        {/* ── ヘッダー＆VS勝率ゲージ ─────────────────── */}
        <header className="relative z-20 bg-[#14161d] border-b border-[#2a2e3b]">
          <div className="max-w-[1520px] mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">

            {/* 左：ロゴ */}
            <div className="flex flex-col leading-none">
              <h1 className="text-xl md:text-2xl font-black italic tracking-tight text-white">
                THE SPIKE
              </h1>
              <span className="text-[10px] font-bold tracking-[0.26em] text-neutral-400 uppercase mt-0.5">
                Team Manager
              </span>
            </div>

            {/* 中央：VS WIN-RATE GAUGE */}
            <div className="order-3 lg:order-2 w-full lg:w-[480px] xl:w-[540px] flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
                <span className="text-sky-400 font-mono">
                  TEAM A <span className="text-white text-xs ml-1">{powerA ?? 'N/A'}</span>
                </span>
                <span className="flex items-center gap-1.5 text-neutral-400 text-[9px] font-mono">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      arduinoSynced ? 'bg-emerald-400' : 'bg-neutral-600'
                    }`}
                    title={arduinoSynced ? 'Arduino 接続中' : 'Arduino 未接続'}
                  />
                  <span>VS WIN-RATE • {hasAnyTeam ? `${angle}°` : '90°'}</span>
                </span>
                <span className="text-rose-400 font-mono">
                  <span className="text-white text-xs mr-1">{powerB ?? 'N/A'}</span> TEAM B
                </span>
              </div>

              <div className="relative h-6 rounded-md overflow-hidden bg-[#1e212b] border border-[#2f3444] flex items-center">
                {/* TEAM A ゲージ */}
                <div
                  className="h-full bg-gradient-to-r from-blue-700 to-sky-500 transition-all duration-500 ease-out flex items-center pl-2.5"
                  style={{ width: `${hasAnyTeam ? rateA : 50}%` }}
                >
                  <span className="text-[11px] font-mono font-black text-white drop-shadow">
                    {hasAnyTeam ? `${rateA}%` : '50%'}
                  </span>
                </div>

                {/* TEAM B ゲージ */}
                <div
                  className="h-full bg-gradient-to-l from-red-700 to-rose-500 transition-all duration-500 ease-out flex items-center justify-end pr-2.5"
                  style={{ width: `${hasAnyTeam ? rateB : 50}%` }}
                >
                  <span className="text-[11px] font-mono font-black text-white drop-shadow">
                    {hasAnyTeam ? `${rateB}%` : '50%'}
                  </span>
                </div>

                {/* 中央 VS バッジ */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#14161d] border border-[#3a4054] text-[10px] font-black italic text-white shadow">
                  VS
                </div>
              </div>
            </div>

            {/* 右：アクションボタン */}
            <div className="order-2 lg:order-3 flex items-center gap-2">
              <button
                onClick={() => setIsRosterOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-md border border-[#323747] bg-[#1d202b] text-neutral-200 hover:bg-[#272b39] hover:border-neutral-400 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                図鑑
              </button>

              <button
                onClick={shuffleTeams}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-md border border-sky-500/40 bg-sky-600/20 text-sky-200 hover:bg-sky-600/35 hover:border-sky-400 transition-colors cursor-pointer tracking-wider uppercase"
              >
                <Shuffle className="w-3.5 h-3.5" />
                SHUFFLE
              </button>

              <button
                onClick={() => setIsResetOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-md border border-rose-500/35 bg-rose-600/15 text-rose-200 hover:bg-rose-600/30 hover:border-rose-400 transition-colors cursor-pointer tracking-wider uppercase"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                RESET
              </button>
            </div>
          </div>
        </header>

        {/* ── 上部：3D自動試合ステージ（3対3揃いで自動開始・減ると中断） ── */}
        <MatchSimulation
          teamA={teamAPlayers}
          teamB={teamBPlayers}
          powerA={powerA ?? 0}
          powerB={powerB ?? 0}
          isActive={isMatchActive}
          onSyncArduino={handleMatchSyncArduino}
        />

        {/* ── 中段：チーム編成（コート背景） ───────────── */}
        <section className="flex-1 court-arena-bg relative flex items-center justify-center px-3 sm:px-6 md:px-10 py-5 md:py-7 overflow-hidden">
          <div className="w-full max-w-[1380px] relative">
            {/* 木目コート本体 */}
            <div className="relative court-wood-floor rounded-lg border-[3px] border-white/90 overflow-visible">

              {/* 左右の3mアタックライン（デスクトップ表示） */}
              <div className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-[33.3%] w-[2px] bg-white/75" />
              <div className="hidden md:block pointer-events-none absolute top-0 bottom-0 right-[33.3%] w-[2px] bg-white/75" />

              {/* センターネット（デスクトップ：縦ネット） */}
              <div className="hidden md:flex pointer-events-none absolute -top-3 -bottom-3 left-1/2 -translate-x-1/2 w-5 z-20 flex-col items-center justify-between">
                {/* 上ポール */}
                <div className="w-3.5 h-3.5 rounded-full bg-neutral-200 border-2 border-neutral-800 shadow-md" />
                {/* ネット本体 */}
                <div className="flex-1 w-4 court-net-mesh bg-black/25 border-x-2 border-white/90 shadow-[0_0_16px_rgba(0,0,0,0.45)]" />
                {/* 下ポール */}
                <div className="w-3.5 h-3.5 rounded-full bg-neutral-200 border-2 border-neutral-800 shadow-md" />
              </div>

              {/* チームA（左コート） / チームB（右コート） */}
              <div className="grid grid-cols-1 md:grid-cols-2 relative z-10">
                <div className="border-b-2 md:border-b-0 border-white/80">
                  <TeamZone
                    zone="teamA"
                    players={teamAPlayers}
                    onRemovePlayer={(id) => movePlayer(id, 'pool', 'teamA')}
                  />
                </div>
                <div>
                  <TeamZone
                    zone="teamB"
                    players={teamBPlayers}
                    onRemovePlayer={(id) => movePlayer(id, 'pool', 'teamB')}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 下部：選手控え室ドック（全選手をA/B両方に配置可能） ── */}
        <MemberPool players={players} teamAIds={teamAIds} teamBIds={teamBIds} />

        {/* ── ドラッグ中オーバーレイ ─────────────────── */}
        <DragOverlay dropAnimation={null}>
          {activePlayer ? <PlayerCard player={activePlayer} variant="court" isOverlay /> : null}
        </DragOverlay>

        {/* ── 選手一覧モーダル（図鑑） ───────────────── */}
        <PlayerListModal
          players={players}
          teamAIds={teamAIds}
          teamBIds={teamBIds}
          isOpen={isRosterOpen}
          onOpenChange={setIsRosterOpen}
        />

        {/* ── リセット確認ダイアログ ─────────────────── */}
        <Dialog.Root open={isResetOpen} onOpenChange={setIsResetOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-md bg-[#181a21] border border-[#2f3444] rounded-xl p-6 shadow-2xl z-50 focus:outline-none">
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                <Dialog.Title className="font-black text-white text-base tracking-wide">
                  編成リセット
                </Dialog.Title>
              </div>
              <Dialog.Description className="text-neutral-400 text-sm leading-relaxed mb-6">
                全選手を「控え室」へ戻します。この操作は取り消せません。
              </Dialog.Description>
              <div className="flex gap-3 justify-end">
                <Dialog.Close asChild>
                  <button className="px-4 py-2 text-xs font-bold text-neutral-400 hover:text-white transition-colors cursor-pointer uppercase">
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  onClick={() => {
                    resetAll();
                    setIsResetOpen(false);
                  }}
                  className="px-4 py-2 text-xs font-bold rounded-md border border-rose-500/40 bg-rose-600/20 text-rose-200 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer uppercase"
                >
                  Reset All
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* ── トースト通知 ─────────────────────────── */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              className="fixed bottom-5 right-5 z-50 max-w-sm"
            >
              <div
                className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-2xl ${
                  toast.type === 'error'
                    ? 'bg-rose-950/95 border-rose-500/40'
                    : 'bg-[#181a21]/95 border-[#383e52]'
                }`}
              >
                {toast.type === 'error' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-xs font-bold text-white leading-relaxed">{toast.message}</p>
                </div>
                <button
                  onClick={clearToast}
                  className="p-0.5 hover:bg-white/10 rounded transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-neutral-400 hover:text-white" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </DndContext>
  );
}
