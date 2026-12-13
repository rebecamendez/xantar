import { useTranslation } from 'react-i18next';

import { REPOSITORY_URL } from './site-links';

/** Says first of all that Xantar is a learning project, so nobody takes its restaurants for real ones. */
export function SiteNotice(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <aside
      aria-label={t('notice.label')}
      className="flex flex-wrap justify-center gap-x-3 gap-y-1 bg-primary-strong px-6 py-2.5 text-center text-sm text-primary-foreground"
    >
      <strong>{t('notice.title')}</strong>
      <span>{t('notice.text')}</span>
      <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className="font-semibold underline">
        {t('notice.code')}
      </a>
    </aside>
  );
}
