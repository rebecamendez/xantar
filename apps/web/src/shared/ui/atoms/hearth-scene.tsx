import { useId } from 'react';

import { cn } from '../cn';

interface HearthSceneProps {
  /** Give it a size with classes: the scene fills the box, with the pot centered on the hearth stone. */
  readonly className?: string;
}

const WALL_SPECKS = [
  [290, 43, 1.6],
  [290, 61, 1.2],
  [121, 40, 1.2],
  [63, 27, 1.2],
  [344, 63, 1.2],
  [380, 33, 1.6],
  [417, 46, 1.2],
  [398, 60, 1.2],
  [42, 20, 1.2],
  [383, 56, 1.6],
  [282, 60, 1.2],
  [409, 39, 1.2],
  [293, 25, 1.2],
  [451, 28, 1.2],
  [328, 10, 1.2],
  [257, 60, 1.6],
  [46, 9, 1.2],
  [139, 65, 1.2],
  [301, 69, 1.6],
  [269, 43, 1.2],
  [496, 25, 1.2],
  [201, 9, 1.6],
  [483, 15, 1.2],
  [451, 9, 1.6],
  [508, 19, 1.2],
  [287, 20, 1.2],
  [269, 32, 1.6],
  [270, 21, 1.6],
  [550, 68, 1.6],
  [635, 9, 1.2],
  [253, 61, 1.2],
  [31, 17, 1.6],
  [167, 56, 1.6],
  [529, 32, 1.2],
  [61, 44, 1.2],
  [14, 31, 1.6],
  [84, 44, 1.2],
  [552, 19, 1.2],
  [200, 22, 1.2],
  [462, 18, 1.2],
] as const;

const FLOOR_SPECKS = [
  [438, 147, 1.6],
  [385, 152, 1.2],
  [73, 165, 1.6],
  [155, 193, 1.6],
  [270, 222, 1.6],
  [189, 116, 1.2],
  [84, 160, 1.2],
  [181, 224, 1.2],
  [477, 100, 1.6],
  [286, 99, 1.2],
  [182, 168, 1.2],
  [62, 110, 1.6],
  [624, 186, 1.2],
  [377, 225, 1.6],
  [579, 192, 1.2],
  [17, 183, 1.6],
  [47, 135, 1.2],
  [636, 101, 1.6],
  [470, 221, 1.2],
  [505, 224, 1.6],
  [58, 159, 1.2],
  [555, 151, 1.2],
  [550, 174, 1.6],
  [244, 92, 1.2],
  [55, 183, 1.6],
  [560, 196, 1.6],
  [594, 191, 1.6],
  [282, 212, 1.2],
  [332, 165, 1.6],
  [384, 160, 1.2],
  [609, 106, 1.6],
  [166, 92, 1.6],
  [95, 179, 1.2],
  [480, 140, 1.6],
  [319, 125, 1.6],
  [425, 119, 1.6],
  [512, 200, 1.2],
  [560, 146, 1.6],
  [137, 110, 1.6],
  [533, 214, 1.2],
  [604, 130, 1.2],
  [75, 159, 1.2],
  [529, 146, 1.6],
  [429, 195, 1.6],
  [206, 211, 1.6],
  [556, 96, 1.6],
  [365, 135, 1.2],
  [409, 149, 1.2],
  [20, 211, 1.2],
  [496, 206, 1.2],
] as const;

/** The cover scene: the pot on the fire over the lareira, on Melado, with the fire breathing and the steam rising. Decorative. */
export function HearthScene({ className }: HearthSceneProps): React.JSX.Element {
  return (
    <div aria-hidden="true" className={cn('relative overflow-hidden bg-highlight', className)}>
      <svg className="absolute inset-x-0 bottom-0 h-[30%] w-full">
        <svg width="100%" height="100%" viewBox="0 0 640 240" preserveAspectRatio="xMidYMin slice">
          <rect width="640" height="80" fill="var(--hearth-wall)" />
          <rect width="640" height="4" fill="var(--hearth-wall-edge)" />
          <rect y="80" width="640" height="10" fill="var(--hearth-wall-edge)" />
          <rect y="90" width="640" height="150" fill="var(--hearth-floor)" />
          <rect y="90" width="640" height="8" fill="var(--hearth-wall-speck)" opacity="0.6" />
          {WALL_SPECKS.map(([cx, cy, r]) => (
            <circle
              key={`${String(cx)}-${String(cy)}`}
              cx={cx}
              cy={cy}
              r={r}
              fill="var(--hearth-wall-speck)"
              opacity="0.5"
            />
          ))}
          {FLOOR_SPECKS.map(([cx, cy, r]) => (
            <circle
              key={`${String(cx)}-${String(cy)}`}
              cx={cx}
              cy={cy}
              r={r}
              fill="var(--hearth-floor-speck)"
              opacity="0.5"
            />
          ))}
        </svg>
      </svg>
      <PotOnTheFire className="absolute bottom-[18%] left-1/2 h-[78%] max-w-[92%] -translate-x-1/2" />
    </div>
  );
}

function PotOnTheFire({ className }: { readonly className: string }): React.JSX.Element {
  const clip = useId();
  return (
    <svg viewBox="0 -24 200 214" className={className}>
      <defs>
        <clipPath id={clip}>
          <path d="M52 44H148Q176 76 164 112Q154 134 100 136Q46 134 36 112Q24 76 52 44Z" />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="186" rx="66" ry="4" fill="var(--hearth-shadow)" opacity="0.35" />
      <ellipse className="hearth-ember" cx="100" cy="184" rx="46" ry="5" fill="var(--hearth-ember)" />
      <path
        className="hearth-flame"
        d="M70 176C64 160 70 146 78 134C78 144 84 148 88 140C92 152 96 164 92 176Z"
        fill="var(--hearth-flame)"
      />
      <path
        className="hearth-flame"
        d="M92 176C88 156 94 140 102 126C102 136 108 140 112 132C118 146 120 162 114 176Z"
        fill="var(--hearth-flame)"
      />
      <path
        className="hearth-flame"
        d="M112 176C110 162 116 150 124 140C124 148 128 152 132 146C134 158 134 168 130 176Z"
        fill="var(--hearth-flame)"
      />
      <path
        className="hearth-flame"
        d="M80 176C78 166 82 158 86 152C87 158 90 162 92 176Z"
        fill="var(--hearth-flame-core)"
      />
      <path
        className="hearth-flame"
        d="M98 176C96 162 100 152 105 144C106 152 110 158 110 176Z"
        fill="var(--hearth-flame-core)"
      />
      <path
        className="hearth-flame"
        d="M116 176C116 168 120 162 123 158C124 164 126 168 125 176Z"
        fill="var(--hearth-flame-core)"
      />
      <path
        className="hearth-flame"
        d="M99 136C98 130 101 126 103 123C104 128 106 132 105 136Z"
        fill="var(--hearth-flame-core)"
      />
      <path
        d="M58 124L50 184M142 124L150 184"
        stroke="var(--hearth-clay-shade)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M44 56Q22 52 24 68Q26 78 40 74"
        fill="none"
        stroke="var(--hearth-clay-shade)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M156 56Q178 52 176 68Q174 78 160 74"
        fill="none"
        stroke="var(--hearth-clay-shade)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M52 44H148Q176 76 164 112Q154 134 100 136Q46 134 36 112Q24 76 52 44Z" fill="var(--hearth-clay)" />
      <g clipPath={`url(#${clip})`}>
        <path d="M128 44Q166 80 154 114Q142 132 104 137H180V40Z" fill="var(--hearth-clay-shade)" />
        <rect x="20" y="78" width="160" height="26" fill="var(--hearth-slip)" />
        <path
          d="M20 91Q25.0 86 30 91Q35.0 96 40 91Q45.0 86 50 91Q55.0 96 60 91Q65.0 86 70 91Q75.0 96 80 91Q85.0 86 90 91Q95.0 96 100 91Q105.0 86 110 91Q115.0 96 120 91Q125.0 86 130 91Q135.0 96 140 91Q145.0 86 150 91Q155.0 96 160 91Q165.0 86 170 91Q175.0 96 180 91"
          fill="none"
          stroke="var(--hearth-clay)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M20 72H180M20 110H180" stroke="var(--hearth-incision)" strokeWidth="1.8" />
      </g>
      <ellipse cx="100" cy="44" rx="56" ry="13" fill="var(--hearth-rim)" />
      <ellipse cx="100" cy="45" rx="40" ry="6" fill="var(--hearth-broth)" />
      <circle cx="84" cy="171" r="13" fill="var(--hearth-stone-shade)" />
      <circle cx="84" cy="171" r="9.5" fill="var(--hearth-stone)" />
      <circle cx="85" cy="172" r="4.8" fill="none" stroke="var(--hearth-stone-ring)" strokeWidth="1.2" opacity="0.7" />
      <path
        d="M74.5 171A9.5 9.5 0 0 1 93.5 171"
        fill="none"
        stroke="var(--hearth-stone-crack)"
        strokeWidth="2.4"
        opacity="0.5"
      />
      <circle cx="116" cy="171" r="13" fill="var(--hearth-stone-shade)" />
      <circle cx="116" cy="171" r="9.5" fill="var(--hearth-stone)" />
      <circle cx="117" cy="172" r="4.8" fill="none" stroke="var(--hearth-stone-ring)" strokeWidth="1.2" opacity="0.7" />
      <path
        d="M106.5 171A9.5 9.5 0 0 1 125.5 171"
        fill="none"
        stroke="var(--hearth-stone-crack)"
        strokeWidth="2.4"
        opacity="0.5"
      />
      <circle cx="100" cy="149" r="12" fill="var(--hearth-stone-shade)" />
      <circle cx="100" cy="149" r="8.5" fill="var(--hearth-stone)" />
      <circle cx="101" cy="150" r="4.2" fill="none" stroke="var(--hearth-stone-ring)" strokeWidth="1.2" opacity="0.7" />
      <path
        d="M91.5 149A8.5 8.5 0 0 1 108.5 149"
        fill="none"
        stroke="var(--hearth-stone-crack)"
        strokeWidth="2.4"
        opacity="0.5"
      />
      <path
        className="hearth-flame"
        d="M64 184C62 176 66 170 70 166C71 172 74 176 74 184Z"
        fill="var(--hearth-flame)"
      />
      <path
        className="hearth-flame"
        d="M126 184C126 176 129 171 133 167C134 173 137 178 136 184Z"
        fill="var(--hearth-flame)"
      />
      <g>
        <g className="hearth-steam">
          <circle cx="84" cy="26" r="9" fill="var(--hearth-steam)" />
          <circle cx="76" cy="30" r="6" fill="var(--hearth-steam)" />
          <circle cx="92" cy="31" r="6.5" fill="var(--hearth-steam)" />
        </g>
        <g className="hearth-steam">
          <circle cx="102" cy="26" r="9" fill="var(--hearth-steam)" />
          <circle cx="94" cy="30" r="6" fill="var(--hearth-steam)" />
          <circle cx="110" cy="31" r="6.5" fill="var(--hearth-steam)" />
        </g>
        <g className="hearth-steam">
          <circle cx="120" cy="26" r="9" fill="var(--hearth-steam)" />
          <circle cx="112" cy="30" r="6" fill="var(--hearth-steam)" />
          <circle cx="128" cy="31" r="6.5" fill="var(--hearth-steam)" />
        </g>
      </g>
    </svg>
  );
}
