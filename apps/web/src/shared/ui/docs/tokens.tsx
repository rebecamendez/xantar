import { type ReactNode, useEffect, useRef, useState } from 'react';

const COLOR_TOKENS = [
  ['background', 'Page background · Crema'],
  ['foreground', 'Text · from Barro cocido'],
  ['card', 'Cards and forms · from Crema'],
  ['muted', 'Quiet blocks · Pan'],
  ['muted-foreground', 'Secondary text · from Barro cocido'],
  ['border', 'Cards and dividers, decorative · from Pan'],
  ['input', 'Form field borders, 3:1 · from Pan'],
  ['disabled', 'Text and border of what cannot be used · from Pan'],
  ['ring', 'Focus outline · Barro'],
  ['primary', 'Main actions, links · Barro'],
  ['primary-foreground', 'Text on primary'],
  ['primary-strong', 'Hover on primary · Barro cocido'],
  ['highlight', 'Accents · Amarillo melado'],
  ['accent', 'Hovered and selected items · from Melado'],
  ['accent-foreground', 'Text on accent'],
  ['popover', 'Floating panels, as card'],
  ['popover-foreground', 'Text on floating panels'],
  ['destructive', 'Errors, with an icon and text · Barro cocido'],
] as const;

const TEXT_SIZES = [
  ['text-xs', 'Captions'],
  ['text-sm', 'Labels, buttons, helper text'],
  ['text-base', 'Body'],
  ['text-lg', 'Brand and section titles'],
  ['text-2xl', 'Page titles'],
] as const;

const RADII = [
  ['control', 'var(--radius-control)', 'Fields and selects'],
  ['full', '999px', 'Buttons and chips'],
] as const;

function Swatch({ token, usage }: { readonly token: string; readonly usage: string }): React.JSX.Element {
  // Read the color the browser resolved for this theme: the variable itself holds both, as light-dark().
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (ref.current) setValue(getComputedStyle(ref.current).backgroundColor);
  }, []);
  return (
    <div className="flex items-center gap-3 py-2">
      <div
        ref={ref}
        className="h-10 w-16 rounded-control border border-border"
        style={{ backgroundColor: `var(--${token})` }}
      />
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

export function TypeFamilies(): React.JSX.Element {
  // sb-unstyled keeps the docs page's own paragraph styles off these samples.
  return (
    <div className="sb-unstyled flex flex-col gap-6">
      <div className="border-b border-border pb-4">
        <code className="text-xs text-muted-foreground">font-display · Fraunces</code>
        <p className="font-display text-5xl leading-none">
          A pota xa está no <em className="text-primary">lume.</em>
        </p>
      </div>
      <div className="border-b border-border pb-4">
        <code className="text-xs text-muted-foreground">font-sans · Work Sans</code>
        <p className="font-sans text-base">Regular, 400: body text and form fields.</p>
        <p className="font-sans text-sm font-semibold">Semibold, 600: labels and buttons.</p>
      </div>
    </div>
  );
}

export function RadiusTokens(): React.JSX.Element {
  return (
    <div className="flex gap-6">
      {RADII.map(([name, radius, usage]) => (
        <div key={name} className="text-sm">
          <div className="mb-2 h-16 w-24 border border-border bg-primary" style={{ borderRadius: radius }} />
          <div className="font-medium">rounded-{name}</div>
          <div className="text-muted-foreground">{usage}</div>
        </div>
      ))}
    </div>
  );
}
