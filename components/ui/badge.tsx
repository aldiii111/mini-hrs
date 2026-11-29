import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-[0.01em] whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-[#F5F5F7] text-[#6E6E73] border-[#E5E5EA]',
        default: 'bg-[#F5F5F7] text-[#6E6E73] border-[#E5E5EA]',
        success: 'bg-[#EAF8EE] text-[#1D7A34] border-[#C9EBD3]',
        warning: 'bg-[#FFF5E5] text-[#9A5B00] border-[#F7DFB5]',
        danger: 'bg-[#FEECEC] text-[#C62828] border-[#F6C8C8]',
        destructive: 'bg-[#FEECEC] text-[#C62828] border-[#F6C8C8]',
        accent: 'bg-[#EEF4FF] text-[#0C47BD] border-[#C7DBFF]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export type BadgeVariant = NonNullable<
  VariantProps<typeof badgeVariants>['variant']
>;

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
