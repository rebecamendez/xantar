import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../cn';

const badge = cva('inline-flex min-h-7 items-center rounded-full px-3 text-sm font-semibold', {
  variants: {
    tone: {
      active: 'bg-accent text-accent-foreground',
      quiet: 'bg-muted text-muted-foreground',
    },
  },
  defaultVariants: { tone: 'active' },
});

type BadgeProps = Omit<React.ComponentProps<'span'>, 'className'> & VariantProps<typeof badge> & { className?: string };

/** The state of a thing, always in words: active for what is live, quiet for what is over. */
export function Badge({ className, tone, ...props }: BadgeProps): React.JSX.Element {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}
