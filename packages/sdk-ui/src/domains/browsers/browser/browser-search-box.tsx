import { type RefObject, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { CloseSmallGlyph, SearchGlyph } from './browser-icons';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';

type BrowserSearchBoxProps = {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly theme: ResolvedBrowserTheme;
  /** Ref to the input, so the browser can move focus to the search. */
  readonly inputRef: RefObject<HTMLInputElement | null>;
};

/**
 * The browser's search field, as the design draws a search box: a 28px field in the theme's field
 * line, the search glyph in front, and a clear button once there is text. Escape clears it too.
 *
 * @param props - The search text, its change handler, the browser theme and a ref to the input.
 * @returns The search field.
 */
export const BrowserSearchBox = (props: BrowserSearchBoxProps) => {
  const { value, onChange, theme, inputRef } = props;
  const { t } = useTranslation();

  const clear = useCallback(() => {
    onChange('');
    inputRef.current?.focus();
  }, [onChange, inputRef]);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    [onChange],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape' && value) {
        event.preventDefault();
        event.stopPropagation();
        clear();
      }
    },
    [clear, value],
  );

  return (
    <SearchWrap>
      <FieldBox tokens={theme}>
        <Glyph color={theme.secondaryTextColor}>
          <SearchGlyph />
        </Glyph>
        <SearchInput
          ref={inputRef}
          type="search"
          placeholder={t('browser.searchPlaceholder')}
          aria-label={t('browser.searchAriaLabel')}
          value={value}
          tokens={theme}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />
        {value && (
          <ClearButton
            type="button"
            aria-label={t('browser.clearSearch')}
            hoverColor={theme.hoverSurfaceColor}
            // Keep the caret in the field: clearing does not end the search.
            onMouseDown={preventDefault}
            onClick={clear}
          >
            <CloseSmallGlyph />
          </ClearButton>
        )}
      </FieldBox>
    </SearchWrap>
  );
};

const preventDefault = (event: React.MouseEvent) => event.preventDefault();

type Themed = { tokens: ResolvedBrowserTheme };

/**
 * @param props - The styled props, with the browser theme.
 * @returns The field's line, drawn inside the box so it takes no room, as the design draws it.
 */
const fieldStroke = (props: Themed) => `inset 0 0 0 1px ${props.tokens.fieldBorderColor}`;

/**
 * @param props - The styled props, with the browser theme.
 * @returns The design's focus ring: the field's line, a 1px gap in the page colour, then 2px of
 * the brand colour.
 */
export const focusRing = (props: Themed) =>
  `${fieldStroke(props)}, 0 0 0 1px ${props.tokens.backgroundColor}, 0 0 0 3px ${
    props.tokens.brandColor
  }`;

// 220px where there is room, giving way down to 140px before the toolbar wraps.
const SearchWrap = styled.div`
  display: inline-flex;
  flex: 1 1 140px;
  min-width: 140px;
  max-width: 220px;
`;

const FieldBox = styled.div<Themed>`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-width: 0;
  height: 28px;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: ${({ tokens }) => tokens.backgroundColor};
  color: ${({ tokens }) => tokens.primaryTextColor};
  font-family: ${({ tokens }) => tokens.fontFamily};
  box-shadow: ${fieldStroke};
  transition: box-shadow 0.12s ease;

  &:focus-within {
    box-shadow: ${focusRing};
  }
`;

const Glyph = styled.span<{ color: string }>`
  display: inline-flex;
  flex: 0 0 auto;
  color: ${({ color }) => color};
`;

const SearchInput = styled.input<Themed>`
  flex: 1 1 0;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 16px;
  color: inherit;
  text-overflow: ellipsis;

  &::placeholder {
    color: ${({ tokens }) => tokens.secondaryTextColor};
    opacity: 1;
  }

  /* The field draws its own clear button. */
  &::-webkit-search-cancel-button,
  &::-webkit-search-decoration {
    appearance: none;
  }
`;

// A 24px round hit target around a 16px glyph, as the design's icon buttons in a field.
export const ClearButton = styled.button<{ hoverColor: string }>`
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  min-height: 24px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: none;
  color: inherit;
  cursor: pointer;

  &:hover {
    background: ${({ hoverColor }) => hoverColor};
  }
`;
