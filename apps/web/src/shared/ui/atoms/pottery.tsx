import { useId } from 'react';

import { cn } from '../cn';

interface PotteryProps {
  /** pot: the three-legged pote. jug: the xerra. bowl: the queimada bowl. */
  readonly piece: 'pot' | 'jug' | 'bowl';
  /** Size it with a height class: the piece keeps its proportions. */
  readonly className?: string;
}

/** A row of the picadillo's waves, from x0 to x1 at height y: each wave is `width` wide and `depth` tall. */
const waves = (x0: number, x1: number, y: number, width: number, depth: number): string => {
  let d = `M${String(x0)} ${String(y)}`;
  for (let x = x0, up = true; x < x1; x += width / 2, up = !up) {
    d += `Q${String(x + width / 4)} ${String(up ? y - depth : y + depth)} ${String(x + width / 2)} ${String(y)}`;
  }
  return d;
};

/** One of Buño's pieces, flat and with no outline, for the steps of "how it works". Decorative. */
export function Pottery({ piece, className }: PotteryProps): React.JSX.Element {
  const clip = useId();
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" className={cn('block h-36 w-full', className)}>
      {piece === 'pot' && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d="M52 44H148Q176 76 164 112Q154 134 100 136Q46 134 36 112Q24 76 52 44Z" />
            </clipPath>
          </defs>
          <ellipse cx="100" cy="152" rx="66" ry="6" fill="var(--hearth-ground-shadow)" opacity="0.14" />
          <path
            d="M64 128L58 152M100 134V154M136 128L142 152"
            stroke="var(--hearth-clay-shade)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M44 56Q22 52 24 68Q26 78 40 74M156 56Q178 52 176 68Q174 78 160 74"
            fill="none"
            stroke="var(--hearth-clay-shade)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path d="M52 44H148Q176 76 164 112Q154 134 100 136Q46 134 36 112Q24 76 52 44Z" fill="var(--hearth-clay)" />
          <g clipPath={`url(#${clip})`}>
            <path d="M128 44Q166 80 154 114Q142 132 104 137H180V40Z" fill="var(--hearth-clay-shade)" />
            <rect x="20" y="80" width="160" height="22" fill="var(--hearth-slip)" />
            <path
              d={waves(20, 180, 91, 14, 3.5)}
              fill="none"
              stroke="var(--hearth-clay)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M20 74H180M20 108H180" stroke="var(--hearth-incision)" strokeWidth="1.6" />
          </g>
          <ellipse cx="100" cy="44" rx="56" ry="13" fill="var(--hearth-rim)" />
          <ellipse cx="100" cy="45" rx="40" ry="6" fill="var(--hearth-broth)" />
        </>
      )}
      {piece === 'jug' && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d="M74 18H126L122 32Q152 58 144 104Q138 142 100 144Q62 142 56 104Q48 58 78 32Z" />
            </clipPath>
          </defs>
          <ellipse cx="100" cy="150" rx="52" ry="6" fill="var(--hearth-ground-shadow)" opacity="0.14" />
          <path
            d="M128 46Q166 52 150 104"
            fill="none"
            stroke="var(--hearth-clay-shade)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M74 18H126L122 32Q152 58 144 104Q138 142 100 144Q62 142 56 104Q48 58 78 32Z"
            fill="var(--hearth-clay)"
          />
          <g clipPath={`url(#${clip})`}>
            <path d="M126 30H160V150H100Q132 128 126 30Z" fill="var(--hearth-clay-shade)" />
            <rect x="40" y="16" width="120" height="22" fill="var(--hearth-glaze)" />
            <path d="M40 60H160M40 66H160" stroke="var(--hearth-incision)" strokeWidth="1.6" />
            <path
              d={`${waves(40, 160, 92, 16, 4)}${waves(40, 160, 102, 16, 4)}`}
              fill="none"
              stroke="var(--hearth-slip)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
          <path d="M74 18L58 12L72 30Z" fill="var(--hearth-glaze)" />
        </>
      )}
      {piece === 'bowl' && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d="M24 70H176Q172 120 128 132H72Q28 120 24 70Z" />
            </clipPath>
          </defs>
          <ellipse cx="100" cy="148" rx="74" ry="6" fill="var(--hearth-clay)" opacity="0.14" />
          <path d="M16 78Q4 82 12 92L30 88ZM184 78Q196 82 188 92L170 88Z" fill="var(--hearth-clay-shade)" />
          <path d="M24 70H176Q172 120 128 132H72Q28 120 24 70Z" fill="var(--hearth-clay)" />
          <g clipPath={`url(#${clip})`}>
            <path d="M148 66H180V136H120Q154 118 148 66Z" fill="var(--hearth-clay-shade)" />
            <path
              d={waves(20, 180, 96, 14, 3.5)}
              fill="none"
              stroke="var(--hearth-slip)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M20 86H180M20 106H180" stroke="var(--hearth-incision)" strokeWidth="1.6" />
          </g>
          <ellipse cx="100" cy="70" rx="78" ry="15" fill="var(--hearth-clay-shade)" />
          <ellipse cx="100" cy="71" rx="69" ry="10" fill="var(--hearth-bowl-broth)" />
          <path d="M80 132L78 140H122L120 132Z" fill="var(--hearth-clay-shade)" />
        </>
      )}
    </svg>
  );
}
