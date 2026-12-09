'use client';

import React, { useState } from 'react';

interface EngagementDataPoint {
  month: string;
  shortMonth: string;
  attendance: number;
  quizzes: number;
}

const mockEngagement: EngagementDataPoint[] = [
  { month: 'January', shortMonth: 'Jan', attendance: 78, quizzes: 65 },
  { month: 'February', shortMonth: 'Feb', attendance: 82, quizzes: 74 },
  { month: 'March', shortMonth: 'Mar', attendance: 75, quizzes: 70 },
  { month: 'April', shortMonth: 'Apr', attendance: 88, quizzes: 84 },
  { month: 'May', shortMonth: 'May', attendance: 85, quizzes: 80 },
  { month: 'June', shortMonth: 'Jun', attendance: 92, quizzes: 89 },
  { month: 'July', shortMonth: 'Jul', attendance: 80, quizzes: 76 },
  { month: 'August', shortMonth: 'Aug', attendance: 95, quizzes: 91 },
  { month: 'September', shortMonth: 'Sep', attendance: 86, quizzes: 82 },
  { month: 'October', shortMonth: 'Oct', attendance: 79, quizzes: 75 },
  { month: 'November', shortMonth: 'Nov', attendance: 89, quizzes: 87 },
  { month: 'December', shortMonth: 'Dec', attendance: 74, quizzes: 69 },
];

export const AdminEngagementChart: React.FC = () => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxValue = 100;
  const yTicks = [100, 75, 50, 25, 0];

  return (
    <div className="bg-surface rounded-[var(--radius-card)] p-5 sm:p-6 border border-rule">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink">
            Student engagement trends
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Monthly live attendance vs. milestone quiz participation rate
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs select-none">
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-brand-mint" aria-hidden="true" />
            <span>Attendance %</span>
          </span>
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-brand-dark" aria-hidden="true" />
            <span>Quiz rate %</span>
          </span>
          <span className="text-muted font-mono font-semibold pl-3 border-l border-rule num">
            2026
          </span>
        </div>
      </div>

      <div className="relative h-60 w-full flex">
        <div className="w-9 flex flex-col justify-between text-[11px] font-mono text-muted pb-6 pr-2 select-none text-right num">
          {yTicks.map((tick) => (
            <span key={tick}>{tick}%</span>
          ))}
        </div>

        <div className="flex-1 relative flex flex-col justify-between pb-6">
          <div className="absolute inset-0 flex flex-col justify-between pb-6 pointer-events-none">
            {yTicks.map((tick) => (
              <div key={tick} className="w-full border-b border-rule" />
            ))}
          </div>

          <div className="relative z-10 h-full flex items-end justify-between gap-1 sm:gap-2 px-1 sm:px-2">
            {mockEngagement.map((item, idx) => {
              const isHovered = hoveredIdx === idx;
              const attHeight = (item.attendance / maxValue) * 100;
              const quizHeight = (item.quizzes / maxValue) * 100;

              return (
                <div
                  key={item.shortMonth}
                  className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {isHovered && (
                    <div className="absolute -top-12 z-20 bg-brand-dark text-brand-dark-ink text-[11px] font-medium py-1.5 px-3 rounded-[8px] shadow-md whitespace-nowrap text-center">
                      <p className="font-semibold text-brand-mint">{item.month}</p>
                      <p className="text-[11px] text-brand-dark-ink/85 num">
                        Attendance: <strong>{item.attendance}%</strong> / Quizzes: <strong>{item.quizzes}%</strong>
                      </p>
                    </div>
                  )}

                  <div className="flex items-end gap-1 w-full h-full justify-center">
                    <div
                      className={`w-2 sm:w-2.5 rounded-t-[3px] transition-colors ${
                        isHovered ? 'bg-brand-mint-hover' : 'bg-brand-mint'
                      }`}
                      style={{ height: `${attHeight}%` }}
                    />
                    <div
                      className={`w-2 sm:w-2.5 rounded-t-[3px] transition-colors ${
                        isHovered ? 'bg-brand-dark' : 'bg-brand-dark/80'
                      }`}
                      style={{ height: `${quizHeight}%` }}
                    />
                  </div>

                  <span
                    className={`text-[11px] mt-2 transition-colors select-none ${
                      isHovered ? 'text-ink font-semibold' : 'text-muted'
                    }`}
                  >
                    {item.shortMonth}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
