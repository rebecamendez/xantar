import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { errorMessage } from '@/shared/i18n/error-message';
import { ErrorText } from '@/shared/ui/atoms/error-text';
import { Input } from '@/shared/ui/atoms/input';
import { Field } from '@/shared/ui/molecules/field';

import { useDayReservations } from '../api/use-day-reservations';
import { useMarkReservationNoShow } from '../api/use-mark-no-show';
import { DayReservationCard } from './day-reservation-card';

interface Props {
  readonly restaurantId: string;
  /** The day to open, as YYYY-MM-DD. */
  readonly initialDate: string;
  /** The clock the cards compare the start with. */
  readonly now?: Date;
}

export function DayReservations({ restaurantId, initialDate, now = new Date() }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const [date, setDate] = useState(initialDate);
  const { reservations, noShowThreshold, error } = useDayReservations(restaurantId, date);
  const marking = useMarkReservationNoShow(restaurantId);

  const list = ((): React.JSX.Element => {
    if (error) return <ErrorText>{errorMessage(error, t)}</ErrorText>;
    if (!reservations || noShowThreshold === undefined) return <p role="status">{t('staff.loading')}</p>;
    if (reservations.length === 0) return <p role="status">{t('staff.empty')}</p>;
    return (
      <section aria-label={t('staff.title')} className="flex flex-col gap-4">
        {reservations.map((reservation) => (
          <DayReservationCard
            key={reservation.id}
            date={date}
            reservation={reservation}
            noShowThreshold={noShowThreshold}
            now={now}
            onMark={(each) => {
              marking.mark(each.id);
            }}
            isMarking={marking.pendingId === reservation.id}
            error={marking.errorId === reservation.id && marking.error ? errorMessage(marking.error, t) : undefined}
          />
        ))}
      </section>
    );
  })();

  return (
    <>
      <Field label={t('staff.date')} className="max-w-xs">
        <Input
          type="date"
          value={date}
          onChange={(event) => {
            if (event.target.value) setDate(event.target.value);
          }}
        />
      </Field>
      {list}
    </>
  );
}
