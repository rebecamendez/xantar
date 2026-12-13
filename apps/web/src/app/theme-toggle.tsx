import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/ui/atoms/button';

type Theme = 'light' | 'dark';

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function watchSystemTheme(onChange: () => void): () => void {
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/** Switches between light and dark for this visit, starting from the system's: a testing aid, not stored. */
export function ThemeToggle(): React.JSX.Element {
  const { t } = useTranslation();
  const system = useSyncExternalStore(watchSystemTheme, systemTheme);
  // Until the first click the button follows the system, so a change made while the page is open leaves it true.
  const [forcedTheme, setForcedTheme] = useState<Theme | null>(null);
  const theme: Theme = forcedTheme ?? system;
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        document.documentElement.dataset['theme'] = next;
        setForcedTheme(next);
      }}
    >
      {next === 'dark' ? t('theme.toDark') : t('theme.toLight')}
    </Button>
  );
}
