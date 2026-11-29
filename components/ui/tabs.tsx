'use client';

import * as React from 'react';
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from '@/lib/utils';

export function Tabs({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-6', className)}
      {...props}
    />
  );
}

export function TabsList({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'inline-flex w-full sm:w-fit flex-wrap items-center gap-1 rounded-2xl border border-[#86868B] bg-[#FFFFFF] p-1',
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Tab>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 min-h-11 rounded-xl px-4 text-sm font-medium text-[#6E6E73] whitespace-nowrap select-none touch-manipulation transition-[background-color,color,transform] duration-100 ease-out active:scale-[0.97]',
        'hover:text-[#1D1D1F] hover:bg-[#F5F5F7]/70',
        'data-[active]:bg-[#1664FE] data-[active]:text-white data-[active]:hover:bg-[#0F56E5]',
        'focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-2',
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Panel>) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn('min-w-0 outline-none focus-visible:outline-2 focus-visible:outline-[#1664FE] focus-visible:outline-offset-2', className)}
      {...props}
    />
  );
}
