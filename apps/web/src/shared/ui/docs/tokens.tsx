import { type ReactNode, useEffect, useRef, useState } from 'react';

const COLOR_TOKENS = [
  ['background', 'Page background'],
  ['foreground', 'Text on the page'],
  ['muted', 'Quiet surfaces'],
  ['muted-foreground', 'Secondary text'],
  ['border', 'Lines and dividers'],
  ['input', 'Form control borders'],
  ['ring', 'Focus outline'],
  ['primary', 'Main actions and brand'],
  ['primary-foreground', 'Text on primary'],
  ['accent', 'Hovered and selected items'],
  ['accent-foreground', 'Text on accent'],
  ['popover', 'Floating panels'],
  ['popover-foreground', 'Text on floating panels'],
  ['destructive', 'Errors and destructive actions'],
] as const;

const TEXT_SIZES = [
  ['text-xs', 'Captions'],
  ['text-sm', 'Labels, buttons, helper text'],
  ['text-base', 'Body'],
  ['text-lg', 'Brand and section titles'],
  ['text-2xl', 'Page titles'],
] as const;

const RADII = [['control', 'Buttons and inputs']] as const;

function useResolvedVariable(name: string): readonly [React.RefObject<HTMLDivElement | null>, string] {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (ref.current) setValue(getComputedStyle(ref.current).getPropertyValue(`--${name}`).trim());
  }, [name]);
  return [ref, value];
}

function Swatch({ token, usage }: { readonly token: string; readonly usage: string }): React.JSX.Element {
  const [ref, value] = useResolvedVariable(token);
  return (
    <div ref={ref} className="flex items-center gap-3 py-2">
      <div className="h-10 w-16 rounded-control border border-border" style={{ backgroundColor: `var(--${token})` }} />
      <div className="text-sm">
        <div className="font-medium">
          bg-{token} <span className="text-muted-foreground">/ --{token}</span>
        </div>
        <div className="text-muted-foreground">
          {usage} · {value}
        </div>
      </div>
    </div>
  );
}

function ThemePanel({
  theme,
  children,
}: {
  readonly theme: 'light' | 'dark';
  readonly children: ReactNode;
}): React.JSX.Element {
  return (
    <div data-theme={theme} className="flex-1 rounded-control border border-border bg-background p-4 text-foreground">
      <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{theme}</div>
      {children}
    </div>
  );
}

/** Every swatch reads its value from the CSS, so this page cannot drift from theme.css. */
export function ColorTokens(): React.JSX.Element {
  return (
    <div className="flex gap-4">
      {(['light', 'dark'] as const).map((theme) => (
        <ThemePanel key={theme} theme={theme}>
          {COLOR_TOKENS.map(([token, usage]) => (
            <Swatch key={token} token={token} usage={usage} />
          ))}
        </ThemePanel>
      ))}
    </div>
  );
}

export function TypeScale(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 font-sans">
      {TEXT_SIZES.map(([cls, usage]) => (
        <div key={cls} className="flex items-baseline gap-4 border-b border-border pb-2">
          <code className="w-24 shrink-0 text-xs text-muted-foreground">{cls}</code>
          <span className={cls}>The quick brown fox books a table for two</span>
          <span className="ml-auto text-xs text-muted-foreground">{usage}</span>
        </div>
      ))}
    </div>
  );
}

export function RadiusTokens(): React.JSX.Element {
  return (
    <div className="flex gap-6">
      {RADII.map(([name, usage]) => (
        <div key={name} className="text-sm">
          <div
            className="mb-2 h-16 w-24 border border-border bg-primary"
            style={{ borderRadius: `var(--radius-${name})` }}
          />
          <div className="font-medium">rounded-{name}</div>
          <div className="text-muted-foreground">{usage}</div>
        </div>
      ))}
    </div>
  );
}
