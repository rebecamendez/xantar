import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { errorMessage } from '@/shared/i18n/error-message';
import { formatDate, formatTime } from '@/shared/i18n/format';
import { Button } from '@/shared/ui/atoms/button';
import { Input } from '@/shared/ui/atoms/input';
import { cn } from '@/shared/ui/cn';

import { reservationSchema } from '../api/reservation-schema';
import { useBookTable } from '../api/use-book-table';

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
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(reservationSchema), defaultValues: { partySize: 2, time: '21:00' } });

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
      <label className="flex flex-1 flex-col gap-1 text-sm">
        {t('book.date')}
        <Input type="date" {...register('date')} />
        {errors.date && <span className="text-destructive">{t('book.invalid')}</span>}
      </label>
      <label className="flex flex-1 flex-col gap-1 text-sm">
        {t('book.time')}
        <Input type="time" {...register('time')} />
        {errors.time && <span className="text-destructive">{t('book.invalid')}</span>}
      </label>
      <label className="flex flex-1 flex-col gap-1 text-sm">
        {t('book.partySize')}
        <Input type="number" {...register('partySize', { valueAsNumber: true })} />
        {errors.partySize && <span className="text-destructive">{t('book.invalid')}</span>}
      </label>
      <Button type="submit" disabled={bookTable.isPending}>
        {t('book.submit')}
      </Button>
      {bookTable.error && (
        <p role="alert" className="basis-full text-destructive">
          {errorMessage(bookTable.error, t)}
        </p>
      )}
      {bookTable.confirmation && (
        <p role="status" className="basis-full">
          {t('book.confirmed', {
            tableCode: bookTable.confirmation.tableCode,
            date: formatDate(bookTable.confirmation.date, i18n.language),
            time: formatTime(bookTable.confirmation.time, i18n.language),
          })}
        </p>
      )}
    </form>
  );
}
