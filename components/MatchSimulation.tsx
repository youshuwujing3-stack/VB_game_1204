'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player } from '@/data/players';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Trophy, Zap, PauseCircle } from 'lucide-react';

interface MatchSimulationProps {
  teamA: Player[];
  teamB: Player[];
  powerA: number;
  powerB: number;
  isActive: boolean; // 両チーム3名揃ったら true（自動で試合開始）、減ったら false（中断）
  onSyncArduino: (angle: number, rateA: number) => void;
}

type Pose = 'idle' | 'serve' | 'receive' | 'toss' | 'run' | 'jump_spike' | 'block' | 'celebrate';
type Side = 'A' | 'B';
type SpritePoseKey = 'idle' | 'serve' | 'receive' | 'toss' | 'spike';

interface PlayerSpriteSet {
  idle?: HTMLImageElement;
  serve?: HTMLImageElement;
  receive?: HTMLImageElement;
  toss?: HTMLImageElement;
  spike?: HTMLImageElement;
  fallback?: HTMLImageElement;
}

/**
 * 3Dワールド座標:
 *   x: -9.0 (TEAM A エンドライン) 〜 0 (ネット) 〜 +9.0 (TEAM B エンドライン)
 *   y: 0 (床) 〜 +5.0 (空中高さ)
 *   z: -4.5 (手前サイドライン) 〜 0 (中央) 〜 +4.5 (奥サイドライン)
 */
interface SimPlayer3D {
  player: Player;
  side: Side;
  slotIndex: number;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  pose: Pose;
  poseTimer: number;
  facing: 1 | -1;
}

interface CutInInfo {
  id: number;
  player: Player;
  side: Side;
  skillName: string;
}

interface Ball3D {
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  peakHeight: number;
  t: number;
  duration: number;
  isSpike: boolean;
  isSPlus: boolean;
  trail: { x: number; y: number; z: number }[];
}

interface Impact3D {
  x: number;
  y: number;
  z: number;
  color: string;
  life: number;
  maxLife: number;
}

const WIN_SCORE = 5;
const CANVAS_W = 1200;
const CANVAS_H = 440;

// 3D透視投影パラメータ（少し上から見下ろすアリーナカメラ）
const CAM_Y = 4.6;
const CAM_Z = -14.8;
const FOCAL = 820;
const HORIZON_Y = 104;

function project3D(x: number, y: number, z: number): { sx: number; sy: number; scale: number } {
  const depth = Math.max(2.5, z - CAM_Z);
  const scale = FOCAL / depth;
  const sx = CANVAS_W / 2 + x * scale;
  const sy = HORIZON_Y + (CAM_Y - y) * scale;
  return { sx, sy, scale };
}

function resolveSpriteKey(pose: Pose): SpritePoseKey {
  switch (pose) {
    case 'serve':
      return 'serve';
    case 'receive':
      return 'receive';
    case 'toss':
    case 'block':
      return 'toss';
    case 'jump_spike':
      return 'spike';
    default:
      return 'idle';
  }
}

function pickRole(team: SimPlayer3D[], pos: 'WS' | 'MB' | 'Se'): SimPlayer3D {
  return team.find((p) => p.player.position === pos) ?? team[0];
}

/**
 * 3Dコート（木目フロア・白線・アタックライン・背景アリーナ）を描画
 */
function draw3DCourt(ctx: CanvasRenderingContext2D, elapsed: number) {
  // アリーナ背景（上部ダーク＆左右スポットライト）
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, '#0b0e16');
  skyGrad.addColorStop(0.45, '#151b29');
  skyGrad.addColorStop(1, '#1d2230');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 左右アリーナスポットライト
  const spotA = ctx.createRadialGradient(280, 60, 10, 280, 170, 340);
  spotA.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
  spotA.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = spotA;
  ctx.fillRect(0, 0, CANVAS_W / 2, CANVAS_H);

  const spotB = ctx.createRadialGradient(CANVAS_W - 280, 60, 10, CANVAS_W - 280, 170, 340);
  spotB.addColorStop(0, 'rgba(220, 38, 38, 0.28)');
  spotB.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = spotB;
  ctx.fillRect(CANVAS_W / 2, 0, CANVAS_W / 2, CANVAS_H);

  // 外周フロア（青＝TEAM A側 / 赤＝TEAM B側）
  const drawQuad = (
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    p4: [number, number, number],
    fill: string | CanvasGradient
  ) => {
    const a = project3D(...p1);
    const b = project3D(...p2);
    const c = project3D(...p3);
    const d = project3D(...p4);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.closePath();
    ctx.fill();
  };

  drawQuad([-13, 0, 7], [0, 0, 7], [0, 0, -6.5], [-13, 0, -6.5], 'rgba(29, 78, 137, 0.55)');
  drawQuad([0, 0, 7], [13, 0, 7], [13, 0, -6.5], [0, 0, -6.5], 'rgba(137, 29, 46, 0.55)');

  // 3D木目コート本体（x: -9..9, z: -4.5..4.5）
  const backY = project3D(0, 0, 4.5).sy;
  const frontY = project3D(0, 0, -4.5).sy;
  const woodGrad = ctx.createLinearGradient(0, backY, 0, frontY);
  woodGrad.addColorStop(0, '#a66e3a');
  woodGrad.addColorStop(0.5, '#c88b4e');
  woodGrad.addColorStop(1, '#d89d60');
  drawQuad([-9, 0, 4.5], [9, 0, 4.5], [9, 0, -4.5], [-9, 0, -4.5], woodGrad);

  // 木目板のパースライン
  ctx.strokeStyle = 'rgba(75, 38, 10, 0.16)';
  ctx.lineWidth = 1;
  for (let x = -8; x <= 8; x += 1) {
    const pBack = project3D(x, 0, 4.5);
    const pFront = project3D(x, 0, -4.5);
    ctx.beginPath();
    ctx.moveTo(pBack.sx, pBack.sy);
    ctx.lineTo(pFront.sx, pFront.sy);
    ctx.stroke();
  }

  // 白いコートライン（外枠・センター・3mアタックライン）
  const drawLine3D = (
    p1: [number, number, number],
    p2: [number, number, number],
    width = 2.5,
    color = 'rgba(255,255,255,0.92)'
  ) => {
    const a = project3D(...p1);
    const b = project3D(...p2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  };

  drawLine3D([-9, 0, 4.5], [9, 0, 4.5], 2);
  drawLine3D([-9, 0, -4.5], [9, 0, -4.5], 3.5);
  drawLine3D([-9, 0, 4.5], [-9, 0, -4.5], 3);
  drawLine3D([9, 0, 4.5], [9, 0, -4.5], 3);
  drawLine3D([0, 0, 4.5], [0, 0, -4.5], 2.5);
  // 3m アタックライン
  drawLine3D([-3, 0, 4.5], [-3, 0, -4.5], 2, 'rgba(255,255,255,0.75)');
  drawLine3D([3, 0, 4.5], [3, 0, -4.5], 2, 'rgba(255,255,255,0.75)');

  // わずかなアリーナ天井照明ドット
  ctx.fillStyle = `rgba(255, 255, 255, ${0.14 + Math.sin(elapsed * 2) * 0.03})`;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(CANVAS_W / 2 + i * 165, 22, 26, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * 3Dセンターネットを描画（奥ポール → 網目 → 手前ポール）
 */
function draw3DNet(ctx: CanvasRenderingContext2D, netShake: number, elapsed: number) {
  const shakeX = Math.sin(elapsed * 45) * netShake * 0.015;
  const netTopY = 2.45;
  const netBotY = 1.15;

  // 奥ポール（z = +4.8）
  const backBase = project3D(0, 0, 4.8);
  const backTop = project3D(0, netTopY + 0.15, 4.8);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(backBase.sx, backBase.sy);
  ctx.lineTo(backTop.sx, backTop.sy);
  ctx.stroke();

  // ネット面（半透明＋格子メッシュ）
  const tl = project3D(shakeX, netTopY, 4.6);
  const tr = project3D(shakeX, netTopY, -4.6);
  const br = project3D(shakeX, netBotY, -4.6);
  const bl = project3D(shakeX, netBotY, 4.6);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy);
  ctx.lineTo(tr.sx, tr.sy);
  ctx.lineTo(br.sx, br.sy);
  ctx.lineTo(bl.sx, bl.sy);
  ctx.closePath();
  ctx.fill();

  // 縦の網目
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1;
  for (let z = -4.4; z <= 4.4; z += 0.55) {
    const p1 = project3D(shakeX, netTopY, z);
    const p2 = project3D(shakeX, netBotY, z);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  }
  // 横の網目
  for (let y = netBotY; y <= netTopY; y += 0.22) {
    const p1 = project3D(shakeX, y, 4.6);
    const p2 = project3D(shakeX, y, -4.6);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  }

  // 上部白帯
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy);
  ctx.lineTo(tr.sx, tr.sy);
  ctx.stroke();

  // 手前ポール（z = -4.8）
  const frontBase = project3D(0, 0, -4.8);
  const frontTop = project3D(0, netTopY + 0.15, -4.8);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(frontBase.sx, frontBase.sy);
  ctx.lineTo(frontTop.sx, frontTop.sy);
  ctx.stroke();
}

/**
 * 3D空間上にポーズ別透過スプライトを描画
 */
function draw3DPlayerSprite(
  ctx: CanvasRenderingContext2D,
  sp: SimPlayer3D,
  sprites: PlayerSpriteSet | undefined,
  elapsed: number
) {
  const { x, y, z, pose, facing, side, player } = sp;
  const isA = side === 'A';
  const isSPlus = player.rank === 'S+';

  const ground = project3D(x, 0, z);
  const pos = project3D(x, y, z);

  // 身長（ワールド単位で約 2.1〜2.55m 相当の視認サイズ）× 3Dパーススケール
  const heightFactor = 2.05 + ((Math.min(205, Math.max(155, player.height)) - 155) / 50) * 0.45;
  let drawH = heightFactor * pos.scale;

  // 3D床影＆チームカラーリング
  const shadowScale = Math.max(0.35, 1 - y / 3.5);
  const ringRx = 0.62 * ground.scale * shadowScale;
  const ringRy = 0.2 * ground.scale * shadowScale;
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(ground.sx, ground.sy, ringRx, ringRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isA ? 'rgba(96, 165, 250, 0.8)' : 'rgba(248, 113, 113, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ground.sx, ground.sy, ringRx * 1.15, ringRy * 1.15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // スプライト取得
  const key = resolveSpriteKey(pose);
  const candidate = sprites?.[key];
  const idleImg = sprites?.idle;
  const spriteImg =
    candidate && candidate.complete && candidate.naturalWidth > 0
      ? candidate
      : idleImg && idleImg.complete && idleImg.naturalWidth > 0
        ? idleImg
        : null;

  let offsetY = 0;
  let tilt = 0;
  if (pose === 'idle') {
    offsetY = Math.sin(elapsed * 4.5 + sp.slotIndex * 1.7) * 2;
  } else if (pose === 'run') {
    offsetY = -Math.abs(Math.sin(elapsed * 16)) * 6;
    tilt = 0.08;
  } else if (pose === 'receive') {
    drawH *= 0.86;
    offsetY = 3;
  } else if (pose === 'jump_spike' || pose === 'block') {
    drawH *= 1.08;
  } else if (pose === 'celebrate') {
    offsetY = -Math.abs(Math.sin(elapsed * 10)) * 16;
  }

  ctx.save();
  ctx.translate(pos.sx, pos.sy + offsetY);
  ctx.scale(facing, 1);
  if (tilt !== 0) ctx.rotate(tilt);

  if (isSPlus && (pose === 'jump_spike' || pose === 'serve')) {
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 22;
  } else if (pose === 'block') {
    ctx.shadowColor = isA ? '#60a5fa' : '#f87171';
    ctx.shadowBlur = 14;
  }

  if (spriteImg) {
    const aspect = spriteImg.naturalWidth / spriteImg.naturalHeight;
    const drawW = drawH * aspect;
    ctx.drawImage(spriteImg, -drawW / 2, -drawH, drawW, drawH);
  } else {
    const fb = sprites?.fallback;
    const r = Math.max(18, 0.52 * pos.scale);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -r - 12, r, 0, Math.PI * 2);
    ctx.clip();
    if (fb && fb.complete && fb.naturalWidth > 0) {
      ctx.scale(facing, 1);
      ctx.drawImage(fb, -r, -r * 2 - 12, r * 2, r * 2);
    }
    ctx.restore();
  }
  ctx.restore();

  // 足元ネームタグ
  ctx.save();
  const fontSize = Math.max(9, Math.min(12, Math.round(0.2 * ground.scale)));
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  const tagW = Math.max(46, ctx.measureText(player.name).width + 12);
  const tagH = fontSize + 7;
  ctx.fillStyle = isA ? 'rgba(23, 37, 84, 0.88)' : 'rgba(69, 10, 10, 0.88)';
  ctx.strokeStyle = isA ? 'rgba(96, 165, 250, 0.7)' : 'rgba(252, 165, 165, 0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(ground.sx - tagW / 2, ground.sy + ringRy + 3, tagW, tagH, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(player.name, ground.sx, ground.sy + ringRy + 3 + fontSize + 1);
  ctx.restore();
}

/**
 * 3Dバレーボール（床影＋軌跡＋本体）を描画
 */
function draw3DBall(ctx: CanvasRenderingContext2D, ball: Ball3D, elapsed: number) {
  // ボールの床影
  const g = project3D(ball.x, 0, ball.z);
  const shScale = Math.max(0.3, 1 - ball.y / 5.5);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(g.sx, g.sy, 0.26 * g.scale * shScale, 0.09 * g.scale * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // 軌跡トレイル
  if (ball.trail.length > 1) {
    for (let i = 1; i < ball.trail.length; i++) {
      const p1 = project3D(ball.trail[i - 1].x, ball.trail[i - 1].y, ball.trail[i - 1].z);
      const p2 = project3D(ball.trail[i].x, ball.trail[i].y, ball.trail[i].z);
      const alpha = (i / ball.trail.length) * (ball.isSpike ? 0.8 : 0.35);
      ctx.strokeStyle = ball.isSPlus
        ? `rgba(250, 204, 21, ${alpha})`
        : ball.isSpike
          ? `rgba(251, 146, 60, ${alpha})`
          : `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = Math.max(1.5, (i / ball.trail.length) * (ball.isSpike ? 12 : 5));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
  }

  // ボール本体
  const bp = project3D(ball.x, ball.y, ball.z);
  const r = Math.max(6, 0.21 * bp.scale);
  ctx.save();
  ctx.translate(bp.sx, bp.sy);
  ctx.rotate(elapsed * (ball.isSpike ? 18 : 6));
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, -0.6, 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 2.5, 4.4);
  ctx.stroke();
  ctx.restore();
}

export const MatchSimulation: React.FC<MatchSimulationProps> = ({
  teamA,
  teamB,
  powerA,
  powerB,
  isActive,
  onSyncArduino,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [winner, setWinner] = useState<Side | null>(null);
  const [commentary, setCommentary] = useState('両チーム3名ずつ揃うと自動で3D試合が開始されます');
  const [cutIn, setCutIn] = useState<CutInInfo | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  // 編成メンバーが変わったら自動リセット＆開始
  const lineupSignature = `${teamA.map((p) => p.id).join(',')}|${teamB.map((p) => p.id).join(',')}`;

  const triggerCutIn = useCallback((player: Player, side: Side) => {
    const skillName = player.skills[0]?.name ?? 'パワースパイク';
    const id = Date.now() + Math.random();
    setCutIn({ id, player, side, skillName });
    setTimeout(() => {
      setCutIn((prev) => (prev && prev.id === id ? null : prev));
    }, 1100);
  }, []);

  const pushLiveMomentum = useCallback(
    (a: number, b: number, finalWinner: Side | null) => {
      if (finalWinner === 'A') {
        onSyncArduino(180, 100);
        return;
      }
      if (finalWinner === 'B') {
        onSyncArduino(0, 0);
        return;
      }
      const baseRatio = powerA / Math.max(1, powerA + powerB);
      const scoreShift = (a - b) * 0.08;
      const liveRatio = Math.min(0.95, Math.max(0.05, baseRatio + scoreShift));
      onSyncArduino(Math.round(liveRatio * 180), Math.round(liveRatio * 100));
    },
    [powerA, powerB, onSyncArduino]
  );

  // 人数が3人未満になったら試合を中断＆状態リセット
  useEffect(() => {
    setScoreA(0);
    setScoreB(0);
    setWinner(null);
    setCutIn(null);
    if (!isActive) {
      setCommentary(
        `試合待機中（TEAM A ${teamA.length}/3 ・ TEAM B ${teamB.length}/3）— 両チーム3名揃うと自動開始`
      );
    }
  }, [isActive, lineupSignature, teamA.length, teamB.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 3Dコート上の初期位置（奥行き z を変えて立体的に配置）
    const homePosA: [number, number][] = [
      [-6.5, -2.0], // Se（後衛・手前）
      [-4.2, 2.1],  // WS（中衛・奥）
      [-1.9, -0.3], // MB（ネット際・中央）
    ];
    const homePosB: [number, number][] = [
      [6.5, -2.0],
      [4.2, 2.1],
      [1.9, -0.3],
    ];

    const sortForCourt = (list: Player[]) => {
      const order: Record<string, number> = { Se: 0, WS: 1, MB: 2 };
      return [...list].sort((a, b) => (order[a.position] ?? 1) - (order[b.position] ?? 1));
    };

    const simA: SimPlayer3D[] = sortForCourt(teamA).map((p, i) => {
      const [hx, hz] = homePosA[i] ?? [-4.5, 0];
      return {
        player: p,
        side: 'A',
        slotIndex: i,
        homeX: hx,
        homeZ: hz,
        x: hx,
        y: 0,
        z: hz,
        targetX: hx,
        targetY: 0,
        targetZ: hz,
        pose: 'idle',
        poseTimer: 0,
        facing: 1,
      };
    });

    const simB: SimPlayer3D[] = sortForCourt(teamB).map((p, i) => {
      const [hx, hz] = homePosB[i] ?? [4.5, 0];
      return {
        player: p,
        side: 'B',
        slotIndex: i,
        homeX: hx,
        homeZ: hz,
        x: hx,
        y: 0,
        z: hz,
        targetX: hx,
        targetY: 0,
        targetZ: hz,
        pose: 'idle',
        poseTimer: 0,
        facing: -1,
      };
    });

    const allPlayers = [...simA, ...simB];

    // 5ポーズ透過スプライトをプリロード
    const spriteMap = new Map<string, PlayerSpriteSet>();
    const poseKeys: SpritePoseKey[] = ['idle', 'serve', 'receive', 'toss', 'spike'];
    for (const sp of allPlayers) {
      const pid = sp.player.id;
      if (spriteMap.has(pid)) continue;
      const setObj: PlayerSpriteSet = {};
      for (const k of poseKeys) {
        const img = new Image();
        img.src = `/sprites/${pid}/${k}.png`;
        setObj[k] = img;
      }
      if (sp.player.image) {
        const fb = new Image();
        fb.src = sp.player.image;
        setObj.fallback = fb;
      }
      spriteMap.set(pid, setObj);
    }

    let curScoreA = 0;
    let curScoreB = 0;
    let servingSide: Side = 'A';
    let attackingSide: Side = 'A';
    let rallyCount = 0;
    let finished = false;

    type Phase =
      | 'serve_prep'
      | 'ball_to_receive'
      | 'ball_to_toss'
      | 'ball_to_spike'
      | 'spike_flight'
      | 'point_pause';
    let phase: Phase = 'serve_prep';
    let phaseTimer = 0;
    let netShake = 0;
    let screenShake = 0;
    let activeSpiker: SimPlayer3D | null = null;
    let activeBlocker: SimPlayer3D | null = null;
    let activeReceiver: SimPlayer3D | null = null;

    const ball: Ball3D = {
      x: 0,
      y: 1.5,
      z: 0,
      startX: 0,
      startY: 1.5,
      startZ: 0,
      endX: 0,
      endY: 1.5,
      endZ: 0,
      peakHeight: 2.2,
      t: 0,
      duration: 0.9,
      isSpike: false,
      isSPlus: false,
      trail: [],
    };

    const impacts: Impact3D[] = [];

    const launchBall = (
      sx: number,
      sy: number,
      sz: number,
      ex: number,
      ey: number,
      ez: number,
      peak: number,
      duration: number,
      isSpike = false,
      isSPlus = false
    ) => {
      ball.startX = sx;
      ball.startY = sy;
      ball.startZ = sz;
      ball.endX = ex;
      ball.endY = ey;
      ball.endZ = ez;
      ball.peakHeight = peak;
      ball.t = 0;
      ball.duration = duration;
      ball.isSpike = isSpike;
      ball.isSPlus = isSPlus;
      ball.trail = [];
    };

    const resetPositions = () => {
      for (const p of allPlayers) {
        p.targetX = p.homeX;
        p.targetY = 0;
        p.targetZ = p.homeZ;
        p.pose = 'idle';
        p.poseTimer = 0;
      }
    };

    const startServe = (side: Side) => {
      servingSide = side;
      attackingSide = side;
      rallyCount = 0;
      resetPositions();
      const team = side === 'A' ? simA : simB;
      const server = team[0];
      server.targetX = side === 'A' ? -8.2 : 8.2;
      server.targetZ = -1.6;
      server.pose = 'serve';
      ball.x = server.targetX + server.facing * 0.6;
      ball.y = 1.9;
      ball.z = server.targetZ;
      ball.trail = [];
      phase = 'serve_prep';
      phaseTimer = 0;
      setCommentary(`TEAM ${side}・${server.player.name} のサーブ！`);
    };

    if (isActive && simA.length === 3 && simB.length === 3) {
      startServe('A');
      pushLiveMomentum(0, 0, null);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      phaseTimer += dt;
      if (netShake > 0) netShake = Math.max(0, netShake - dt * 20);
      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 25);

      for (const p of allPlayers) {
        p.x += (p.targetX - p.x) * Math.min(1, dt * 7.5);
        p.y += (p.targetY - p.y) * Math.min(1, dt * 10);
        p.z += (p.targetZ - p.z) * Math.min(1, dt * 7.5);
        p.poseTimer += dt;
      }

      for (let i = impacts.length - 1; i >= 0; i--) {
        impacts[i].life -= dt;
        if (impacts[i].life <= 0) impacts.splice(i, 1);
      }

      // 3v3 が揃っているときのみ試合進行
      if (isActive && !finished && simA.length === 3 && simB.length === 3) {
        if (phase === 'serve_prep') {
          const team = servingSide === 'A' ? simA : simB;
          const server = team[0];
          ball.x = server.x + server.facing * 0.55;
          ball.z = server.z;
          ball.y = 2.0 + Math.sin(Math.min(1, phaseTimer / 0.55) * Math.PI) * 1.1;

          if (phaseTimer >= 0.65) {
            const defSide: Side = servingSide === 'A' ? 'B' : 'A';
            const defTeam = defSide === 'A' ? simA : simB;
            activeReceiver = pickRole(defTeam, 'WS');
            activeReceiver.targetX = defSide === 'A' ? -5.8 : 5.8;
            activeReceiver.targetZ = (Math.random() - 0.5) * 4.0;
            activeReceiver.pose = 'run';

            launchBall(
              ball.x,
              2.5,
              ball.z,
              activeReceiver.targetX,
              0.9,
              activeReceiver.targetZ,
              2.3,
              0.85,
              false,
              server.player.rank === 'S+'
            );
            attackingSide = defSide;
            phase = 'ball_to_receive';
            phaseTimer = 0;
          }
        } else if (phase === 'ball_to_receive') {
          ball.t = Math.min(1, ball.t + dt / ball.duration);
          const u = ball.t;
          ball.x = ball.startX + (ball.endX - ball.startX) * u;
          ball.z = ball.startZ + (ball.endZ - ball.startZ) * u;
          ball.y = ball.startY + (ball.endY - ball.startY) * u + Math.sin(u * Math.PI) * ball.peakHeight;
          ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
          if (ball.trail.length > 12) ball.trail.shift();

          if (u >= 0.7 && activeReceiver) activeReceiver.pose = 'receive';

          if (u >= 1) {
            const atkTeam = attackingSide === 'A' ? simA : simB;
            const setter = pickRole(atkTeam, 'Se');
            setter.targetX = attackingSide === 'A' ? -2.6 : 2.6;
            setter.targetZ = -1.2;
            setter.pose = 'run';

            setCommentary(`${activeReceiver?.player.name ?? ''} ナイスレシーブ！ → ${setter.player.name} へ`);
            impacts.push({ x: ball.x, y: ball.y, z: ball.z, color: '#38bdf8', life: 0.3, maxLife: 0.3 });

            launchBall(ball.x, ball.y, ball.z, setter.targetX, 2.3, setter.targetZ, 2.1, 0.72);
            phase = 'ball_to_toss';
            phaseTimer = 0;
          }
        } else if (phase === 'ball_to_toss') {
          ball.t = Math.min(1, ball.t + dt / ball.duration);
          const u = ball.t;
          ball.x = ball.startX + (ball.endX - ball.startX) * u;
          ball.z = ball.startZ + (ball.endZ - ball.startZ) * u;
          ball.y = ball.startY + (ball.endY - ball.startY) * u + Math.sin(u * Math.PI) * ball.peakHeight;
          ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
          if (ball.trail.length > 10) ball.trail.shift();

          const atkTeam = attackingSide === 'A' ? simA : simB;
          const setter = pickRole(atkTeam, 'Se');
          if (u >= 0.68) setter.pose = 'toss';

          if (u >= 1) {
            const defTeam = attackingSide === 'A' ? simB : simA;
            const useWS = Math.random() < 0.7;
            activeSpiker = useWS ? pickRole(atkTeam, 'WS') : pickRole(atkTeam, 'MB');
            activeBlocker = pickRole(defTeam, 'MB');

            const spikeZ = useWS ? 1.8 : -0.2;
            const spikeX = attackingSide === 'A' ? -1.4 : 1.4;
            const jumpBoost = 1.2 + ((activeSpiker.player.jump.current - 130) / 60) * 0.95;

            activeSpiker.targetX = spikeX;
            activeSpiker.targetZ = spikeZ;
            activeSpiker.pose = 'run';
            activeBlocker.targetX = attackingSide === 'A' ? 0.95 : -0.95;
            activeBlocker.targetZ = spikeZ;
            activeBlocker.pose = 'run';

            setCommentary(`${setter.player.name} のトス！ ${activeSpiker.player.name} が助走！`);
            launchBall(ball.x, ball.y, ball.z, spikeX, jumpBoost + 2.15, spikeZ, 1.5, 0.78);
            phase = 'ball_to_spike';
            phaseTimer = 0;
          }
        } else if (phase === 'ball_to_spike') {
          ball.t = Math.min(1, ball.t + dt / ball.duration);
          const u = ball.t;
          ball.x = ball.startX + (ball.endX - ball.startX) * u;
          ball.z = ball.startZ + (ball.endZ - ball.startZ) * u;
          ball.y = ball.startY + (ball.endY - ball.startY) * u + Math.sin(u * Math.PI) * ball.peakHeight;
          ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
          if (ball.trail.length > 10) ball.trail.shift();

          if (activeSpiker && u >= 0.45) {
            const jumpH = 1.25 + ((activeSpiker.player.jump.current - 130) / 60) * 0.95;
            activeSpiker.targetY = jumpH;
            if (activeSpiker.pose !== 'jump_spike') {
              activeSpiker.pose = 'jump_spike';
              activeSpiker.poseTimer = 0;
            }
          }
          if (activeBlocker && u >= 0.62) {
            activeBlocker.targetY = 1.3;
            activeBlocker.pose = 'block';
          }

          if (u >= 1 && activeSpiker) {
            const isSPlus = activeSpiker.player.rank === 'S+';
            if (isSPlus || Math.random() < 0.6) {
              triggerCutIn(activeSpiker.player, attackingSide);
            }

            const skillLabel = activeSpiker.player.skills[0]?.name ?? 'スパイク';
            setCommentary(`${activeSpiker.player.name} の【${skillLabel}】炸裂！！`);
            impacts.push({
              x: ball.x,
              y: ball.y,
              z: ball.z,
              color: isSPlus ? '#facc15' : '#fb923c',
              life: 0.45,
              maxLife: 0.45,
            });
            screenShake = isSPlus ? 7 : 3.5;
            netShake = 5;

            const defSide: Side = attackingSide === 'A' ? 'B' : 'A';
            const defTeam = defSide === 'A' ? simA : simB;
            const landingX = defSide === 'A' ? -(2.6 + Math.random() * 5.0) : 2.6 + Math.random() * 5.0;
            const landingZ = (Math.random() - 0.5) * 6.0;

            activeReceiver = defTeam[Math.floor(Math.random() * defTeam.length)];
            activeReceiver.targetX = landingX;
            activeReceiver.targetZ = landingZ;

            launchBall(ball.x, ball.y, ball.z, landingX, 0.25, landingZ, 0.2, 0.36, true, isSPlus);
            phase = 'spike_flight';
            phaseTimer = 0;
          }
        } else if (phase === 'spike_flight') {
          ball.t = Math.min(1, ball.t + dt / ball.duration);
          const u = ball.t;
          ball.x = ball.startX + (ball.endX - ball.startX) * u;
          ball.z = ball.startZ + (ball.endZ - ball.startZ) * u;
          ball.y = ball.startY + (ball.endY - ball.startY) * u + Math.sin(u * Math.PI) * ball.peakHeight;
          ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
          if (ball.trail.length > 16) ball.trail.shift();

          if (activeSpiker && u > 0.35) activeSpiker.targetY = 0;
          if (activeBlocker && u > 0.45) activeBlocker.targetY = 0;

          if (u >= 1) {
            const defSide: Side = attackingSide === 'A' ? 'B' : 'A';
            const atkPower = attackingSide === 'A' ? powerA : powerB;
            const defPower = defSide === 'A' ? powerA : powerB;
            const powerEdge = (atkPower - defPower) / Math.max(1, atkPower + defPower);
            const continueChance = rallyCount < 2 ? Math.max(0.22, 0.48 - powerEdge * 0.5) : 0.15;

            if (Math.random() < continueChance && activeReceiver) {
              rallyCount++;
              activeReceiver.pose = 'receive';
              const nextSetter = pickRole(defSide === 'A' ? simA : simB, 'Se');
              nextSetter.targetX = defSide === 'A' ? -2.6 : 2.6;
              nextSetter.targetZ = -1.2;
              setCommentary(`${activeReceiver.player.name} が執念のレシーブ！ ラリー継続！`);
              impacts.push({ x: ball.x, y: 0.4, z: ball.z, color: '#38bdf8', life: 0.35, maxLife: 0.35 });
              attackingSide = defSide;
              launchBall(ball.x, 0.7, ball.z, nextSetter.targetX, 2.3, nextSetter.targetZ, 2.2, 0.72);
              phase = 'ball_to_toss';
              phaseTimer = 0;
            } else {
              impacts.push({ x: ball.x, y: 0.15, z: ball.z, color: '#facc15', life: 0.6, maxLife: 0.6 });
              screenShake = 8;

              if (attackingSide === 'A') {
                curScoreA++;
                setScoreA(curScoreA);
                simA.forEach((p) => (p.pose = 'celebrate'));
                simB.forEach((p) => (p.pose = 'idle'));
              } else {
                curScoreB++;
                setScoreB(curScoreB);
                simB.forEach((p) => (p.pose = 'celebrate'));
                simA.forEach((p) => (p.pose = 'idle'));
              }

              const matchWinner: Side | null =
                curScoreA >= WIN_SCORE ? 'A' : curScoreB >= WIN_SCORE ? 'B' : null;
              pushLiveMomentum(curScoreA, curScoreB, matchWinner);

              if (matchWinner) {
                finished = true;
                setWinner(matchWinner);
                setCommentary(`試合終了！ TEAM ${matchWinner} の勝利！！`);
              } else {
                setCommentary(`POINT！ TEAM ${attackingSide} 得点！（${curScoreA} - ${curScoreB}）`);
                servingSide = attackingSide;
              }
              phase = 'point_pause';
              phaseTimer = 0;
            }
          }
        } else if (phase === 'point_pause') {
          ball.y = Math.max(0.2, ball.y - dt * 2.5);
          if (phaseTimer >= 1.4 && !finished) {
            startServe(servingSide);
          }
        }
      }

      // ============================================================
      // 3Dレンダリング（奥 → 手前の Z ソート描画）
      // ============================================================
      ctx.save();
      if (screenShake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * screenShake,
          (Math.random() - 0.5) * screenShake
        );
      }

      draw3DCourt(ctx, elapsed);

      // 奥の選手（z > 0）→ ネット → 手前の選手（z <= 0）
      const sortedBack = allPlayers.filter((p) => p.z > 0).sort((a, b) => b.z - a.z);
      const sortedFront = allPlayers.filter((p) => p.z <= 0).sort((a, b) => b.z - a.z);

      for (const p of sortedBack) {
        draw3DPlayerSprite(ctx, p, spriteMap.get(p.player.id), elapsed);
      }

      draw3DNet(ctx, netShake, elapsed);

      for (const p of sortedFront) {
        draw3DPlayerSprite(ctx, p, spriteMap.get(p.player.id), elapsed);
      }

      // 3Dインパクト波紋
      for (const imp of impacts) {
        const pr = project3D(imp.x, imp.y, imp.z);
        const progress = 1 - imp.life / imp.maxLife;
        ctx.save();
        ctx.strokeStyle = imp.color;
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.lineWidth = 3.5 * (1 - progress);
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, 10 + progress * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 試合中のみボール描画
      if (isActive && simA.length === 3 && simB.length === 3) {
        draw3DBall(ctx, ball, elapsed);
      }

      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, lineupSignature, teamA, teamB, powerA, powerB, matchKey, triggerCutIn, pushLiveMomentum]);

  const handleRematch = () => {
    setScoreA(0);
    setScoreB(0);
    setWinner(null);
    setCutIn(null);
    setMatchKey((k) => k + 1);
  };

  return (
    <section className="w-full bg-[#0d1018] border-b border-[#2a2e3b] px-3 sm:px-6 py-3">
      <div className="max-w-[1380px] mx-auto flex flex-col gap-2">
        {/* 3D試合スコアバー */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isActive && !winner ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'
              }`}
            />
            <span className="text-[11px] font-black tracking-[0.2em] uppercase text-neutral-300">
              3D LIVE MATCH
            </span>
            <span className="text-[11px] text-neutral-500 hidden sm:inline">
              {isActive ? '（両チーム3名揃いで自動開催中）' : '（3対3で自動スタート）'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black text-sky-400">TEAM A</span>
              <span className="text-lg font-black font-mono text-white w-8 text-center bg-blue-600/25 border border-blue-500/40 rounded">
                {scoreA}
              </span>
            </div>
            <span className="text-xs font-black italic text-neutral-500">-</span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black font-mono text-white w-8 text-center bg-red-600/25 border border-red-500/40 rounded">
                {scoreB}
              </span>
              <span className="text-[11px] font-black text-rose-400">TEAM B</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isActive && (
              <button
                onClick={handleRematch}
                className="flex items-center gap-1 px-2.5 py-1 rounded border border-amber-500/40 bg-amber-500/15 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                再試合
              </button>
            )}
          </div>
        </div>

        {/* 3Dアリーナキャンバス */}
        <div className="relative w-full rounded-xl overflow-hidden border border-[#2f3444] shadow-2xl bg-[#0b0e16]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block max-h-[380px] object-contain mx-auto"
          />

          {/* 3人未満時の待機／中断オーバーレイ */}
          {!isActive && (
            <div className="absolute inset-0 bg-black/45 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-2 text-center px-4">
              <PauseCircle className="w-9 h-9 text-amber-300/90" />
              <p className="text-sm sm:text-base font-black text-white tracking-wide">
                両チーム3名ずつ揃うと自動で3D試合が始まります
              </p>
              <p className="text-xs font-mono text-neutral-300">
                TEAM A: {teamA.length}/3　／　TEAM B: {teamB.length}/3
              </p>
            </div>
          )}

          {/* スキル発動カットイン */}
          <AnimatePresence>
            {isActive && cutIn && (
              <motion.div
                key={cutIn.id}
                initial={{ opacity: 0, x: cutIn.side === 'A' ? -120 : 120 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.16 }}
                className={`pointer-events-none absolute top-4 ${
                  cutIn.side === 'A' ? 'left-4' : 'right-4'
                } z-20 flex items-center gap-3 px-3.5 py-2 rounded-xl border-2 shadow-2xl backdrop-blur-md ${
                  cutIn.side === 'A'
                    ? 'bg-blue-950/90 border-sky-400'
                    : 'bg-red-950/90 border-rose-400'
                }`}
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-amber-300 shrink-0 bg-black">
                  <img
                    src={cutIn.player.image}
                    alt={cutIn.player.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="flex items-center gap-1 text-[9px] font-black tracking-widest text-amber-300 uppercase">
                    <Zap className="w-3 h-3" />
                    SKILL
                  </span>
                  <span className="text-sm font-black text-white leading-tight">
                    {cutIn.skillName}
                  </span>
                  <span className="text-[10px] font-bold text-neutral-300">
                    {cutIn.player.name} ({cutIn.player.rank})
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 勝敗決着オーバーレイ */}
          <AnimatePresence>
            {isActive && winner && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-center"
              >
                <Trophy className="w-11 h-11 text-amber-400 drop-shadow-[0_0_16px_rgba(250,204,21,0.6)]" />
                <div>
                  <p className="text-[10px] font-bold tracking-[0.3em] text-amber-300 uppercase">
                    MATCH RESULT ({WIN_SCORE}点先取)
                  </p>
                  <h2 className="text-3xl font-black italic text-white">
                    TEAM {winner} WIN!
                  </h2>
                  <p className="text-sm font-mono font-bold text-neutral-300">
                    {scoreA} - {scoreB}
                  </p>
                </div>
                <button
                  onClick={handleRematch}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 text-neutral-950 font-black text-xs hover:bg-amber-300 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  もう一試合する
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 実況テロップ */}
        <p className="text-center text-xs font-bold text-amber-200/90 tracking-wide">
          {commentary}
        </p>
      </div>
    </section>
  );
};
