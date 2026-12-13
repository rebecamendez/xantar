import { useTranslation } from 'react-i18next';

import { REPOSITORY_URL } from './site-links';

export function SiteFooter(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <footer className="mt-16 overflow-hidden bg-primary-strong px-6 pt-12 text-sm text-primary-foreground">
      <p>
        {t('footer.note')}{' '}
        <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className="font-semibold underline">
          {t('notice.code')}
        </a>
      </p>
      {/* The name, large and cropped at the edge: decoration, so it is hidden from screen readers. */}
      <p
        aria-hidden="true"
        className="-mb-4 mt-4 font-display text-8xl leading-none font-semibold whitespace-nowrap text-primary-foreground/60 italic md:text-9xl"
      >
        {t('app.title')}
      </p>
    </footer>
  );
}
