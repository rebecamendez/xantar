import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/shared/api/problem';
import { errorMessage } from '@/shared/i18n/error-message';
import { formatDate, formatTime } from '@/shared/i18n/format';
import { Button } from '@/shared/ui/atoms/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/atoms/select';
import { Field } from '@/shared/ui/molecules/field';

import { useAvailabilityForChange } from '../api/use-availability-for-change';
import { useChangeMyReservation } from '../api/use-change-my-reservation';
import { PARTY_SIZES, timesAround } from '../model/change-options';
import type { MyReservation } from '../model/my-reservation';

interface Props {
  readonly reservation: MyReservation;
  readonly onChanged: () => void;
  readonly onClose: () => void;
}

const SIZE_ITEMS = PARTY_SIZES.map((size) => ({ value: String(size), label: String(size) }));

/** Pick another time or party size: the hours that do not admit the change are struck through, and nothing is saved unless a table fits. */
export function ChangeReservationPanel({ reservation, onChanged, onClose }: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const [partySize, setPartySize] = useState(reservation.partySize);
  const [time, setTime] = useState(reservation.time);
  const save = useChangeMyReservation(onChanged);
  const times = timesAround(reservation.time);
  const availability = useAvailabilityForChange(reservation, times, partySize);
  const chosen = availability.get(time);
  const unchanged = partySize === reservation.partySize && time === reservation.time;
  const when = `${formatDate(reservation.date, i18n.language)} · ${formatTime(reservation.time, i18n.language)}`;

  return (
    <div className="flex flex-col gap-4 rounded-control bg-muted p-5">
      <p className="font-semibold">{t('reservations.change.title')}</p>
      <div className="flex flex-wrap items-end gap-4">
        <Field label={t('reservations.change.partySize')}>
          <Select
            items={SIZE_ITEMS}
            value={String(partySize)}
            disabled={save.isPending}
            onValueChange={(value) => {
              if (value) setPartySize(Number(value));
            }}
          >
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SIZE_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div role="group" aria-labelledby={`change-time-${reservation.id}`} className="flex flex-col gap-1 text-sm">
          <span id={`change-time-${reservation.id}`}>{t('reservations.change.time')}</span>
          <div className="flex flex-wrap gap-2">
            {times.map((option) => (
              <Button
                key={option}
                variant="ghost"
                size="sm"
                aria-pressed={option === time}
                disabled={save.isPending || (availability.get(option) === false && option !== time)}
                className={availability.get(option) === false ? 'line-through' : ''}
                onClick={() => {
                  setTime(option);
                }}
              >
                {formatTime(option, i18n.language)}
              </Button>
            ))}
          </div>
        </div>
      </div>
      {save.isPending && <p role="status">{t('reservations.change.searching')}</p>}
      {!save.isPending && chosen === false && (
        <div role="status" className="flex flex-col gap-1 rounded-control border-[1.5px] border-input p-4">
          <p className="font-semibold">
            {t('reservations.change.noTable', { size: partySize, time: formatTime(time, i18n.language) })}
          </p>
          <p>{t('reservations.change.tryAnother')}</p>
        </div>
      )}
      {!save.isPending && save.error && (
        <div role="alert" className="flex flex-col gap-1 rounded-control border-[1.5px] border-destructive p-4">
          <p className="font-semibold">{t('reservations.change.failed')}</p>
          <p>
            {save.error instanceof ApiError && save.error.problem.code
              ? errorMessage(save.error, t)
              : t('reservations.change.failedDetail')}
          </p>
        </div>
      )}
      {!save.isPending && chosen === false && (
        <p className="text-sm text-muted-foreground">
          {t('reservations.change.stays', { when, size: reservation.partySize })}
        </p>
      )}
      {chosen !== false && !save.error && (
        <p className="text-sm text-muted-foreground">{t('reservations.change.keepNote')}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          size="sm"
          disabled={save.isPending || unchanged || chosen !== true}
          onClick={() => {
            save.change(reservation, { partySize, time });
          }}
        >
          {t(
            save.isPending
              ? 'reservations.change.saving'
              : save.error
                ? 'reservations.change.retry'
                : 'reservations.change.save',
          )}
        </Button>
        <Button variant="outline" size="sm" disabled={save.isPending} onClick={onClose}>
          {t('reservations.change.discard')}
        </Button>
      </div>
    </div>
  );
}
