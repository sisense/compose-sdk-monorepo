import styled from '@emotion/styled';

import { SearchIcon } from '@/shared/icons/search-icon';

import { Input } from './input.js';
import type { Styleable } from './types.js';

type SearchInputProps = Styleable & {
  placeholder?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  value?: string;
  inputRef?: (input: HTMLInputElement) => void;
};

/* The icon is positioned against this box, so the box has to be a containing block. Its
   `position` is left to the caller: the search overlay in the searchable selects is a
   `styled(SearchInput)` that positions this box `absolute` over the trigger. */
const SearchInputRoot = styled.div`
  /* The input's own wrapper — the last child — fills the box. */
  & > :last-child {
    width: 100%;
    height: 100%;
  }
`;

const SearchIconContainer = styled.span`
  position: absolute;
  top: 50%;
  left: 6px;
  transform: translateY(-50%);
  z-index: 2;
  display: inline-flex;
`;

const SearchField = styled(Input)`
  padding-left: 28px;
  padding-right: 16px;
  width: 100%;
`;

/**
 * Text input with a leading search icon.
 *
 * @param props - Search input properties.
 * @returns Search input element.
 */
export const SearchInput = (props: SearchInputProps) => {
  const { placeholder, onChange, value, inputRef, className, ...restProps } = props;

  return (
    <SearchInputRoot className={className}>
      <SearchIconContainer>
        <SearchIcon aria-label="search-icon" color="#5B6372" opacity="40%" />
      </SearchIconContainer>
      <SearchField
        inputRef={inputRef}
        placeholder={placeholder}
        onChange={onChange}
        value={value}
        {...restProps}
      />
    </SearchInputRoot>
  );
};
