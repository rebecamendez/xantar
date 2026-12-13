import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../cn';

const button = cva(
  'inline-flex items-center justify-center rounded-full border-[1.5px] font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:border-muted disabled:bg-transparent disabled:text-disabled',
  {
    variants: {
      variant: {
        primary:
          'border-primary bg-primary text-primary-foreground hover:border-primary-strong hover:bg-primary-strong',
        outline: 'border-input bg-transparent hover:bg-muted',
        ghost:
          'border-transparent bg-transparent hover:bg-muted aria-pressed:bg-accent aria-pressed:text-accent-foreground',
      },
      size: {
        default: 'min-h-13 px-8 text-base',
        sm: 'min-h-11 px-5 text-sm',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

type ButtonProps = Omit<ButtonPrimitive.Props, 'className'> & VariantProps<typeof button> & { className?: string };

/** The action of a screen: primary for the main one, outline for a quiet one, ghost for a toggle in a bar. */
export function Button({ className, variant, size, ...props }: ButtonProps): React.JSX.Element {
  return <ButtonPrimitive className={cn(button({ variant, size }), className)} {...props} />;
}
