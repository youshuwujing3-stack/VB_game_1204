'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import { Skill } from '@/data/players';
import React from 'react';

interface SkillTooltipProps {
  skills: Skill[];
  disabled?: boolean;
  children: React.ReactNode;
}

export const SkillTooltip: React.FC<SkillTooltipProps> = ({
  skills,
  disabled = false,
  children,
}) => {
  if (!skills || skills.length === 0) return <>{children}</>;

  return (
    <Tooltip.Provider delayDuration={300}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <div className="w-full h-full">{children}</div>
        </Tooltip.Trigger>
        {!disabled && (
          <Tooltip.Portal>
            <Tooltip.Content
              side="right"
              align="start"
              sideOffset={10}
              className="z-50 max-w-[320px] w-[320px] bg-[#0a1020]/98 backdrop-blur-xl border border-[#1e3058] text-[#e8eaf6] rounded-xl p-4 shadow-[0_0_40px_rgba(0,0,0,0.8)] animate-in fade-in-5 duration-200 select-none pointer-events-none"
            >
              {/* ツールチップ上部ライン */}
              <div className="h-0.5 bg-gradient-to-r from-blue-500/60 via-purple-500/40 to-transparent mb-3 -mx-4 -mt-4 rounded-t-xl" />

              <p className="text-[9px] font-bold text-[#445577] tracking-[0.2em] uppercase mb-3">SKILLS</p>

              <div className="flex flex-col gap-3">
                {skills.map((skill, index) => (
                  <div
                    key={index}
                    className={`${index > 0 ? 'border-t border-[#1e3058] pt-3' : ''} flex flex-col gap-1.5`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                      <div className="font-bold text-blue-300 text-[12px] tracking-wide">
                        {skill.name}
                      </div>
                    </div>
                    <div className="text-[11px] text-[#8899bb] leading-relaxed whitespace-pre-line pl-3.5 border-l border-[#1e3058]">
                      {skill.description}
                    </div>
                  </div>
                ))}
              </div>

              <Tooltip.Arrow className="fill-[#1e3058]" width={10} height={5} />
            </Tooltip.Content>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
    </Tooltip.Provider>
  );
};
