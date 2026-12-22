import type { ReactNode } from 'react';

import styled from '@emotion/styled';

import { Radio } from '@/shared/components/radio';

type ChildrenFn = (select: () => void) => ReactNode;

type SelectableSectionProps = {
  selected: boolean;
  onSelect: (selected: boolean) => void;
  children: ReactNode | ChildrenFn;
  disabled?: boolean;
};

const Section = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 24px;
`;

/**
 * Filter editor section that can be selected to become the active one.
 *
 * @param props - Whether the section is selected or disabled, `onSelect`, called by its radio
 *   button, and the children: a node, or a function that gets a callback selecting the section.
 *   Any other prop is passed to the section container.
 * @returns The section, with its radio button before the children.
 */
export const SelectableSection = (props: SelectableSectionProps) => {
  const { selected, children, onSelect, disabled, ...rest } = props;
  const select = () => {
    onSelect(true);
  };

  return (
    <Section {...rest}>
      <Radio
        disabled={disabled}
        checked={selected}
        onChange={onSelect}
        aria-label={'Select button'}
      />
      <>{typeof children === 'function' ? children(select) : children}</>
    </Section>
  );
};
