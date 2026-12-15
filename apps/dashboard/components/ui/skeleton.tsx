// Adapted from shadcn/ui's Skeleton. See ../LICENSES.txt.
import type { ComponentProps } from 'react';

export function Skeleton({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="skeleton" className={`skeleton ${className}`.trim()} {...props} />;
}
