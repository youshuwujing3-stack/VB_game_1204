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
  teamAIds: string[];
  teamBIds: string[];
  toast: { message: string; type: 'error' | 'success' } | null;
  movePlayer: (id: string, targetZone: Zone, sourceZone?: Zone) => boolean;
  resetAll: () => void;
  shuffleTeams: () => void;
  syncPlayers: () => void;
  clearToast: () => void;
}

const DEFAULT_PLAYERS: Player[] = INITIAL_PLAYERS.map((p) => ({
  ...p,
  zone: 'pool' as Zone,
}));

export const useTeamStore = create<TeamState>()(
  persist(
    (set, get) => ({
      players: DEFAULT_PLAYERS,
      teamAIds: [],
      teamBIds: [],
      toast: null,

      movePlayer: (id, targetZone, sourceZone = 'pool') => {
        const { players, teamAIds, teamBIds } = get();
        const targetPlayer = players.find((p) => p.id === id);
        if (!targetPlayer) return false;

        // 同じゾーンへのドロップは何もしない
        if (sourceZone === targetZone) return true;

        // 控え室（pool）へ戻す場合：元のチームからのみ解除
        if (targetZone === 'pool') {
          if (sourceZone === 'teamA') {
            set({
              teamAIds: teamAIds.filter((pid) => pid !== id),
              toast: {
                message: `${targetPlayer.name} をチームAから外しました。`,
                type: 'success',
              },
            });
            return true;
          }
          if (sourceZone === 'teamB') {
            set({
              teamBIds: teamBIds.filter((pid) => pid !== id),
              toast: {
                message: `${targetPlayer.name} をチームBから外しました。`,
                type: 'success',
              },
            });
            return true;
          }
          return true;
        }

        // チームA または チームB へ配置する場合
        const targetList = targetZone === 'teamA' ? teamAIds : teamBIds;
        const teamLabel = targetZone === 'teamA' ? 'チームA' : 'チームB';

        if (targetList.includes(id)) {
          set({
            toast: {
              message: `${targetPlayer.name} はすでに${teamLabel}に編成されています！`,
              type: 'error',
            },
          });
          return false;
        }

        if (targetList.length >= 3) {
          set({
            toast: {
              message: `${teamLabel} はすでに満員(3人)です！`,
              type: 'error',
            },
          });
          return false;
        }

        let nextA = [...teamAIds];
        let nextB = [...teamBIds];

        // 別チームから直接ドラッグ移動した場合は、元のチームから外す
        if (sourceZone === 'teamA') {
          nextA = nextA.filter((pid) => pid !== id);
        } else if (sourceZone === 'teamB') {
          nextB = nextB.filter((pid) => pid !== id);
        }

        if (targetZone === 'teamA') {
          nextA.push(id);
        } else {
          nextB.push(id);
        }

        set({
          teamAIds: nextA,
          teamBIds: nextB,
          toast: {
            message: `${targetPlayer.name} を${teamLabel}に編成しました。`,
            type: 'success',
          },
        });
        return true;
      },

      resetAll: () => {
        set({
          teamAIds: [],
          teamBIds: [],
          toast: {
            message: 'すべての編成をリセットしました。',
            type: 'success',
          },
        });
      },

      shuffleTeams: () => {
        const { players, teamAIds, teamBIds } = get();
        const needA = 3 - teamAIds.length;
        const needB = 3 - teamBIds.length;

        if (needA <= 0 && needB <= 0) {
          set({
            toast: {
              message: '両チームともすでに満員です！',
              type: 'error',
            },
          });
          return;
        }

        // 各チーム独立に全選手から WS / MB / Se を1名ずつランダム選出（AとBで同選手も許可）
        const fillTeam = (currentIds: string[]): string[] => {
          const need = 3 - currentIds.length;
          if (need <= 0) return currentIds;

          const currentPlayers = currentIds
            .map((pid) => players.find((p) => p.id === pid))
            .filter((p): p is Player => Boolean(p));

          const existingPositions = new Set(currentPlayers.map((p) => p.position));
          const missingPositions = shuffleArray(
            POSITIONS.filter((pos) => !existingPositions.has(pos))
          );

          const pool = shuffleArray(players.filter((p) => !currentIds.includes(p.id)));
          const added: string[] = [];

          for (const pos of missingPositions) {
            if (added.length >= need) break;
            const found = pool.find((p) => p.position === pos && !added.includes(p.id));
            if (found) {
              added.push(found.id);
            }
          }

          return [...currentIds, ...added];
        };

        const nextA = fillTeam(teamAIds);
        const nextB = fillTeam(teamBIds);

        set({
          teamAIds: nextA,
          teamBIds: nextB,
          toast: {
            message: 'WS・MB・Se を1人ずつランダム編成しました！',
            type: 'success',
          },
        });
      },

      syncPlayers: () => {
        const validIds = new Set(INITIAL_PLAYERS.map((p) => p.id));
        const { teamAIds, teamBIds } = get();
        set({
          players: DEFAULT_PLAYERS,
          teamAIds: teamAIds.filter((id) => validIds.has(id)),
          teamBIds: teamBIds.filter((id) => validIds.has(id)),
        });
      },

      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'volleyball-team-store',
      version: 3,
      migrate: (persistedState) => {
        const persisted = persistedState as Partial<TeamState> | undefined;
        const validIds = new Set(INITIAL_PLAYERS.map((p) => p.id));

        // v3 以降ならそのまま引き継ぐ
        if (Array.isArray(persisted?.teamAIds) && Array.isArray(persisted?.teamBIds)) {
          return {
            players: DEFAULT_PLAYERS,
            teamAIds: persisted.teamAIds.filter((id) => validIds.has(id)),
            teamBIds: persisted.teamBIds.filter((id) => validIds.has(id)),
          };
        }

        // v2 以前（players[].zone 形式）からの移行
        const oldPlayers = persisted?.players ?? [];
        const migratedA = oldPlayers
          .filter((p) => p.zone === 'teamA' && validIds.has(p.id))
          .map((p) => p.id)
          .slice(0, 3);
        const migratedB = oldPlayers
          .filter((p) => p.zone === 'teamB' && validIds.has(p.id))
          .map((p) => p.id)
          .slice(0, 3);

        return {
          players: DEFAULT_PLAYERS,
          teamAIds: migratedA,
          teamBIds: migratedB,
        };
      },
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<TeamState> | undefined;
        const validIds = new Set(INITIAL_PLAYERS.map((p) => p.id));
        return {
          ...currentState,
          ...persisted,
          players: DEFAULT_PLAYERS,
          teamAIds: (persisted?.teamAIds ?? []).filter((id) => validIds.has(id)),
          teamBIds: (persisted?.teamBIds ?? []).filter((id) => validIds.has(id)),
        };
      },
    }
  )
);
