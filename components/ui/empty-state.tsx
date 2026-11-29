import * as React from 'react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  headingAs?: 'h1' | 'h2' | 'h3' | 'h4';
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  headingAs: Heading = 'h3',
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[#E5E5EA] bg-[#FFFFFF] px-6 py-10',
        className
      )}
    >
      {icon ? (
        <div
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#6E6E73]"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <Heading className="text-base font-semibold tracking-[-0.01em] leading-snug text-[#1D1D1F]">
        {title}
      </Heading>
      <p className="mt-1 max-w-md text-sm text-[#6E6E73] leading-relaxed">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
