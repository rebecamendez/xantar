import { cn } from '../cn';

interface TypedTitleProps {
  /** One text per line. The last word is the accent: italic, in the main color. */
  readonly lines: readonly string[];
  readonly className?: string;
}

const SECONDS_PER_LETTER = 0.075;
const SECONDS_BETWEEN_LINES = 0.3;
const SECONDS_BEFORE_START = 0.25;
const NO_BREAK_SPACE = ' ';

/** Letters as a reader sees them, so an accent or a ligature is never split. */
const letters = (line: string): string[] => Array.from(new Intl.Segmenter().segment(line), ({ segment }) => segment);

const secondsToType = (line: string): number => letters(line).length * SECONDS_PER_LETTER;
const seconds = (value: number): string => `${value.toFixed(3)}s`;

/** The page's title, typed once on arrival, letter by letter, with the cursor on the line being typed. Still if the system asks for less motion. */
export function TypedTitle({ lines, className }: TypedTitleProps): React.JSX.Element {
  const lastLine = lines.length - 1;
  return (
    <h1 className={cn('font-display font-normal tracking-tight', className)}>
      {/* Screen readers get the sentence; the letters, each in its own box, would be read one by one. */}
      <span className="sr-only">{lines.join(' ')}</span>
      <span aria-hidden="true">
        {lines.map((line, index) => {
          const start = lines
            .slice(0, index)
            .reduce((total, before) => total + secondsToType(before) + SECONDS_BETWEEN_LINES, SECONDS_BEFORE_START);
          const typing = `caret-while-typing ${seconds(secondsToType(line))} linear ${seconds(start)}`;
          const accentFrom = index === lastLine ? letters(line).lastIndexOf(' ') + 1 : Infinity;
          return (
            // The lines never move, so their place is their key, and two equal lines still differ.
            <span key={index} className="block w-fit">
              {letters(line).map((letter, at) => (
                <span
                  key={`${String(at)}-${letter}`}
                  className={cn('typed-letter', at >= accentFrom && 'text-primary italic')}
                  style={{ animationDelay: seconds(start + at * SECONDS_PER_LETTER) }}
                >
                  {letter === ' ' ? NO_BREAK_SPACE : letter}
                </span>
              ))}
              <span
                className="typed-caret"
                style={{
                  animation:
                    index === lastLine
                      ? `${typing}, caret-blink 0.9s step-end ${seconds(start + secondsToType(line))} infinite`
                      : typing,
                }}
              />
            </span>
          );
        })}
      </span>
    </h1>
  );
}
