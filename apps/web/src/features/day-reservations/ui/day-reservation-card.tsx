import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { formatTime } from '@/shared/i18n/format';
import { Badge } from '@/shared/ui/atoms/badge';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import { canMarkNoShow, type DayReservation, minutesSinceStart } from '../model/day-reservation';

interface Props {
  readonly date: string;
  readonly reservation: DayReservation;
  readonly noShowThreshold: number;
  readonly now: Date;
  readonly onMark: (reservation: DayReservation) => void;
  readonly isMarking?: boolean;
  /** What went wrong the last time it was marked, already in words. */
  readonly error?: string | undefined;
}

export function DayReservationCard({
  date,
  reservation,
  noShowThreshold,
  now,
  onMark,
  isMarking = false,
  error,
}: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const { time, partySize, status, zone, tableCode, customerName, customerPhone, customerNoShowCount } = reservation;
  const minutes = minutesSinceStart(date, reservation, now);

  const hint = ((): string => {
    if (status === 'cancelled') return t('staff.cancelled');
    if (status === 'no_show') return t('staff.alreadyNoShow');
    if (minutes === null) return t('staff.notStarted');
    return minutes < 60
      ? t('staff.startedAgoMinutes', { count: minutes })
      : t('staff.startedAgoHours', { count: Math.floor(minutes / 60) });
  })();

  return (
    <article className="flex flex-col gap-4 rounded-control bg-card p-6 shadow-raised">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold">{formatTime(time, i18n.language)}</p>
          <h2 className="font-display text-3xl italic">{customerName}</h2>
          <p className="text-muted-foreground">
            {[
              t('reservations.partySize', { size: partySize }),
              t(`reservations.zone.${zone}`),
              t('reservations.table', { tableCode }),
              customerPhone,
            ].join(' · ')}
          </p>
        </div>
        <Badge tone={status === 'confirmed' || status === 'pending' ? 'active' : 'quiet'}>
          {t(`reservations.status.${status}`)}
        </Badge>
      </div>
      {confirming ? (
        <div
          role="group"
          aria-label={t('staff.confirmTitle')}
          className="flex flex-col gap-3 rounded-control bg-muted p-4"
        >
          <p className="font-semibold">{t('staff.confirmTitle')}</p>
          <p>
            {t('staff.confirmBody', {
              from: customerNoShowCount,
              to: customerNoShowCount + 1,
              threshold: noShowThreshold,
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={isMarking}
              onClick={() => {
                onMark(reservation);
                setConfirming(false);
              }}
            >
              {t('staff.confirmYes')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t('staff.confirmNo')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {status === 'confirmed' && (
            <Button
              variant="outline"
              size="sm"
              disabled={isMarking || !canMarkNoShow(date, reservation, now)}
              onClick={() => {
                setConfirming(true);
              }}
            >
              {t('staff.markNoShow')}
            </Button>
          )}
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </article>
  );
}
