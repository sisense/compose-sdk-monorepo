/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import { useRef, useState } from 'react';

import styled from '@emotion/styled';
import type { DataSource, Filter } from '@sisense/sdk-data';

import { FilterEditor } from '@/domains/filters/components/filter-editor-popover/filter-editor';

import { tokens as T } from '../tokens';
import { FormulaText } from './formula-text';
import { FilterIcon } from './icons';
import {
  StepActionButton,
  StepBackButton,
  StepBody,
  StepColumn,
  StepFooter,
  StepNote,
} from './step-styles';

/** Props of {@link FilterStep}. */
interface FilterStepProps {
  /** The token being filtered, as it reads in the formula. */
  name: string;
  /** The filter to start from: the token's current one, or an empty members filter. */
  filter: Filter;
  /** Data source the filter's members are fetched from. */
  dataSource?: DataSource;
  /** Called with the edited filter when Apply is pressed. */
  onApply: (filter: Filter) => void;
  /** Called on Back, or Escape inside the step. */
  onBack: () => void;
}

/**
 * A token's filter as a step in the editor's own frame: CSDK's full filter editor — members,
 * conditions, ranking, ranges, dates — with Back and Apply, in place of a 700px popover pinned to
 * the chip. The editor's title bar shows the path; this fills the body and the footer.
 *
 * @param props - The token, its filter, the data source and the step's handlers.
 * @returns The filter editor and its footer, for the editor's body.
 */
export function FilterStep(props: FilterStepProps) {
  const { name, filter, dataSource, onApply, onBack } = props;
  const [edited, setEdited] = useState<Filter | null>(filter);
  const stepRef = useRef<HTMLDivElement | null>(null);
  const source = filter.attribute.dataSource?.title;

  return (
    <>
      <StepBody
        ref={stepRef}
        onKeyDown={(event) => {
          // Only from inside the step: Escape in a member list or menu closes that, not the step.
          if (event.key === 'Escape' && stepRef.current?.contains(event.target as Node)) {
            // Handled: the dialog must not take the same press as a second step back.
            event.preventDefault();
            onBack();
          }
        }}
      >
        <FilterColumn>
          <Context>
            {source && (
              <Source>
                {source} · {name}
              </Source>
            )}
            <div>
              Filters only what <FormulaText text={`[${name}]`} /> reads in this formula; the rest
              of the formula is not filtered.
            </div>
          </Context>
          <FilterEditor filter={filter} onChange={setEdited} defaultDataSource={dataSource} />
        </FilterColumn>
      </StepBody>
      <StepFooter>
        <StepNote>
          <FilterIcon size={14} color={T.textSecondary} />
          Applies to this token only
        </StepNote>
        <StepBackButton type="button" onClick={onBack}>
          Back
        </StepBackButton>
        <StepActionButton
          type="button"
          disabled={!edited}
          onClick={() => edited && onApply(edited)}
        >
          Apply
        </StepActionButton>
      </StepFooter>
    </>
  );
}

/** The filter editor needs more room than a form. */
const FilterColumn = styled(StepColumn)`
  max-width: 700px;
`;
const Context = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-family: ${T.fontDisplay};
  font-size: 12.5px;
  line-height: 20px;
  color: ${T.textPrimary};
`;
const Source = styled.div`
  font-size: 12px;
  color: ${T.textSecondary};
`;
