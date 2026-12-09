import React from 'react';
import Link from 'next/link';
import { Award, Ticket, BookOpen, Video, UserCheck } from 'lucide-react';

interface MiniStatCardProps {
  title: string;
  subtitle: string;
  percentage: number;
  icon: 'award' | 'ticket' | 'book' | 'video' | 'user-check';
  gaugeColor?: string;
  href?: string;
  onClick?: () => void;
  grouped?: boolean;
}

export const MiniStatCard: React.FC<MiniStatCardProps> = ({
  title,
  subtitle,
  percentage,
  icon,
  gaugeColor = 'var(--color-accent)',
  href,
  onClick,
  grouped = false,
}) => {
  const size = 40;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const renderIcon = () => {
    const cls = 'w-4 h-4 text-muted shrink-0';
    switch (icon) {
      case 'award':
        return <Award className={cls} />;
      case 'ticket':
        return <Ticket className={cls} />;
      case 'book':
        return <BookOpen className={cls} />;
      case 'video':
        return <Video className={cls} />;
      case 'user-check':
        return <UserCheck className={cls} />;
      default:
        return <Award className={cls} />;
    }
  };

  const cardContent = (
    <div
      onClick={onClick}
      className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
        grouped
          ? 'bg-transparent hover:bg-paper/70'
          : 'bg-surface rounded-[var(--radius-card)] border border-rule card-hover'
      } ${href || onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {renderIcon()}
        <div className="min-w-0">
          <h4 className="text-xs sm:text-sm font-semibold text-ink truncate group-hover:text-brand-mint-text transition-colors">
            {title}
          </h4>
          <p className="text-[11px] text-muted mt-0.5 truncate">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Progress Ring */}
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
            stroke={gaugeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span className="absolute text-[11px] font-semibold text-ink font-mono num">
          {clamped}%
        </span>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block group">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
};
