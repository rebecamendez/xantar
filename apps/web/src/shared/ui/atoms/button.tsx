import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../cn';

const button = cva(
  'inline-flex items-center justify-center rounded-control px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:opacity-90',
        outline: 'border border-border bg-transparent hover:bg-border/40',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

type ButtonProps = Omit<ButtonPrimitive.Props, 'className'> & VariantProps<typeof button> & { className?: string };

export function Button({ className, variant, ...props }: ButtonProps): React.JSX.Element {
  return <ButtonPrimitive className={cn(button({ variant }), className)} {...props} />;
}
