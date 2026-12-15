// Adapted from Magic UI's Grid Pattern. See ../LICENSES.txt.
import { useId } from 'react';

export function GridPattern({ size = 28 }: Readonly<{ size?: number }>) {
  const id = useId();
  return <svg className="grid-pattern" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" x={-1} y={-1}>
        <path d={`M.5 ${size}V.5H${size}`} fill="none" stroke="currentColor" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
  </svg>;
}
