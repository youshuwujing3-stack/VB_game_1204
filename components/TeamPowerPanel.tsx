'use client';

import React from 'react';
import { Player } from '@/data/players';
import { calculateTeamPower } from '@/lib/teamPower';
import { TrendingUp } from 'lucide-react';

interface TeamPowerPanelProps {
  players: Player[];
  winRate?: number | null;
}

export const TeamPowerPanel: React.FC<TeamPowerPanelProps> = ({ players, winRate }) => {
  const power = calculateTeamPower(players);

  return (
    <div className="bg-[#070b14]/80 border border-[#1e3058] rounded-lg p-3 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <TrendingUp className="w-3.5 h-3.5 text-[#445577]" />
        <span className="text-[10px] font-bold text-[#445577] tracking-[0.15em] uppercase">Team Power</span>
      </div>
      {power === null ? (
        <span className="text-[10px] font-mono text-[#1e3058] border border-dashed border-[#1e3058] px-2 py-0.5 rounded">
          N/A
        </span>
      ) : (
        <div className="flex items-center gap-2.5">
          {winRate !== null && winRate !== undefined && (
            <span className="text-[10px] font-mono font-bold text-[#8899bb] bg-[#0d1426] border border-[#1e3058] px-2 py-0.5 rounded">
              WIN {winRate}%
            </span>
          )}
          <span
            className="text-sm font-black font-mono text-yellow-400 tracking-wider"
            style={{ textShadow: '0 0 10px rgba(250,204,21,0.4)' }}
          >
            {power}
          </span>
        </div>
      )}
    </div>
  );
};
