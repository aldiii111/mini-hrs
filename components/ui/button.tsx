'use client';

import * as React from 'react';
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center font-medium whitespace-nowrap select-none touch-manipulation transition-[background-color,border-color,color,transform,opacity] duration-100 ease-out enabled:active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-2',
  {
    variants: {
      variant: {
        primary:
          'bg-[#1664FE] text-white border border-transparent hover:bg-[#0F56E5] active:bg-[#0C47BD]',
        default:
          'bg-[#1664FE] text-white border border-transparent hover:bg-[#0F56E5] active:bg-[#0C47BD]',
        secondary:
          'bg-[#FFFFFF] text-[#1D1D1F] border border-[#86868B] hover:bg-[#F5F5F7] active:bg-[#EBEBF0]',
        outline:
          'bg-[#FFFFFF] text-[#1D1D1F] border border-[#86868B] hover:bg-[#F5F5F7] active:bg-[#EBEBF0]',
        ghost:
          'bg-transparent text-[#1D1D1F] border border-transparent hover:bg-[#E5E5EA]/60 active:bg-[#E5E5EA]',
        danger:
          'bg-[#FEECEC] text-[#C62828] border border-[#D96B6B] hover:bg-[#FCDADA] hover:text-[#9E1C1C] active:bg-[#F9C6C6] active:text-[#8C1919]',
        destructive:
          'bg-[#FEECEC] text-[#C62828] border border-[#D96B6B] hover:bg-[#FCDADA] hover:text-[#9E1C1C] active:bg-[#F9C6C6] active:text-[#8C1919]',
      },
      size: {
        sm: 'min-h-11 px-3.5 text-sm rounded-xl gap-1.5',
        md: 'min-h-11 px-4 py-2.5 text-sm rounded-xl gap-2',
        default: 'min-h-11 px-4 py-2.5 text-sm rounded-xl gap-2',
        lg: 'min-h-12 px-5 py-3 text-base rounded-xl gap-2',
        icon: 'min-h-11 min-w-11 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonVariants>['variant']
>;
export type ButtonSize = NonNullable<
  VariantProps<typeof buttonVariants>['size']
>;

export interface ButtonProps
  extends React.ComponentPropsWithoutRef<typeof ButtonPrimitive>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <ButtonPrimitive
      data-slot="button"
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? (
        <Loader2
          className="h-4 w-4 animate-spin shrink-0"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </ButtonPrimitive>
  );
}
