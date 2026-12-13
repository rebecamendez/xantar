import { useId } from 'react';

import { cn } from '../cn';

interface LogoProps {
  /** The brand name, as the reader's language writes it. */
  readonly name: string;
  /** horizontal: the main version. stacked: for square spaces. symbol: the pot alone, when the name is near or does not fit. */
  readonly variant?: 'horizontal' | 'stacked' | 'symbol';
  /** mono: one ink, the text color, for stamps and watermarks. */
  readonly tone?: 'brand' | 'mono';
  /** Size it with a text class: the construction grid is measured in em. */
  readonly className?: string;
}

const WAVE =
  'M0 41.5Q2 39.9 4 41.5Q6 43.1 8 41.5Q10 39.9 12 41.5Q14 43.1 16 41.5Q18 39.9 20 41.5Q22 43.1 24 41.5Q26 39.9 28 41.5Q30 43.1 32 41.5Q34 39.9 36 41.5Q38 43.1 40 41.5Q42 39.9 44 41.5Q46 43.1 48 41.5Q50 39.9 52 41.5Q54 43.1 56 41.5Q58 39.9 60 41.5Q62 43.1 64 41.5';

function Pot({ mono, className }: { readonly mono: boolean; readonly className: string }): React.JSX.Element {
  const clip = useId();
  const ink = mono ? 'currentColor' : undefined;
  const paper = mono ? 'var(--background)' : undefined;
  return (
    // Cropped to the pot itself, so the box is the construction grid's: 2x tall.
    <svg viewBox="1 22 62 32" aria-hidden="true" className={cn('block shrink-0', className)}>
      <defs>
        <clipPath id={clip}>
          <path d="M9 30H55Q55 50 43 54H21Q9 50 9 30Z" />
        </clipPath>
      </defs>
      <path d="M10 30Q1 30 3 37Q5 41 12 40Z" fill={ink ?? 'var(--logo-handle)'} />
      <path d="M54 30Q63 30 61 37Q59 41 52 40Z" fill={ink ?? 'var(--logo-handle)'} />
      <path d="M9 30H55Q55 50 43 54H21Q9 50 9 30Z" fill={ink ?? 'var(--logo-body)'} />
      <g clipPath={`url(#${clip})`}>
        <rect x="0" y="38" width="64" height="7" fill={paper ?? 'var(--logo-band)'} />
        <path d={WAVE} fill="none" stroke={ink ?? 'var(--logo-body)'} strokeWidth="1.3" strokeLinecap="round" />
      </g>
      <ellipse cx="32" cy="30" rx="25" ry="8" fill={ink ?? 'var(--logo-rim)'} />
      <ellipse cx="32" cy="30.5" rx="18" ry="3.8" fill={paper ?? 'var(--logo-inner)'} />
    </svg>
  );
}

/**
 * The Xantar logo, built on its grid: x is the height of the pot's mouth, the pot is 2x tall,
 * the name's capitals 3x, and x separates them, with the pot sitting on the name's baseline.
 * Fraunces' capitals are 0.72em, so x is 0.24em of the name's size.
 */
export function Logo({ name, variant = 'horizontal', tone = 'brand', className }: LogoProps): React.JSX.Element {
  const mono = tone === 'mono';
  if (variant === 'symbol') {
    return (
      <span role="img" aria-label={name} className={cn('inline-block', className)}>
        <Pot mono={mono} className="h-[1em] w-auto" />
      </span>
    );
  }
  const word = <span className="font-display leading-none font-semibold italic">{name}</span>;
  if (variant === 'stacked') {
    return (
      <span role="img" aria-label={name} className={cn('inline-flex flex-col items-center gap-[0.2em]', className)}>
        <Pot mono={mono} className="h-[1.1em] w-auto" />
        {word}
      </span>
    );
  }
  return (
    <span role="img" aria-label={name} className={cn('inline-flex items-baseline gap-[0.24em]', className)}>
      <Pot mono={mono} className="h-[0.48em] w-auto" />
      {word}
    </span>
  );
}
