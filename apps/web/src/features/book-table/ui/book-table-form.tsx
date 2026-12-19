import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { codeMessage, errorMessage } from '@/shared/i18n/error-message';
import { formatDate, formatTime } from '@/shared/i18n/format';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';
import { Input } from '@/shared/ui/atoms/input';
import { cn } from '@/shared/ui/cn';
import { Field } from '@/shared/ui/molecules/field';

import { reservationSchema } from '../api/reservation-schema';
import { useBookTable } from '../api/use-book-table';
import { useCheckAvailabilityOf } from '../api/use-check-availability';

type FormValues = z.infer<typeof reservationSchema>;

interface Props {
  readonly restaurantId: string;
  readonly customerId: string;
  /** In a column by default; a row fits it under the home's cover. */
  readonly className?: string;
}

export function BookTableForm({ restaurantId, customerId, className }: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const bookTable = useBookTable({ restaurantId, customerId });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(reservationSchema), defaultValues: { partySize: 2, time: '21:00' } });

  const [date, time, partySize] = useWatch({ control, name: ['date', 'time', 'partySize'] });
  const availability = useCheckAvailabilityOf({ restaurantId, date, time, partySize });

  const submit = handleSubmit((values) => {
    bookTable.book(values);
  });

  return (
    <form
      aria-label={t('book.title')}
      onSubmit={(event) => void submit(event)}
      className={cn('flex max-w-sm flex-col gap-4', className)}
      noValidate
    >
      <Field label={t('book.date')} error={errors.date && t('book.invalid')} className="flex-1">
        <Input type="date" {...register('date')} />
      </Field>
      <Field label={t('book.time')} error={errors.time && t('book.invalid')} className="flex-1">
        <Input type="time" {...register('time')} />
      </Field>
      <Field label={t('book.partySize')} error={errors.partySize && t('book.invalid')} className="flex-1">
        <Input type="number" {...register('partySize', { valueAsNumber: true })} />
      </Field>
      <Button type="submit" disabled={bookTable.isPending || availability?.available === false}>
        {t('book.submit')}
      </Button>
      {bookTable.error && <ErrorText className="basis-full">{errorMessage(bookTable.error, t)}</ErrorText>}
      {(bookTable.confirmation ?? availability) && (
        <p role="status" className="basis-full">
          {bookTable.confirmation
            ? t('book.confirmed', {
                tableCode: bookTable.confirmation.tableCode,
                date: formatDate(bookTable.confirmation.date, i18n.language),
                time: formatTime(bookTable.confirmation.time, i18n.language),
              })
            : availability?.available
              ? t('book.available')
              : codeMessage(availability?.available === false ? availability.reason : '', t)}
        </p>
      )}
    </form>
  );
}
