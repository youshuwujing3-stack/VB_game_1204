import { Player, Position, Rank } from '@/data/players';

/**
 * ポジション別のステータス重み
 */
export const POSITION_WEIGHTS: Record<
  Position,
  { attack: number; defense: number; speed: number; jump: number }
> = {
  WS: { attack: 0.45, defense: 0.10, speed: 0.15, jump: 0.30 },
  MB: { attack: 0.25, defense: 0.30, speed: 0.20, jump: 0.25 },
  Se: { attack: 0.15, defense: 0.25, speed: 0.35, jump: 0.30 },
};

/**
 * ランク別の補正倍率
 */
export const RANK_MULTIPLIER: Record<Rank, number> = {
  'S+': 1.15,
  S: 1.0,
  'S-': 0.9,
};

/** スキル評価点の上限（0〜100） */
export const MAX_SKILL_SCORE = 100;

/** スキル評価点の反映係数（100点満点をそのまま加算） */
export const SKILL_WEIGHT = 1.0;

/** WS・MB・Se が1人ずつ揃ったときの編成バランスボーナス（+5%） */
export const POSITION_BALANCE_BONUS = 1.05;

/**
 * 選手1人の戦力を計算する
 * 戦力 = (ポジション別重み付きステータス × ランク補正) + (スキル評価点[0〜100] × SKILL_WEIGHT)
 */
export function calculatePlayerPower(player: Player): number {
  const w = POSITION_WEIGHTS[player.position];
  const baseStat =
    player.attack.current * w.attack +
    player.defense.current * w.defense +
    player.speed.current * w.speed +
    player.jump.current * w.jump;

  const multiplier = RANK_MULTIPLIER[player.rank];
  const clampedSkill = Math.min(MAX_SKILL_SCORE, Math.max(0, player.skillScore));

  return baseStat * multiplier + clampedSkill * SKILL_WEIGHT;
}

/**
 * チームの所属選手からチーム戦力（整数）を計算する
 * WS・MB・Se の3ポジションが揃っている場合は +5% の編成ボーナスを適用する
 * 選手が0人の場合は null を返す
 */
export function calculateTeamPower(players: Player[]): number | null {
  if (players.length === 0) return null;

  const total = players.reduce((sum, p) => sum + calculatePlayerPower(p), 0);
  const positions = new Set(players.map((p) => p.position));
  const hasBalancedFormation =
    positions.has('WS') && positions.has('MB') && positions.has('Se');

  return Math.round(total * (hasBalancedFormation ? POSITION_BALANCE_BONUS : 1.0));
}

/**
 * TEAM A / TEAM B の戦力から勝率(%)とサーボ角度(0〜180°)を計算する
 */
export function calculateMatchBalance(
  powerA: number | null,
  powerB: number | null
): { rateA: number; rateB: number; angle: number } {
  const a = powerA ?? 0;
  const b = powerB ?? 0;
  if (a + b === 0) {
    return { rateA: 50, rateB: 50, angle: 90 };
  }
  const ratioA = a / (a + b);
  const rateA = Math.round(ratioA * 100);
  return {
    rateA,
    rateB: 100 - rateA,
    angle: Math.round(ratioA * 180),
  };
}
