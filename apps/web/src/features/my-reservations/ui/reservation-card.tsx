import { useTranslation } from 'react-i18next';

import { formatDate, formatTime } from '@/shared/i18n/format';
import { Badge } from '@/shared/ui/atoms/badge';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import { isActive, type MyReservation } from '../model/my-reservation';

interface Props {
  readonly reservation: MyReservation;
  /** Left out when it is too late to ask: a reservation that already started has no button. */
  readonly onCancel?: ((reservation: MyReservation) => void) | undefined;
  readonly isCancelling?: boolean;
  /** Left out when it cannot be changed, like `onCancel`. */
  readonly onChange?: ((reservation: MyReservation) => void) | undefined;
  /** The panel to change it, open under the buttons. */
  readonly changePanel?: React.ReactNode;
  /** What to tell about it, such as that it has just changed. */
  readonly notice?: string | undefined;
  /** What went wrong the last time it was cancelled, already in words. */
  readonly error?: string | undefined;
}

export function ReservationCard({
  reservation,
  onCancel,
  isCancelling = false,
  onChange,
  changePanel,
  notice,
  error,
}: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const { restaurantName, date, time, partySize, status, zone, tableCode } = reservation;
  return (
    <article className="flex flex-col gap-4 rounded-control bg-card p-6 shadow-raised">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl italic">{restaurantName}</h3>
          <p className="text-lg font-semibold">{`${formatDate(date, i18n.language)} · ${formatTime(time, i18n.language)}`}</p>
          <p className="text-muted-foreground">
            {[
              t('reservations.partySize', { size: partySize }),
              t(`reservations.zone.${zone}`),
              t('reservations.table', { tableCode }),
            ].join(' · ')}
          </p>
        </div>
        <Badge tone={isActive(reservation) ? 'active' : 'quiet'}>{t(`reservations.status.${status}`)}</Badge>
      </div>
      {notice && (
        <p role="status" className="rounded-control bg-accent p-4 font-semibold text-accent-foreground">
          {notice}
        </p>
      )}
      {isActive(reservation) && onCancel && (
        <div className="flex flex-wrap gap-3">
          {onChange && (
            <Button
              variant="outline"
              size="sm"
              disabled={isCancelling}
              onClick={() => {
                onChange(reservation);
              }}
            >
              {t('reservations.change.open')}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={isCancelling}
            onClick={() => {
              onCancel(reservation);
            }}
          >
            {t('reservations.cancel')}
          </Button>
        </div>
      )}
      {changePanel}
      {error && <ErrorText>{error}</ErrorText>}
    </article>
  );
}
