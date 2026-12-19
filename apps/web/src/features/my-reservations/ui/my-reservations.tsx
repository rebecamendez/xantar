import { useTranslation } from 'react-i18next';

import { errorMessage } from '@/shared/i18n/error-message';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import { useCancelMyReservation } from '../api/use-cancel-reservation';
import { useMyReservations } from '../api/use-my-reservations';
import { isActive, type MyReservation } from '../model/my-reservation';
import { ReservationCard } from './reservation-card';

/** Still to come: active, and not before now. The restaurant's date and time are read as the browser's clock. */
function isUpcoming(reservation: MyReservation, now: Date): boolean {
  return isActive(reservation) && new Date(`${reservation.date}T${reservation.time}`) >= now;
}

export function MyReservations(): React.JSX.Element {
  const { t } = useTranslation();
  const { reservations, error } = useMyReservations();
  const cancel = useCancelMyReservation();

  if (error) return <ErrorText>{errorMessage(error, t)}</ErrorText>;
  if (!reservations) return <p role="status">{t('reservations.loading')}</p>;
  if (reservations.length === 0) return <p role="status">{t('reservations.empty')}</p>;

  const now = new Date();
  const upcoming = reservations.filter((each) => isUpcoming(each, now));
  const past = reservations.filter((each) => !isUpcoming(each, now)).reverse();

  const section = (title: string, items: readonly MyReservation[], mayCancel: boolean): React.JSX.Element | null =>
    items.length === 0 ? null : (
      <section aria-label={title} className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-eyebrow text-muted-foreground uppercase">{title}</h2>
        {items.map((reservation) => (
          <ReservationCard
            key={reservation.id}
            reservation={reservation}
            onCancel={mayCancel ? cancel.cancel : undefined}
            isCancelling={cancel.pendingId === reservation.id}
            error={cancel.errorId === reservation.id && cancel.error ? errorMessage(cancel.error, t) : undefined}
          />
        ))}
      </section>
    );

  return (
    <>
      {section(t('reservations.upcoming'), upcoming, true)}
      {section(t('reservations.past'), past, false)}
    </>
  );
}
