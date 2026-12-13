import { useId } from 'react';

import { cn } from '../cn';

interface PicadilloProps {
  /** Give it a height and a shape with classes: the pattern fills the box. */
  readonly className?: string;
}

/** The picadillo, the brand's only pattern: a strip of Buño's wavy decoration. Never behind text. */
export function Picadillo({ className }: PicadilloProps): React.JSX.Element {
  const id = useId();
  return (
    <svg aria-hidden="true" className={cn('block h-12 w-full', className)}>
      <defs>
        <pattern id={id} width="24" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M0 8Q6 2 12 8T24 8"
            fill="none"
            stroke="var(--picadillo-line)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="var(--picadillo-ground)" />
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
