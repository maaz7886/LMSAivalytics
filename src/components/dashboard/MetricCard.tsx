import Link from 'next/link';
import { BookOpen, CheckCircle, Video, Ticket, Users, TrendingUp, AlertCircle } from 'lucide-react';
import { MetricCardData } from '@/types';

interface MetricCardProps {
  data: MetricCardData;
  onClick?: () => void;
  href?: string;
  grouped?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({ data, onClick, href, grouped = false }) => {
  const renderIcon = () => {
    const cls = 'w-4 h-4 text-muted shrink-0';
    switch (data.icon) {
      case 'book':
        return <BookOpen className={cls} />;
      case 'check-circle':
        return <CheckCircle className={cls} />;
      case 'video':
        return <Video className={cls} />;
      case 'ticket':
        return <Ticket className={cls} />;
      case 'users':
        return <Users className={cls} />;
      case 'trending-up':
        return <TrendingUp className={cls} />;
      case 'alert-circle':
        return <AlertCircle className={cls} />;
      default:
        return <BookOpen className={cls} />;
    }
  };

  const getSubtextColor = () => {
    switch (data.changeType) {
      case 'alert':
      case 'negative':
        return 'text-error';
      case 'neutral':
        return 'text-muted';
      case 'positive':
      default:
        return 'text-brand-mint-text';
    }
  };

  const content = (
    <div
      onClick={onClick}
      className={`p-5 flex flex-col justify-between h-full transition-colors ${
        grouped
          ? 'bg-transparent hover:bg-paper/70'
          : 'bg-surface rounded-[var(--radius-card)] border border-rule card-hover'
      } ${href || onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-medium text-ink-2">
          {data.title}
        </span>
        {renderIcon()}
      </div>

      <div className="mb-1.5">
        <span className="text-3xl font-semibold tracking-tight text-ink num">
          {data.value}
        </span>
      </div>

      <div className="text-xs font-medium">
        <span className={getSubtextColor()}>
          {data.changeText}
        </span>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
};
