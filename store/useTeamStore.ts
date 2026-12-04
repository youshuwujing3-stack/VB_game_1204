import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Player, Position, Zone, INITIAL_PLAYERS } from '@/data/players';

const POSITIONS: Position[] = ['WS', 'MB', 'Se'];

function shuffleArray<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

interface TeamState {
  players: Player[];
  toast: { message: string; type: 'error' | 'success' } | null;
  movePlayer: (id: string, zone: Zone) => boolean;
  resetAll: () => void;
  shuffleTeams: () => void;
  syncPlayers: () => void;
  clearToast: () => void;
}

const DEFAULT_PLAYERS: Player[] = INITIAL_PLAYERS.map(p => ({
  ...p,
  zone: 'pool' as Zone,
}));

export const useTeamStore = create<TeamState>()(
  persist(
    (set, get) => ({
      players: DEFAULT_PLAYERS,
      toast: null,
      movePlayer: (id, zone) => {
        const players = get().players;
        const targetPlayer = players.find(p => p.id === id);
        if (!targetPlayer) return false;

        // すでにそのゾーンに所属している場合は何もしない
        if (targetPlayer.zone === zone) return true;

        if (zone === 'teamA' || zone === 'teamB') {
          const count = players.filter(p => p.zone === zone).length;
          if (count >= 3) {
            set({
              toast: {
                message: `${zone === 'teamA' ? 'チームA' : 'チームB'} はすでに満員(3人)です！`,
                type: 'error',
              },
            });
            return false;
          }
        }

        set({
          players: players.map(p =>
            p.id === id ? { ...p, zone } : p
          ),
          toast: {
            message: `${targetPlayer.name} を${zone === 'pool' ? 'プール' : zone === 'teamA' ? 'チームA' : 'チームB'}に移動しました。`,
            type: 'success',
          }
        });
        return true;
      },
      resetAll: () => {
        set({
          players: get().players.map(p => ({ ...p, zone: 'pool' })),
          toast: {
            message: 'すべての編成をリセットしました。',
            type: 'success',
          }
        });
      },
      shuffleTeams: () => {
        const allPlayers = get().players;
        
        // 現在 pool にいる選手を対象として、空いている枠（最大3人）にランダムで振り分ける
        const poolPlayers = allPlayers.filter(p => p.zone === 'pool');
        const teamAPlayers = allPlayers.filter(p => p.zone === 'teamA');
        const teamBPlayers = allPlayers.filter(p => p.zone === 'teamB');

        const needA = 3 - teamAPlayers.length;
        const needB = 3 - teamBPlayers.length;

        if (needA <= 0 && needB <= 0) {
          set({
            toast: {
              message: '両チームともすでに満員です！',
              type: 'error'
            }
          });
          return;
        }

        if (poolPlayers.length === 0) {
          set({
            toast: {
              message: 'プールに選手がいません。',
              type: 'error'
            }
          });
          return;
        }

        // プールをシャッフルし、各チームに未配置のポジション（WS / MB / Se）から1人ずつ選出する
        const remainingPool = shuffleArray(poolPlayers);

        const pickForTeam = (currentTeam: Player[], targetZone: 'teamA' | 'teamB'): Player[] => {
          const need = 3 - currentTeam.length;
          if (need <= 0) return [];

          const existingPositions = new Set(currentTeam.map(p => p.position));
          const missingPositions = shuffleArray(
            POSITIONS.filter(pos => !existingPositions.has(pos))
          );

          const picked: Player[] = [];
          for (const pos of missingPositions) {
            if (picked.length >= need) break;
            const idx = remainingPool.findIndex(p => p.position === pos);
            if (idx !== -1) {
              const [player] = remainingPool.splice(idx, 1);
              picked.push({ ...player, zone: targetZone });
            }
          }
          return picked;
        };

        const newTeamA = pickForTeam(teamAPlayers, 'teamA');
        const newTeamB = pickForTeam(teamBPlayers, 'teamB');

        if (newTeamA.length === 0 && newTeamB.length === 0) {
          set({
            toast: {
              message: '未配置のポジションに該当する選手がプールにいません。',
              type: 'error',
            },
          });
          return;
        }

        set({
          players: allPlayers.map(p => {
            const foundA = newTeamA.find(x => x.id === p.id);
            if (foundA) return foundA;
            const foundB = newTeamB.find(x => x.id === p.id);
            if (foundB) return foundB;
            return p;
          }),
          toast: {
            message: 'WS・MB・Se を1人ずつランダム編成しました！',
            type: 'success'
          }
        });
      },
      syncPlayers: () => {
        const savedZoneById = new Map<string, Zone>(
          get().players.map((p) => [p.id, p.zone])
        );
        set({
          players: INITIAL_PLAYERS.map((p) => ({
            ...p,
            zone: savedZoneById.get(p.id) ?? 'pool',
          })),
        });
      },
      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'volleyball-team-store', // localStorage永続化用キー
      version: 2,
      migrate: (persistedState) => {
        const persisted = persistedState as Partial<TeamState> | undefined;
        const savedZoneById = new Map<string, Zone>(
          (persisted?.players ?? []).map((p) => [p.id, p.zone])
        );
        return {
          ...persisted,
          players: INITIAL_PLAYERS.map((p) => ({
            ...p,
            zone: savedZoneById.get(p.id) ?? 'pool',
          })),
        };
      },
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<TeamState> | undefined;
        const savedZoneById = new Map<string, Zone>(
          (persisted?.players ?? []).map((p) => [p.id, p.zone])
        );
        return {
          ...currentState,
          ...persisted,
          players: INITIAL_PLAYERS.map((p) => ({
            ...p,
            zone: savedZoneById.get(p.id) ?? 'pool',
          })),
        };
      },
    }
  )
);
