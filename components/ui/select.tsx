import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
  containerClassName?: string;
}

export function Select({
  label,
  error,
  helperText,
  options,
  placeholder,
  id,
  className,
  containerClassName,
  children,
  ...props
}: SelectProps) {
  const generatedId = React.useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? <Label htmlFor={selectId}>{label}</Label> : null}
      <div className="relative">
        <select
          id={selectId}
          data-slot="select"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-h-11 w-full appearance-none rounded-xl border bg-[#FFFFFF] pl-3.5 pr-10 py-2.5 text-sm text-[#1D1D1F] transition-colors',
            'focus:border-[#1664FE] focus:ring-2 focus:ring-[#1664FE]/20 focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-2',
            'disabled:bg-[#F5F5F7] disabled:text-[#6E6E73]',
            error ? 'border-[#C62828] focus:border-[#C62828] focus:ring-[#C62828]/20 focus-visible:outline-[#C62828]' : 'border-[#86868B]',
            className
          )}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
            >
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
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
