import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const alertVariants = cva(
  'relative w-full rounded-xl border px-4 py-3 text-sm grid has-[>svg]:grid-cols-[calc(var(--spacing)*5)_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-3 gap-y-1 items-start [&>svg]:size-5 [&>svg]:translate-y-0.5',
  {
    variants: {
      variant: {
        default: 'bg-[#FFFFFF] border-[#E5E5EA] text-[#1D1D1F] [&>svg]:text-[#6E6E73]',
        info: 'bg-[#EEF4FF] border-[#C7DBFF] text-[#1D1D1F] [&>svg]:text-[#0F56E5]',
        success: 'bg-[#EAF8EE] border-[#C9EBD3] text-[#1D7A34] [&>svg]:text-[#1D7A34]',
        warning: 'bg-[#FFF5E5] border-[#F7DFB5] text-[#9A5B00] [&>svg]:text-[#9A5B00]',
        destructive: 'bg-[#FEECEC] border-[#F6C8C8] text-[#C62828] [&>svg]:text-[#C62828]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export type AlertVariant = NonNullable<
  VariantProps<typeof alertVariants>['variant']
>;

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant = 'default', ...props }: AlertProps) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export interface AlertTitleProps
  extends React.HTMLAttributes<HTMLElement> {
  as?: 'h2' | 'h3' | 'h4' | 'p';
}

export function AlertTitle({
  as: Component = 'p',
  className,
  ...props
}: AlertTitleProps) {
  return (
    <Component
      data-slot="alert-title"
      className={cn(
        'col-start-2 font-semibold tracking-tight leading-snug',
        className
      )}
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('col-start-2 text-sm leading-relaxed opacity-90', className)}
      {...props}
    />
  );
}
