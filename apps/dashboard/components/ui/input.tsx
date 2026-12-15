// Adapted from shadcn/ui's Input. See ../LICENSES.txt.
import type { ComponentProps } from 'react';

export function Input({ className = '', type, ...props }: ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={`field ${className}`.trim()} {...props} />;
}
