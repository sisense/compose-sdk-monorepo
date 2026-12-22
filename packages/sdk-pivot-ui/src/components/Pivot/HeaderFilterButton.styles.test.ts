import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// jsdom computes neither `:focus-visible` nor hover, so these tests read the stylesheet.
const stylesheet = readFileSync(
  resolve(__dirname, '../../fusion-client-assets/styles/main.scss'),
  'utf8',
);

/** The rules of the header filter section of the stylesheet, without its comments. */
const headerFilterStyles = stylesheet
  .slice(stylesheet.indexOf('// Header filter:'))
  .replace(/\/\/.*$/gm, '');

describe('header filter button styles', () => {
  it('hides every button, on a Rows title as on a Columns member, until it is revealed', () => {
    expect(headerFilterStyles).toMatch(
      /\.table-grid__header-filter-icon \{\s*opacity: 0;\s*&:focus-visible \{\s*opacity: 1;/,
    );
    // no rule of a member alone: the Rows title's button behaves the same
    expect(headerFilterStyles).not.toMatch(/icon--member[^{]*\{[^}]*opacity/);
  });

  it('reveals the buttons on keyboard focus only, not on any focus', () => {
    // the editor gives the focus back to the button on close, also after a close by mouse
    expect(headerFilterStyles).not.toMatch(/:focus-within/);
    expect(headerFilterStyles).not.toMatch(/:focus\b(?!-)/);
    expect(headerFilterStyles).toContain(
      '.table-grid__row:has(.table-grid__header-filter-icon:focus-visible)',
    );
  });

  it('keeps the buttons of a filtered field and of a hovered row shown', () => {
    expect(headerFilterStyles).toMatch(
      /\.table-grid__row:hover,\s*\.table-grid__cell--header-filter-shown \{\s*\.table-grid__header-filter-icon \{\s*opacity: 1;/,
    );
  });
});
