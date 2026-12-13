import { Input as InputPrimitive } from '@base-ui/react/input';

import { cn } from '../cn';

type InputProps = Omit<InputPrimitive.Props, 'className'> & { className?: string };

export function Input({ className, type, ...props }: InputProps): React.JSX.Element {
  return (
    <InputPrimitive
      type={type}
      className={cn(
        'rounded-control border border-border bg-transparent px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  );
}
