'use client';

import * as React from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DropdownMenu({
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.Root>) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

export function DropdownMenuTrigger({
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.Trigger>) {
  return (
    <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
  );
}

export function DropdownMenuGroup({
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.Group>) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

export function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.GroupLabel>) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      className={cn(
        'px-2.5 py-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.04em] text-[#6E6E73]',
        className
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.Separator>) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn('my-1 h-px bg-[#E5E5EA]', className)}
      {...props}
    />
  );
}

export interface DropdownMenuContentProps
  extends React.ComponentPropsWithoutRef<typeof MenuPrimitive.Popup> {
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

export function DropdownMenuContent({
  className,
  align = 'end',
  sideOffset = 8,
  ...props
}: DropdownMenuContentProps) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align={align}
        sideOffset={sideOffset}
        className="z-50"
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            'min-w-[16.25rem] w-80 max-w-[calc(100vw-2rem)] max-h-[60dvh] overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.12)] outline-none origin-[var(--transform-origin)] transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.95] data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.95]',
            className
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function DropdownMenuItem({
  className,
  closeOnClick = true,
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.Item>) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      closeOnClick={closeOnClick}
      className={cn(
        'flex items-center gap-2.5 w-full min-h-11 rounded-xl px-2.5 py-2 text-sm text-[#1D1D1F] outline-none select-none touch-manipulation transition-[background-color,color,transform] duration-100 ease-out active:scale-[0.97] cursor-pointer',
        'focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-[-2px] data-[highlighted]:outline-2 data-[highlighted]:outline-[#1664FE] data-[highlighted]:outline-offset-[-2px]',
        'data-[highlighted]:bg-[#F5F5F7] data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
}

export function DropdownMenuRadioGroup({
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.RadioGroup>) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  );
}

export function DropdownMenuRadioItem({
  className,
  children,
  closeOnClick = true,
  ...props
}: React.ComponentPropsWithoutRef<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      closeOnClick={closeOnClick}
      className={cn(
        'flex items-center justify-between gap-3 w-full min-h-11 rounded-xl px-2.5 py-2 text-left text-sm text-[#1D1D1F] outline-none select-none touch-manipulation transition-[background-color,color,transform] duration-100 ease-out active:scale-[0.97] cursor-pointer',
        'focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-[-2px] data-[highlighted]:outline-2 data-[highlighted]:outline-[#1664FE] data-[highlighted]:outline-offset-[-2px]',
        'data-[highlighted]:bg-[#F5F5F7] data-[checked]:bg-[#EEF4FF] data-[checked]:data-[highlighted]:bg-[#E2ECFF]',
        'data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed',
        className
      )}
      {...props}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <MenuPrimitive.RadioItemIndicator className="shrink-0 text-[#0F56E5]">
        <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </MenuPrimitive.RadioItemIndicator>
    </MenuPrimitive.RadioItem>
  );
}
