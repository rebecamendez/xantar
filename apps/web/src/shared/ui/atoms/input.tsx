import { Input as InputPrimitive } from '@base-ui/react/input';

import { cn } from '../cn';

type InputProps = Omit<InputPrimitive.Props, 'className'> & { className?: string };

/** A one-line field for text or numbers: pair it with a visible label. */
export function Input({ className, type, ...props }: InputProps): React.JSX.Element {
  return (
    <InputPrimitive
      type={type}
      className={cn(
        'min-h-13 rounded-control border-[1.5px] border-input bg-background px-4 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:border-muted disabled:text-disabled aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  );
}
