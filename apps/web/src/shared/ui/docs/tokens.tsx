const BRAND_COLORS = [
  ['brand-barro', 'Barro', 'The main color: actions and links'],
  ['brand-melado', 'Amarillo melado', 'The accent: warmth and highlights'],
  ['brand-barro-cocido', 'Barro cocido', 'Text and depth'],
  ['brand-pan', 'Pan', 'Quiet blocks and lines'],
  ['brand-crema', 'Crema', 'The page background'],
] as const;

const COLOR_GROUPS = [
  [
    'Surfaces',
    [
      ['background', 'Page background · Crema'],
      ['card', 'Cards and forms · from Crema'],
      ['popover', 'Floating panels · same as card'],
      ['muted', 'Quiet blocks · Pan'],
      ['accent', 'Hovered and selected items · from Melado'],
    ],
  ],
  [
    'Text',
    [
      ['foreground', 'Text · from Barro cocido'],
      ['muted-foreground', 'Secondary text · from Barro cocido'],
      ['primary-foreground', 'Text on primary'],
      ['accent-foreground', 'Text on accent'],
      ['popover-foreground', 'Text on floating panels · same as foreground'],
    ],
  ],
  [
    'Lines',
    [
      ['border', 'Cards and dividers, decorative · from Pan'],
      ['input', 'Form field borders, 3:1 · from Pan'],
      ['ring', 'Focus outline · same as primary'],
    ],
  ],
  [
    'Actions and states',
    [
      ['primary', 'Main actions, links · Barro'],
      ['primary-strong', 'Hover on primary · Barro cocido'],
      ['highlight', 'Accents · Amarillo melado'],
      ['destructive', 'Errors, with an icon and text · same as primary-strong'],
      ['disabled', 'Text and border of what cannot be used · from Pan'],
    ],
  ],
] as const;

const TEXT_SIZES = [
  ['text-xs', 'font-sans', 'Group labels in a list'],
  ['text-sm', 'font-sans', 'Form labels, small buttons, notices'],
  ['text-base', 'font-sans', 'Body, buttons and fields'],
  ['text-lg', 'font-sans', 'The intro under the headline'],
  ['text-3xl', 'font-display', 'Page titles and the logo in the header'],
  ['text-6xl', 'font-display', 'The headline and the motto (text-7xl on wide screens)'],
] as const;

const TYPE_DETAILS = [
  ['leading-headline', 'font-display text-5xl leading-headline', 'Tight lines for the headline', 'The pot\nis already'],
  [
    'tracking-eyebrow',
    'text-sm font-semibold uppercase tracking-eyebrow text-primary',
    'Wide caps for the small text above it',
    'Xantar: eating, in Galician',
  ],
] as const;

const RADII = [
  ['control', 'var(--radius-control)', 'Fields and selects'],
  ['full', '999px', 'Buttons and chips'],
] as const;

/** Half the swatch is the light value and half the dark one, each read from the CSS: this page cannot drift from theme.css. */
function ColorCard({ token, usage }: { readonly token: string; readonly usage: string }): React.JSX.Element {
  return (
    <div className="overflow-hidden rounded-control border border-border bg-card">
      <div className="flex h-16">
        {(['light', 'dark'] as const).map((theme) => (
          <div
            key={theme}
            data-theme={theme}
            className="flex-1 border-border first:border-r"
            style={{ backgroundColor: `var(--${token})` }}
          />
        ))}
      </div>
      <div className="p-3 text-sm">
        <div className="font-semibold">{token}</div>
        <div className="text-muted-foreground">{usage}</div>
        <code className="mt-1 block text-xs text-muted-foreground">bg-{token}</code>
      </div>
    </div>
  );
}

export function BrandColors(): React.JSX.Element {
  return (
    <div className="sb-unstyled grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
      {BRAND_COLORS.map(([token, name, usage]) => (
        <div key={token} className="overflow-hidden rounded-control border border-border bg-card">
          <div className="h-24" style={{ backgroundColor: `var(--${token})` }} />
          <div className="p-3 text-sm">
            <div className="font-display text-lg">{name}</div>
            <div className="text-muted-foreground">{usage}</div>
            <code className="mt-1 block text-xs text-muted-foreground">--{token}</code>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ColorTokens(): React.JSX.Element {
  return (
    <div className="sb-unstyled flex flex-col gap-8">
      {COLOR_GROUPS.map(([group, tokens]) => (
        <section key={group}>
          <h3 className="mb-3 font-display text-xl">{group}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
            {tokens.map(([token, usage]) => (
              <ColorCard key={token} token={token} usage={usage} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function TypeScale(): React.JSX.Element {
  return (
    <div className="sb-unstyled flex flex-col gap-3">
      {TEXT_SIZES.map(([cls, family, usage]) => (
        <div key={cls} className="flex items-baseline gap-4 border-b border-border pb-2">
          <code className="w-24 shrink-0 text-xs text-muted-foreground">{cls}</code>
          <span className={`${family} ${cls}`}>Book a table for two</span>
          <span className="ml-auto text-xs text-muted-foreground">{usage}</span>
        </div>
      ))}
    </div>
  );
}

export function TypeDetails(): React.JSX.Element {
  return (
    <div className="sb-unstyled flex flex-col gap-3">
      {TYPE_DETAILS.map(([token, classes, usage, sample]) => (
        <div key={token} className="flex items-center gap-4 border-b border-border pb-2">
          <code className="w-36 shrink-0 text-xs text-muted-foreground">{token}</code>
          <span className={`whitespace-pre-line ${classes}`}>{sample}</span>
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
          <div className="mb-2 h-16 w-40 border border-border bg-primary" style={{ borderRadius: radius }} />
          <div className="font-medium">rounded-{name}</div>
          <div className="text-muted-foreground">{usage}</div>
        </div>
      ))}
    </div>
  );
}
