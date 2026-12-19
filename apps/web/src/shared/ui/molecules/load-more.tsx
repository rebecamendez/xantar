import { useEffect, useRef } from 'react';

import { Button } from '../atoms/button';
import { ErrorText } from '../atoms/error-text';

interface LoadMoreProps {
  readonly onLoadMore: () => void;
  readonly isLoading: boolean;
  /** Already in words: it shows with the retry button, and the list above stays as it is. */
  readonly error?: string | undefined;
  readonly labels: {
    readonly more: string;
    readonly loading: string;
    readonly retry: string;
  };
}

/** The end of a paginated list: it asks for the next page when it comes into view, and always has a button for it. */
export function LoadMore({ onLoadMore, isLoading, error, labels }: LoadMoreProps): React.JSX.Element {
  const end = useRef<HTMLDivElement>(null);
  const failed = error !== undefined;

  useEffect(() => {
    const element = end.current;
    if (!element || isLoading || failed) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [isLoading, failed, onLoadMore]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={end} aria-hidden="true" />
      {isLoading && (
        <div aria-hidden="true" className="h-24 w-full rounded-control bg-muted motion-safe:animate-pulse" />
      )}
      {isLoading && (
        <p role="status" className="text-sm text-muted-foreground">
          {labels.loading}
        </p>
      )}
      {failed && <ErrorText>{error}</ErrorText>}
      <Button variant="outline" size="sm" disabled={isLoading} aria-busy={isLoading} onClick={onLoadMore}>
        {isLoading ? labels.loading : failed ? labels.retry : labels.more}
      </Button>
    </div>
  );
}
