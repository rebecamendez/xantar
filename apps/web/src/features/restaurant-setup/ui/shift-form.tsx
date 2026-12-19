import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { ApiError } from '@/shared/api/problem';
import { codeMessage, errorMessage } from '@/shared/i18n/error-message';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';
import { Input } from '@/shared/ui/atoms/input';
import { Field } from '@/shared/ui/molecules/field';

import { type ShiftFormValues, shiftSchema } from '../api/setup-schemas';
import { belongsTo, codeOf, SHIFT_CLOSES_CODES } from '../model/problem-fields';

interface Props {
  readonly weekdayName: string;
  readonly isPending: boolean;
  readonly error: ApiError | null;
  readonly onSave: (values: ShiftFormValues) => void;
  readonly onCancel: () => void;
}

export function ShiftForm({ weekdayName, isPending, error, onSave, onCancel }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftSchema),
    defaultValues: { opensAt: '13:00', closesAt: '16:00' },
  });
  const submit = handleSubmit(onSave);
  const closesError = errors.closesAt
    ? t('setup.shift.invalidHours')
    : belongsTo(error, SHIFT_CLOSES_CODES)
      ? codeMessage(codeOf(error) ?? '', t)
      : undefined;

  return (
    <form
      aria-label={t('setup.shift.new', { day: weekdayName })}
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4 rounded-control bg-muted p-5"
      noValidate
    >
      <div>
        <p className="font-semibold">{t('setup.shift.new', { day: weekdayName })}</p>
        <p className="text-sm text-muted-foreground">{t('setup.shift.hint')}</p>
      </div>
      <div className="flex flex-wrap gap-4">
        <Field label={t('setup.shift.opens')} error={errors.opensAt && t('setup.invalid')} className="flex-1">
          <Input type="time" disabled={isPending} {...register('opensAt')} />
        </Field>
        <Field label={t('setup.shift.closes')} error={closesError} className="flex-1">
          <Input type="time" disabled={isPending} {...register('closesAt')} />
        </Field>
      </div>
      {error && !belongsTo(error, SHIFT_CLOSES_CODES) && <ErrorText>{errorMessage(error, t)}</ErrorText>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={isPending}>
          {error && !belongsTo(error, SHIFT_CLOSES_CODES) ? t('setup.retry') : t('setup.shift.save')}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={onCancel}>
          {t('setup.cancel')}
        </Button>
        {isPending && (
          <p role="status" className="text-sm text-muted-foreground">
            {t('setup.saving')}
          </p>
        )}
      </div>
    </form>
  );
}
