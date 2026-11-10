import { renderToStaticMarkup } from 'react-dom/server';

import { render as renderWithTestingLibrary, screen } from '@testing-library/react';
import Markdown from 'markdown-to-jsx';
import { describe, expect, it } from 'vitest';

import { NARRATIVE_MARKDOWN_OPTIONS } from './narrative-markdown.js';

const render = (text: string) =>
  renderToStaticMarkup(<Markdown options={NARRATIVE_MARKDOWN_OPTIONS}>{text}</Markdown>);

describe('NARRATIVE_MARKDOWN_OPTIONS', () => {
  it('renders emphasis', () => {
    expect(render('Revenue **rose 15%**, *slightly*.')).toBe(
      '<span>Revenue <strong>rose 15%</strong>, <em>slightly</em>.</span>',
    );
  });

  it('collapses strikethrough and inline code to their text', () => {
    expect(render('~~gone~~ and `code`')).toBe('<span>gone and code</span>');
  });

  it('renders a link as its label and an image as nothing', () => {
    expect(render('see [details](https://example.com) ![chart](https://example.com/c.png)')).toBe(
      '<span>see details</span>',
    );
  });

  it('renders a widget link as its bold span', () => {
    renderWithTestingLibrary(
      <Markdown options={NARRATIVE_MARKDOWN_OPTIONS}>
        {'Cost hit [**$5.9M**](widget:5f1a2b3c4d5e6f7a8b9c0d1e), then [**3%**](widget:0).'}
      </Markdown>,
    );

    expect(screen.getAllByRole('strong').map((node) => node.textContent)).toEqual(['$5.9M', '3%']);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText(/widget:/)).toBeNull();
  });

  it('keeps raw HTML and block syntax inert', () => {
    expect(render('<b>x</b> # not a heading')).toBe(
      '<span>&lt;b&gt;x&lt;/b&gt; # not a heading</span>',
    );
  });
});
