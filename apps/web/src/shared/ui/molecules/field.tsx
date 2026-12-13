import { Field as FieldPrimitive } from '@base-ui/react/field';

import { ErrorText } from '../atoms/error-text';
import { cn } from '../cn';

interface FieldProps {
  readonly label: string;
  /** The message to show under the control. Giving one marks the control invalid and links the message to it. */
  readonly error?: string | undefined;
  /** One control of the design system, such as an Input: the field labels it. */
  readonly children: React.ReactNode;
  readonly className?: string;
}

/** A form control with its visible label and, when it is wrong, its error. */
export function Field({ label, error, children, className }: FieldProps): React.JSX.Element {
  return (
    <FieldPrimitive.Root invalid={error !== undefined} className={cn('flex flex-col gap-1 text-sm', className)}>
      <FieldPrimitive.Label>{label}</FieldPrimitive.Label>
      {children}
      {error !== undefined && <FieldPrimitive.Error match render={<ErrorText>{error}</ErrorText>} />}
    </FieldPrimitive.Root>
  );
}
