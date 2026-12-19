import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/ui/atoms/button';

import { useTableActions } from '../api/use-table-actions';
import { largestTable, type RestaurantTable, tablesOf, ZONES } from '../model/restaurant-setup';
import { TableForm } from './table-form';
import { TableRow } from './table-row';

interface Props {
  readonly restaurantId: string;
  readonly tables: readonly RestaurantTable[];
}

type Editing = { readonly table: RestaurantTable | undefined } | null;

export function ZoneTables({ restaurantId, tables }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<Editing>(null);
  const actions = useTableActions(restaurantId);
  const close = (): void => {
    actions.resetSave();
    setEditing(null);
  };
  const open = (next: NonNullable<Editing>): void => {
    actions.resetSave();
    setEditing(next);
  };

  return (
    <article className="flex flex-col gap-4 rounded-control bg-card p-6 shadow-raised">
      <h3 className="font-display text-2xl italic">{t('setup.table.allTitle')}</h3>
      {ZONES.map((zone) => {
        const ofZone = tablesOf(tables, zone);
        if (ofZone.length === 0) return null;
        return (
          <section key={zone} aria-label={t(`reservations.zone.${zone}`)}>
            <h4 className="mb-1 text-sm font-semibold tracking-widest text-muted-foreground uppercase">
              {t(`reservations.zone.${zone}`)}
            </h4>
            <ul>
              {ofZone.map((table) =>
                editing?.table?.id === table.id ? (
                  <li key={table.id} className="py-2.5">
                    <TableForm
                      table={table}
                      isPending={actions.isSaving}
                      error={actions.saveError}
                      onCancel={close}
                      onSave={(values) => {
                        actions.save(values, table.id, close);
                      }}
                    />
                  </li>
                ) : (
                  <TableRow
                    key={table.id}
                    table={table}
                    isRemoving={actions.removingId === table.id}
                    removeError={actions.removeError?.tableId === table.id ? actions.removeError.error : null}
                    onEdit={(each) => {
                      open({ table: each });
                    }}
                    onRemove={(each) => {
                      actions.remove(each.id, close);
                    }}
                  />
                ),
              )}
            </ul>
          </section>
        );
      })}
      {editing && editing.table === undefined && (
        <TableForm
          isPending={actions.isSaving}
          error={actions.saveError}
          onCancel={close}
          onSave={(values) => {
            actions.save(values, undefined, close);
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          size="sm"
          onClick={() => {
            open({ table: undefined });
          }}
        >
          {t('setup.table.add')}
        </Button>
        <span className="text-sm text-muted-foreground">
          {t('setup.table.summary', { count: tables.length, largest: largestTable(tables) })}
        </span>
      </div>
    </article>
  );
}
