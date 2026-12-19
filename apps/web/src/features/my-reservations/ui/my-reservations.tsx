import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { errorMessage } from '@/shared/i18n/error-message';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';
import { LoadMore } from '@/shared/ui/molecules/load-more';

import { useCancelMyReservation } from '../api/use-cancel-reservation';
import { useMyReservations } from '../api/use-my-reservations';
import type { ReservationTiming } from '../model/my-reservation';
import { ChangeReservationPanel } from './change-reservation-panel';
import { ReservationCard } from './reservation-card';

interface ListProps {
  readonly when: ReservationTiming;
  readonly title: string;
  /** What shows under the list once there is nothing more to load. */
  readonly children?: React.ReactNode;
}

function ReservationList({ when, title, children }: ListProps): React.JSX.Element {
  const { t } = useTranslation();
  const list = useMyReservations(when);
  const cancel = useCancelMyReservation();
  const [changingId, setChangingId] = useState<string>();
  const [changedId, setChangedId] = useState<string>();

  if (list.error) return <ErrorText>{errorMessage(list.error, t)}</ErrorText>;
  if (!list.reservations) return <p role="status">{t('reservations.loading')}</p>;

  return (
    <>
      <section aria-label={title} className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-eyebrow text-muted-foreground uppercase">{title}</h2>
        {list.reservations.length === 0 && (
          <p>{t(when === 'upcoming' ? 'reservations.emptyUpcoming' : 'reservations.emptyPast')}</p>
        )}
        {list.reservations.map((reservation) => (
          <ReservationCard
            key={reservation.id}
            reservation={reservation}
            onCancel={when === 'upcoming' ? cancel.cancel : undefined}
            onChange={
              when === 'upcoming'
                ? ({ id }) => {
                    setChangedId(undefined);
                    setChangingId(id);
                  }
                : undefined
            }
            changePanel={
              changingId === reservation.id ? (
                <ChangeReservationPanel
                  reservation={reservation}
                  onChanged={() => {
                    setChangingId(undefined);
                    setChangedId(reservation.id);
                  }}
                  onClose={() => {
                    setChangingId(undefined);
                  }}
                />
              ) : undefined
            }
            notice={changedId === reservation.id ? t('reservations.change.done') : undefined}
            isCancelling={cancel.pendingId === reservation.id}
            error={cancel.errorId === reservation.id && cancel.error ? errorMessage(cancel.error, t) : undefined}
          />
        ))}
        <p role="status" className="sr-only">
          {list.addedByLastPage > 0 ? t('reservations.loadedMore', { count: list.addedByLastPage }) : null}
        </p>
        {list.hasMore && (
          <LoadMore
            onLoadMore={list.loadMore}
            isLoading={list.isLoadingMore}
            error={list.loadMoreError ? t('reservations.loadError') : undefined}
            labels={{
              more: t('reservations.more'),
              loading: t('reservations.loadingMore'),
              retry: t('reservations.retry'),
            }}
          />
        )}
      </section>
      {!list.hasMore && children}
    </>
  );
}

/** The upcoming ones load as you scroll; the past ones only when asked, since most people never need them. */
export function MyReservations(): React.JSX.Element {
  const { t } = useTranslation();
  const [showPast, setShowPast] = useState(false);

  return (
    <>
      <ReservationList when="upcoming" title={t('reservations.upcoming')}>
        {showPast ? null : (
          <Button
            variant="outline"
            onClick={() => {
              setShowPast(true);
            }}
          >
            {t('reservations.showPast')}
          </Button>
        )}
      </ReservationList>
      {showPast && (
        <ReservationList when="past" title={t('reservations.past')}>
          <p className="text-center text-muted-foreground">{t('reservations.end')}</p>
        </ReservationList>
      )}
    </>
  );
}
