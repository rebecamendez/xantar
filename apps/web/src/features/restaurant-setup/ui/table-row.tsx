import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ApiError } from '@/shared/api/problem';
import { errorMessage } from '@/shared/i18n/error-message';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';

import type { RestaurantTable } from '../model/restaurant-setup';

interface Props {
  readonly table: RestaurantTable;
  readonly isRemoving: boolean;
  readonly removeError: ApiError | null;
  readonly onEdit: (table: RestaurantTable) => void;
  readonly onRemove: (table: RestaurantTable) => void;
}

export function TableRow({ table, isRemoving, removeError, onEdit, onRemove }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const { code, capacity } = table;

  return (
    <li className="flex flex-col gap-3 border-t-[1.5px] border-border py-2.5 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="w-18 font-display text-2xl italic">{code}</span>
        <span className="flex-1 text-muted-foreground">{t('reservations.partySize', { size: capacity })}</span>
        <span className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label={t('setup.table.editAria', { code })}
            onClick={() => {
              onEdit(table);
            }}
          >
            {t('setup.edit')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t('setup.table.removeAria', { code })}
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t('setup.remove')}
          </Button>
        </span>
      </div>
      {confirming && (
        <div
          role="group"
          aria-label={t('setup.table.confirmTitle', { code })}
          className="flex flex-col gap-3 rounded-control bg-muted p-4"
        >
          <p className="font-semibold">{t('setup.table.confirmTitle', { code })}</p>
          <p>{t('setup.table.confirmBody')}</p>
          {removeError && <ErrorText>{errorMessage(removeError, t)}</ErrorText>}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={isRemoving}
              onClick={() => {
                onRemove(table);
              }}
            >
              {t('setup.table.confirmYes')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t('setup.table.confirmNo')}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
