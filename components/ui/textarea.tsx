import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export function Textarea({
  label,
  error,
  helperText,
  id,
  className,
  containerClassName,
  rows = 3,
  ...props
}: TextareaProps) {
  const generatedId = React.useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const helperId = `${textareaId}-helper`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? <Label htmlFor={textareaId}>{label}</Label> : null}
      <textarea
        id={textareaId}
        data-slot="textarea"
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-[6.5rem] w-full rounded-xl border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] transition-colors',
          'focus:border-[#1664FE] focus:ring-2 focus:ring-[#1664FE]/20 focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-2',
          'disabled:bg-[#F5F5F7] disabled:text-[#6E6E73]',
          error ? 'border-[#C62828] focus:border-[#C62828] focus:ring-[#C62828]/20 focus-visible:outline-[#C62828]' : 'border-[#86868B]',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-xs font-medium text-[#C62828]">
          {error}
        </p>
      ) : null}
      {!error && helperText ? (
        <p id={helperId} className="text-xs text-[#6E6E73]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
