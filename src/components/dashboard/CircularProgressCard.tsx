import React from 'react';

interface LegendItem {
  label: string;
  value: string;
  color: string;
}

interface CircularProgressCardProps {
  title: string;
  percentage: number;
  legend: LegendItem[];
  footerNote: string;
}

export const CircularProgressCard: React.FC<CircularProgressCardProps> = ({
  title,
  percentage,
  legend,
  footerNote,
}) => {
  const size = 96;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="bg-surface rounded-[var(--radius-card)] p-6 border border-rule flex flex-col sm:flex-row items-center sm:items-stretch gap-6">
      <div className="relative shrink-0 flex items-center justify-center">
        <svg
          width={size}
          height={size}
          className="transform -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--color-paper-3)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--color-accent)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <span className="absolute text-base font-semibold text-ink font-mono num">
          {clamped}%
        </span>
      </div>

      <div className="flex flex-col justify-center flex-1 text-center sm:text-left">
        <h4 className="text-sm font-semibold text-ink mb-2.5">
          {title}
        </h4>

        <div className="space-y-1 mb-2.5">
          {legend.map((item, idx) => (
            <div key={idx} className="flex items-center justify-center sm:justify-start gap-2 text-xs">
              <span
                className="w-2 h-2 rounded-full inline-block shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="text-ink-2 font-medium">{item.label}</span>
              <span className="font-semibold text-ink num">{item.value}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted">
          {footerNote}
        </p>
      </div>
    </div>
  );
};
