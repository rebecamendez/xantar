import { XIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { errorMessage } from '@/shared/i18n/error-message';
import { formatTime } from '@/shared/i18n/format';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import { useShiftActions } from '../api/use-shift-actions';
import { type Shift, shiftsOf, WEEKDAYS } from '../model/restaurant-setup';
import { ShiftForm } from './shift-form';

interface Props {
  readonly restaurantId: string;
  readonly shifts: readonly Shift[];
  readonly timeZone: string;
}

const DAY_NAMES = {
  1: 'setup.weekday.1',
  2: 'setup.weekday.2',
  3: 'setup.weekday.3',
  4: 'setup.weekday.4',
  5: 'setup.weekday.5',
  6: 'setup.weekday.6',
  7: 'setup.weekday.7',
} as const;

export function WeekShifts({ restaurantId, shifts, timeZone }: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const [adding, setAdding] = useState<number | null>(null);
  const actions = useShiftActions(restaurantId);

  if (shifts.length === 0 && adding === null) {
    return (
      <article className="flex flex-col gap-4 rounded-control bg-card p-6 shadow-raised">
        <h3 className="font-display text-2xl italic">{t('setup.shift.noneTitle')}</h3>
        <p className="text-muted-foreground">{t('setup.shift.noneBody')}</p>
        <div>
          <Button
            size="sm"
            onClick={() => {
              setAdding(1);
            }}
          >
            {t('setup.shift.add')}
          </Button>
        </div>
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-4 rounded-control bg-card p-6 shadow-raised">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-2xl italic">{t('setup.shift.weekTitle')}</h3>
        <span className="text-sm text-muted-foreground">{t('setup.shift.timeZone', { timeZone })}</span>
      </div>
      <ul className="flex flex-col">
        {WEEKDAYS.map((weekday) => {
          const day = t(DAY_NAMES[weekday]);
          const ofDay = shiftsOf(shifts, weekday);
          return (
            <li key={weekday} className="flex flex-col gap-3 border-t-[1.5px] border-border py-3 first:border-t-0">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <h4 className="w-26 font-semibold">{day}</h4>
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {ofDay.length === 0 && <span className="text-muted-foreground">{t('setup.shift.closed')}</span>}
                  {ofDay.map((shift) => {
                    const range = `${formatTime(shift.opensAt, i18n.language)} – ${formatTime(shift.closesAt, i18n.language)}`;
                    return (
                      <span
                        key={shift.id}
                        className="inline-flex items-center gap-0.5 rounded-full bg-accent pl-3.5 font-semibold text-accent-foreground"
                      >
                        {range}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-w-11 px-0"
                          aria-label={t('setup.shift.remove', { range, day })}
                          disabled={actions.removingId === shift.id}
                          onClick={() => {
                            actions.remove(shift.id);
                          }}
                        >
                          <XIcon aria-hidden="true" className="size-4" />
                        </Button>
                      </span>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={t('setup.shift.addOn', { day })}
                  onClick={() => {
                    actions.resetAdd();
                    setAdding(weekday);
                  }}
                >
                  {t('setup.shift.add')}
                </Button>
              </div>
              {adding === weekday && (
                <ShiftForm
                  weekdayName={day}
                  isPending={actions.isAdding}
                  error={actions.addError}
                  onCancel={() => {
                    actions.resetAdd();
                    setAdding(null);
                  }}
                  onSave={(values) => {
                    actions.add({ weekday, ...values }, () => {
                      setAdding(null);
                    });
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      {actions.removeError && <ErrorText>{errorMessage(actions.removeError, t)}</ErrorText>}
    </article>
  );
}
