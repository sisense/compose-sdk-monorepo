import { useState } from 'react';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import type { Themable } from '@/infra/contexts/theme-provider/types';

const Section = styled.div`
  display: flex;
  flex-direction: column;
  row-gap: 4px;
`;

const SectionHeader = styled.div<Themable>`
  font-size: 11px;
  line-height: 18px;
  font-weight: 300;
  color: ${({ theme }) => theme.aiChat.dropup.headers.textColor};
  cursor: pointer;
  padding: 4px 12px;
  &:hover {
    background-color: ${({ theme }) => theme.aiChat.dropup.headers.hover.backgroundColor};
  }
`;

const DropupItem = styled.div<Themable>`
  font-size: ${({ theme }) => theme.aiChat.primaryFontSize[0]};
  line-height: ${({ theme }) => theme.aiChat.primaryFontSize[1]};
  color: ${({ theme }) => theme.aiChat.dropup.items.textColor};
  cursor: pointer;
  padding: 4px 12px;
  &:hover {
    background-color: ${({ theme }) => theme.aiChat.dropup.items.hover.backgroundColor};
  }
`;

/** Props for {@link DropupSection}. */
export interface DropupSectionProps {
  /** Section header text, shown in upper case. */
  title: string;
  /** Items listed in the section. */
  items: string[];
  /** Called with the clicked item. */
  onSelect: (selection: string) => void;
  /** Keeps the items shown regardless of the header toggle. Defaults to `false`. */
  alwaysExpanded?: boolean;
}

/**
 * Dropup menu section: a header that toggles a list of selectable items.
 *
 * @param props - The header text, the items, the selection handler and whether the section stays
 *   expanded.
 * @returns The dropup section element.
 */
export default function DropupSection(props: DropupSectionProps) {
  const { title, items, onSelect, alwaysExpanded = false } = props;
  const [showItems, setShowItems] = useState(false);

  const { themeSettings } = useThemeContext();

  return (
    <Section>
      <SectionHeader onClick={() => setShowItems((v) => !v)} theme={themeSettings}>
        {title.toUpperCase()}
      </SectionHeader>
      {(showItems || alwaysExpanded) &&
        items.map((item, index) => (
          <DropupItem key={index} onClick={() => onSelect(item)} theme={themeSettings}>
            {item}
          </DropupItem>
        ))}
    </Section>
  );
}
