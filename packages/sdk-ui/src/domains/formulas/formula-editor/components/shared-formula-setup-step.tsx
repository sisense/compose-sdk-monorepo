import { type ComponentType, useEffect, useMemo, useRef } from 'react';

import styled from '@emotion/styled';
import type { DataSourceInfo } from '@sisense/sdk-data';

import { CubeIcon } from '@/domains/filters/components/icons/cube-icon';
import { useFieldId } from '@/domains/widgets/components/filter-widget/components/use-field-id';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import { scrollArea } from './common-styles';
import { FormulaText } from './formula-text';
import { CalculatedDimensionIcon, CheckIcon, LiveIcon, MeasureIcon, SearchIcon } from './icons';
import {
  StepActionButton,
  StepBackButton,
  StepBody,
  StepColumn,
  StepFooter,
  StepLabel,
  ViewRoot,
} from './step-styles';

/** What a new formula is: the editor's `outputType`. */
export type CreateOutputType = 'measure' | 'calculatedDimension';

/** The two types, as their cards say them: a title and a line (translation keys), and an example. */
const TYPES: {
  value: CreateOutputType;
  titleKey: string;
  lineKey: string;
  example: string;
  Icon: ComponentType<{ size?: number; color?: string }>;
}[] = [
  {
    value: 'measure',
    titleKey: 'formulaEditor.sharedFormulas.setup.measure',
    lineKey: 'formulaEditor.sharedFormulas.setup.measureLine',
    example: 'SUM([Revenue]) - SUM([Cost])',
    Icon: MeasureIcon,
  },
  {
    value: 'calculatedDimension',
    titleKey: 'formulaEditor.sharedFormulas.setup.calculatedDimension',
    lineKey: 'formulaEditor.sharedFormulas.setup.calculatedDimensionLine',
    example: "Concat([Brand], ' · ', [Category])",
    Icon: CalculatedDimensionIcon,
  },
];

/** The data source list, as far as it has come. */
export type DataSourceListState =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void }
  | { status: 'ready'; dataSources: DataSourceInfo[] };

/** Props of {@link SharedFormulaSetupStep}. */
export interface SharedFormulaSetupStepProps {
  outputType: CreateOutputType;
  onOutputTypeChange: (outputType: CreateOutputType) => void;
  list: DataSourceListState;
  /** The search over the list. */
  query: string;
  onQueryChange: (query: string) => void;
  /** The data source picked, if any. */
  dataSource: DataSourceInfo | null;
  onPick: (dataSource: DataSourceInfo) => void;
  /** Next, once a data source is picked. */
  onNext: () => void;
  onCancel: () => void;
}

/**
 * Whether two data sources are the same: the list has one per title.
 *
 * @param a - The data source picked, if any.
 * @param b - A data source of the list.
 * @returns True when they have the same title.
 */
export const sameSource = (a: DataSourceInfo | null, b: DataSourceInfo) => a?.title === b.title;

/**
 * Whether the search shows a data source in the list: its title holds the search, any case.
 *
 * @param source - A data source of the list.
 * @param query - The search as typed; empty shows every source.
 * @returns True when the list shows it.
 */
export const matchesSearch = (source: DataSourceInfo, query: string) =>
  source.title.toLowerCase().includes(query.trim().toLowerCase());

/** Props of {@link Highlighted}. */
interface HighlightedProps {
  title: string;
  query: string;
}

/**
 * A data source's title, the part the search matched in bold.
 *
 * @param props - The title and the search.
 * @returns The title.
 */
function Highlighted(props: HighlightedProps) {
  const { title, query } = props;
  const at = query ? title.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, at)}
      <Match>{title.slice(at, at + query.length)}</Match>
      {title.slice(at + query.length)}
    </>
  );
}

/**
 * Create formula — the first level of a shared formula being created: the type and the data source
 * to build it on; the name comes at Save, with the description. The type is two cards, a line and an
 * example each; the data source a search over the list, ElastiCubes and Live models alike. Next
 * waits for a data source.
 *
 * @param props - The values, the list and the handlers.
 * @returns The step's body and footer, for the dialog's frame.
 */
export function SharedFormulaSetupStep(props: SharedFormulaSetupStepProps) {
  const {
    outputType,
    onOutputTypeChange,
    list,
    query,
    onQueryChange,
    dataSource,
    onPick,
    onNext,
    onCancel,
  } = props;
  const { t } = useEditorTranslation();
  const columnRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  // Unique per mount: two steps on a page keep their own labels and radio groups.
  const typeId = useFieldId();
  const searchId = useFieldId();

  // The type has a default, the data source none: the search takes the focus once there is a list
  // to search, unless the user has gone to the type meanwhile.
  const listReady = list.status === 'ready';
  useEffect(() => {
    if (listReady && !columnRef.current?.contains(document.activeElement)) {
      searchRef.current?.focus();
    }
  }, [listReady]);

  const shown = useMemo(
    () =>
      list.status === 'ready'
        ? list.dataSources.filter((source) => matchesSearch(source, query))
        : [],
    [list, query],
  );

  const ready = Boolean(dataSource);

  // The list keeps one row in the Tab order: the one picked, else the first.
  const tabRow = Math.max(
    0,
    shown.findIndex((source) => sameSource(dataSource, source)),
  );
  const focusRow = (index: number) => {
    const rows = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]');
    rows?.[Math.max(0, Math.min(index, rows.length - 1))]?.focus();
  };

  let listContent;
  if (list.status === 'loading') {
    listContent = (
      <ListMessage role="status" aria-label={t('formulaEditor.sharedFormulas.setup.loading')}>
        {[46, 62, 38, 54].map((width) => (
          <SkeletonRow key={width}>
            <SkeletonIcon />
            <SkeletonText style={{ width: `${width}%` }} />
          </SkeletonRow>
        ))}
      </ListMessage>
    );
  } else if (list.status === 'failed') {
    listContent = (
      <ListMessage>
        <MessageText>{t('formulaEditor.sharedFormulas.setup.loadFailed')}</MessageText>
        <RetryButton type="button" onClick={list.retry}>
          {t('formulaEditor.common.tryAgain')}
        </RetryButton>
      </ListMessage>
    );
  } else if (list.dataSources.length === 0) {
    listContent = (
      <ListMessage>
        <MessageText>{t('formulaEditor.sharedFormulas.setup.noDataSources')}</MessageText>
      </ListMessage>
    );
  } else if (shown.length === 0) {
    listContent = (
      <ListMessage>
        <MessageText>
          {t('formulaEditor.sharedFormulas.setup.noMatch', {
            query: query.trim(),
            interpolation: { escapeValue: false },
          })}
        </MessageText>
      </ListMessage>
    );
  } else {
    listContent = shown.map((source, index) => {
      const picked = sameSource(dataSource, source);
      const live = source.type === 'live';
      return (
        <SourceRow
          key={source.title}
          role="option"
          aria-selected={picked}
          tabIndex={index === tabRow ? 0 : -1}
          $picked={picked}
          onClick={() => onPick(source)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              focusRow(index + (event.key === 'ArrowDown' ? 1 : -1));
            } else if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              focusRow(event.key === 'Home' ? 0 : shown.length - 1);
            } else if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault();
              onPick(source);
            }
          }}
        >
          {live ? (
            <LiveIcon size={24} color={T.textPrimary} />
          ) : (
            <CubeIcon width={24} height={24} color={T.textPrimary} />
          )}
          <SourceTitle title={source.title}>
            <Highlighted title={source.title} query={query.trim()} />
          </SourceTitle>
          {live && <LiveMark>{t('formulaEditor.sharedFormulas.setup.live')}</LiveMark>}
          {picked && <CheckIcon size={16} color={T.textPrimary} />}
        </SourceRow>
      );
    });
  }

  return (
    <ViewRoot data-testid="csdk-formula-editor-setup-view">
      <StepBody>
        <CenteredColumn ref={columnRef}>
          <div>
            <StepLabel as="div" id={typeId}>
              {t('formulaEditor.sharedFormulas.setup.type')}
            </StepLabel>
            <TypeCards role="radiogroup" aria-labelledby={typeId}>
              {TYPES.map(({ value, titleKey, lineKey, example, Icon }) => {
                const picked = outputType === value;
                return (
                  <TypeCard key={value} $picked={picked}>
                    <HiddenRadio
                      type="radio"
                      name={typeId}
                      value={value}
                      checked={picked}
                      onChange={() => onOutputTypeChange(value)}
                    />
                    <TypeHead>
                      <RadioBox data-radio-box>
                        <RadioMark checked={picked} />
                      </RadioBox>
                      {t(titleKey)}
                      <TypeIcon>
                        <Icon size={16} color={T.textPrimary} />
                      </TypeIcon>
                    </TypeHead>
                    <TypeLine>{t(lineKey)}</TypeLine>
                    <TypeExample>
                      <ExampleLabel>{t('formulaEditor.sharedFormulas.setup.example')}</ExampleLabel>
                      <FormulaText text={example} />
                    </TypeExample>
                  </TypeCard>
                );
              })}
            </TypeCards>
          </div>

          <SourceSection>
            <StepLabel htmlFor={searchId}>
              {t('formulaEditor.sharedFormulas.setup.dataSource')}
            </StepLabel>
            <SearchField>
              <SearchIcon size={16} color={T.textSecondary} />
              <SearchInput
                id={searchId}
                ref={searchRef}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    focusRow(tabRow);
                  }
                }}
                placeholder={t('formulaEditor.sharedFormulas.setup.searchPlaceholder')}
                disabled={list.status !== 'ready'}
              />
            </SearchField>
            {/* A listbox holds options only: a message and its Try again sit in a plain group. */}
            <SourceList
              ref={listRef}
              role={shown.length > 0 ? 'listbox' : 'group'}
              aria-label={t('formulaEditor.sharedFormulas.setup.dataSources')}
            >
              {listContent}
            </SourceList>
          </SourceSection>
        </CenteredColumn>
      </StepBody>

      <StepFooter>
        <CancelButton
          type="button"
          onClick={onCancel}
          data-testid="csdk-formula-editor-cancel-button"
        >
          {t('formulaEditor.common.cancel')}
        </CancelButton>
        <StepActionButton
          type="button"
          disabled={!ready}
          onClick={onNext}
          data-testid="csdk-formula-editor-next-button"
        >
          {t('formulaEditor.common.next')}
        </StepActionButton>
      </StepFooter>
    </ViewRoot>
  );
}

SharedFormulaSetupStep.displayName = 'SharedFormulaSetupStep';

// No note at the footer's start, as other steps have: Cancel and Next keep to its end.
const CancelButton = styled(StepBackButton)`
  margin-left: auto;
`;

// The radio's ring and its filled centre, as the component library draws them (13.2px), in the text
// colour.
function RadioMark(props: { checked: boolean }) {
  const { checked } = props;
  return (
    <svg
      width="13.199"
      height="13.199"
      viewBox="0 0 13.199 13.199"
      aria-hidden="true"
      focusable="false"
    >
      {checked ? (
        <>
          <path
            d="M 12 6.6 C 12 3.617 9.582 1.199 6.6 1.199 C 3.617 1.199 1.199 3.617 1.199 6.6 C 1.199 9.582 3.617 12 6.6 12 C 9.582 12 12 9.582 12 6.6 Z M 13.199 6.6 C 13.199 10.245 10.245 13.199 6.6 13.199 C 2.954 13.199 0 10.245 0 6.6 C 0 2.954 2.954 0 6.6 0 C 10.245 0 13.199 2.954 13.199 6.6 Z"
            fill="currentColor"
          />
          <path
            d="M 6.6 10.418 C 8.708 10.418 10.418 8.708 10.418 6.6 C 10.418 4.491 8.708 2.781 6.6 2.781 C 4.491 2.781 2.781 4.491 2.781 6.6 C 2.781 8.708 4.491 10.418 6.6 10.418 Z"
            fill="currentColor"
            fillRule="evenodd"
          />
        </>
      ) : (
        <path
          d="M 6.6 0 C 10.245 0 13.199 2.954 13.199 6.6 C 13.199 10.245 10.245 13.199 6.6 13.199 C 2.954 13.199 0 10.245 0 6.6 C 0 2.954 2.954 0 6.6 0 Z M 6.6 1.199 C 3.617 1.199 1.199 3.617 1.199 6.6 C 1.199 9.582 3.617 12 6.6 12 C 9.582 12 12 9.582 12 6.6 C 12 3.617 9.582 1.199 6.6 1.199 Z"
          fill="currentColor"
          fillRule="evenodd"
        />
      )}
    </svg>
  );
}
// The radio's 24px box, with the library's hover pill behind the glyph while the card is hovered.
// The type's icon, at the head's end, apart from the title.
const TypeIcon = styled.span`
  flex: none;
  display: flex;
  margin-left: auto;
`;
const RadioBox = styled.span`
  position: relative;
  flex: none;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  /* At the head's start, before the title; pulled so the ring itself, not its box, lines up with the
     card's left padding. */
  margin: -3px 0 -3px -5px;
  color: ${T.textPrimary};
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 16px;
    background: transparent;
    transition: background-color 0.12s ease;
  }
  svg {
    position: relative;
  }
`;
const TypeCards = styled.div`
  display: flex;
  gap: 10px;
`;
const TypeCard = styled.label<{ $picked: boolean }>`
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  box-sizing: border-box;
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  /* Picked: the brand's own line around the white card. */
  border: 1px solid ${({ $picked }) => ($picked ? T.brand : T.borderDefault)};
  border-radius: ${T.radiusS};
  background: ${T.bgPrimary};
  cursor: pointer;

  &:hover [data-radio-box]::before {
    background: ${T.bgSunken};
  }
  &:focus-within {
    box-shadow: ${T.focusRing};
  }
`;
// The native radio keeps the cards a radio group for the keyboard and screen readers; its card shows
// the focus (`:focus-within`), so the radio itself stays out of sight.
/* eslint-disable rulesdir/opacity-zero-needs-focus-visible -- the card shows the radio's focus */
const HiddenRadio = styled.input`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
`;
/* eslint-enable rulesdir/opacity-zero-needs-focus-visible */
const TypeHead = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
// The explanation in the body text style, in the primary colour.
const TypeLine = styled.span`
  font-family: ${T.fontDisplay};
  font-size: 13px;
  font-weight: 400;
  line-height: 18px;
  color: ${T.textPrimary};
`;
// The example sits in its own quiet panel, under a small label: it reads as a sample to look at, not
// as more of the explanation.
const ExampleLabel = styled.span`
  display: block;
  margin-bottom: 4px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const TypeExample = styled.span`
  /* Pushed to the card's foot, so the two cards' examples sit on one line whatever their text. */
  margin-top: auto;
  padding: 8px 10px 6px;
  border: 1px solid ${T.borderSubtle};
  border-radius: ${T.radiusS};
  background: ${T.bgSubtle};
  font-family: ${T.fontCode};
  font-size: 11px;
  line-height: 24px;
  color: ${T.textPrimary};
  /* One line: the formula is short enough for the card, and never breaks inside a chip. */
  white-space: nowrap;
  overflow: hidden;
`;
/**
 * The step's content as a group in the middle of the body, at its own height — the data source list
 * no longer stretches to the frame's bottom.
 */
const CenteredColumn = styled(StepColumn)`
  justify-content: safe center;
  gap: 28px;
  min-height: 0;
`;
const SourceSection = styled.div`
  /* Takes the body's height below the type cards, so the list shows as many rows as fit. */
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;
const SearchField = styled.div`
  height: 32px;
  flex: none;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};

  &:hover {
    border-color: ${T.borderHover};
  }
  transition: border-color 0.12s ease;
  &:focus-within {
    border-color: ${T.borderStrong};
  }
`;
const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
`;
const SourceList = styled.div`
  /* As many rows of the design system's large ListItem as the body leaves room for — six at the
     least; more scroll. No frame: the rows are the list. */
  flex: 1 1 0;
  min-height: 240px;
  margin-top: 8px;
  overflow-y: auto;
  box-sizing: border-box;
  ${scrollArea}
`;
// The design system's ListItem, large: 40px, 8px of padding and between its parts, 4px corners, a
// soft fill under the pointer and a brand one once picked.
const SourceRow = styled.div<{ $picked: boolean }>`
  height: 40px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px;
  border-radius: ${T.radiusS};
  background: ${({ $picked }) => ($picked ? T.bgSunken : 'transparent')};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
  outline: none;

  &:hover {
    background: ${T.hover};
  }
  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${T.borderFocus};
  }
`;
const SourceTitle = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const Match = styled.b`
  font-weight: 600;
`;
const LiveMark = styled.span`
  flex: none;
  font-size: 11px;
  color: ${T.textSecondary};
`;
const ListMessage = styled.div`
  min-height: 150px;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 6px;
  padding: 0 24px;
`;
const MessageText = styled.div`
  text-align: center;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 19px;
  color: ${T.textSecondary};
`;
const RetryButton = styled.button`
  align-self: center;
  border: none;
  background: none;
  padding: 2px 4px;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textLink};
  cursor: pointer;
`;
const SkeletonRow = styled.div`
  height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px;
  margin: 0 -24px;
`;
const SkeletonIcon = styled.span`
  width: 16px;
  height: 16px;
  border-radius: 4px;
  background: ${T.borderSubtle};
`;
const SkeletonText = styled.span`
  height: 10px;
  border-radius: 5px;
  background: ${T.borderSubtle};
`;
