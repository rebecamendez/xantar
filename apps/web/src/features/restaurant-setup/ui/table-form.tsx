import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { ApiError } from '@/shared/api/problem';
import { codeMessage, errorMessage } from '@/shared/i18n/error-message';
import { Button } from '@/shared/ui/atoms/button';
import { ErrorText } from '@/shared/ui/atoms/error-text';
import { Input } from '@/shared/ui/atoms/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/atoms/select';
import { Field } from '@/shared/ui/molecules/field';

import { type TableFormValues, tableSchema } from '../api/setup-schemas';
import { belongsTo, codeOf, TABLE_CAPACITY_CODES, TABLE_CODE_CODES } from '../model/problem-fields';
import { type RestaurantTable, ZONES } from '../model/restaurant-setup';

interface Props {
  /** The table being changed, or nothing for a new one. */
  readonly table?: RestaurantTable | undefined;
  readonly isPending: boolean;
  readonly error: ApiError | null;
  readonly onSave: (values: TableFormValues) => void;
  readonly onCancel: () => void;
}

export function TableForm({ table, isPending, error, onSave, onCancel }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const title = table ? t('setup.table.edit', { code: table.code }) : t('setup.table.new');
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<TableFormValues>({
    resolver: zodResolver(tableSchema),
    defaultValues: table
      ? { code: table.code, capacity: table.capacity, zone: table.zone }
      : { code: '', capacity: 2, zone: 'dining_room' },
  });
  const submit = handleSubmit(onSave);
  const zone = useWatch({ control, name: 'zone' });
  const fieldError = (codes: ReadonlySet<string>): string | undefined =>
    belongsTo(error, codes) ? codeMessage(codeOf(error) ?? '', t) : undefined;
  const generic = error && !belongsTo(error, TABLE_CODE_CODES) && !belongsTo(error, TABLE_CAPACITY_CODES);

  return (
    <form
      aria-label={title}
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4 rounded-control bg-muted p-5"
      noValidate
    >
      <p className="font-semibold">{title}</p>
      <div className="flex flex-wrap gap-4">
        <Field
          label={t('setup.table.code')}
          error={errors.code ? t('setup.invalid') : fieldError(TABLE_CODE_CODES)}
          className="flex-1"
        >
          <Input type="text" disabled={isPending} {...register('code')} />
        </Field>
        <Field
          label={t('setup.table.capacity')}
          error={errors.capacity ? t('setup.invalid') : fieldError(TABLE_CAPACITY_CODES)}
          className="flex-1"
        >
          <Input type="number" disabled={isPending} {...register('capacity', { valueAsNumber: true })} />
        </Field>
        <Field label={t('setup.table.zone')} className="flex-1">
          <Select
            items={ZONES.map((each) => ({ value: each, label: t(`reservations.zone.${each}`) }))}
            value={zone}
            disabled={isPending}
            onValueChange={(value) => {
              if (value) setValue('zone', value);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ZONES.map((each) => (
                <SelectItem key={each} value={each}>
                  {t(`reservations.zone.${each}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {generic && <ErrorText>{errorMessage(error, t)}</ErrorText>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={isPending}>
          {generic ? t('setup.retry') : t('setup.table.save')}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={onCancel}>
          {t('setup.cancel')}
        </Button>
        {isPending && (
          <p role="status" className="text-sm text-muted-foreground">
            {t('setup.saving')}
          </p>
        )}
      </div>
    </form>
  );
}
