import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { NarrativeRequest } from '@/infra/api/narrative/narrative-api-types.js';

import { WidgetNarrativeInteractive } from './widget-narrative-interactive.js';

vi.mock('@/infra/contexts/sisense-context/sisense-context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/infra/contexts/sisense-context/sisense-context')>()),
  useSisenseContext: () => ({ app: undefined }),
}));

const narrativeRequest: NarrativeRequest = {
  jaql: { datasource: { title: 'Sample ECommerce' }, metadata: [] },
};

// A rated button draws its glyph with a stroke, which makes it bold
const isRated = (label: 'thumbs-up' | 'thumbs-down') =>
  screen.getByLabelText(label).querySelector('path')?.hasAttribute('stroke') ?? false;

describe('WidgetNarrativeInteractive', () => {
  it('marks the rating the user gave', async () => {
    const user = userEvent.setup();
    render(<WidgetNarrativeInteractive text="first" narrativeRequest={narrativeRequest} />);

    expect(isRated('thumbs-up')).toBe(false);

    await user.click(screen.getByLabelText('thumbs-up'));

    expect(isRated('thumbs-up')).toBe(true);
    expect(isRated('thumbs-down')).toBe(false);
  });

  it('clears the rating when the narrative text changes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <WidgetNarrativeInteractive text="first" narrativeRequest={narrativeRequest} />,
    );
    await user.click(screen.getByLabelText('thumbs-down'));

    rerender(<WidgetNarrativeInteractive text="second" narrativeRequest={narrativeRequest} />);

    expect(isRated('thumbs-down')).toBe(false);
    expect(isRated('thumbs-up')).toBe(false);
  });

  it('keeps the rating while the narrative text stays the same', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <WidgetNarrativeInteractive text="first" narrativeRequest={narrativeRequest} />,
    );
    await user.click(screen.getByLabelText('thumbs-up'));

    rerender(
      <WidgetNarrativeInteractive text="first" narrativeRequest={{ ...narrativeRequest }} />,
    );

    expect(isRated('thumbs-up')).toBe(true);
  });

  it('lets the user rate the new narrative after a change', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <WidgetNarrativeInteractive text="first" narrativeRequest={narrativeRequest} />,
    );
    await user.click(screen.getByLabelText('thumbs-up'));
    rerender(<WidgetNarrativeInteractive text="second" narrativeRequest={narrativeRequest} />);

    await user.click(screen.getByLabelText('thumbs-up'));

    expect(isRated('thumbs-up')).toBe(true);
  });
});
