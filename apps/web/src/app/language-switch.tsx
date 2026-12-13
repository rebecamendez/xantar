import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/ui/atoms/button';

const LANGUAGES = ['es', 'en'] as const;

/** Spanish and English, for this visit: the page starts in the browser's language. */
export function LanguageSwitch(): React.JSX.Element {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('language.label')} className="flex">
      {LANGUAGES.map((code) => (
        <Button
          key={code}
          variant="ghost"
          size="sm"
          className="px-3"
          aria-pressed={i18n.resolvedLanguage === code}
          lang={code}
          onClick={() => {
            void i18n.changeLanguage(code);
          }}
        >
          {t(`language.${code}.short`)}
        </Button>
      ))}
    </div>
  );
}
