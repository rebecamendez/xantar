import { CircleAlertIcon } from 'lucide-react';

import { cn } from '../cn';

type ErrorTextProps = React.ComponentProps<'p'>;

/** What went wrong, read out as soon as it shows: never color alone, always the icon and the words. */
export function ErrorText({ className, children, ...props }: ErrorTextProps): React.JSX.Element {
  return (
    <p role="alert" className={cn('flex items-center gap-1.5 text-sm text-destructive', className)} {...props}>
      <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
      {children}
    </p>
  );
}
