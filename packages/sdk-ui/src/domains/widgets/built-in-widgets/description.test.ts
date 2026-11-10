import type { BuiltInWidgetKey } from '../widget-identity/types';
import { BUILT_IN_WIDGETS } from './index';

const MAX_DESCRIPTION_LENGTH = 160;

describe('built-in widget descriptions', () => {
  it.each(Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[])(
    'describes %s in one or two plain sentences',
    (key) => {
      const { description } = BUILT_IN_WIDGETS[key];
      expect(description.trim()).toBe(description);
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
      expect(description).toMatch(/^[A-Z]/);
      expect(description.endsWith('.')).toBe(true);
      // Plain text: no line breaks, Markdown or HTML.
      expect(description).not.toMatch(/[\n\r`*_<>#[\]]/);
      expect(description.split(/\.\s+/).length).toBeLessThanOrEqual(2);
    },
  );

  it('gives every type its own description', () => {
    const descriptions = Object.values(BUILT_IN_WIDGETS).map(({ description }) => description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
});
