import { Description, Stories, Title } from '@storybook/addon-docs/blocks';

/** What a component's docs page shows: its description and every variant together, no generated table of Base UI props. */
export function ComponentDocsPage(): React.JSX.Element {
  return (
    <>
      <Title />
      <Description />
      <Stories />
    </>
  );
}
