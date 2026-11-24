import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { useCloseOnEscape } from '@/shared/hooks/use-close-on-escape';

import { type Placement, placeOnEdge } from '../core/anchor-position';
import { foldPath, type PathEntry } from '../core/title-path';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { boundsOf, usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';
import { moveFocus } from './aggregation-menu';
import { ChevronRightIcon } from './icons';

/** A label keeps its width up to this, in px; past it, it is cut. */
const CRUMB_MAX = 160;
/** What a shared formula's name gives way to, in px: its first letters. */
const NAME_MIN = 56;
/** What a crumb adds besides its label, in px: a 12 px chevron and the bar's 6 px gaps around it. */
const SEPARATOR = 24;
/** The `…` button, in px, with its separator. */
const FOLD_WIDTH = 26 + SEPARATOR;
/** The list is as wide as its levels, as CSDK's menus are: from `MenuItem`'s least, up to this. */
const MENU_MIN_WIDTH = 170;
const MENU_MAX_WIDTH = 280;
const MENU_ROW = 29;
/** Past this many levels, the list of folded levels scrolls. */
const MENU_ROWS = 8;
/** Marks the `…` button, so a press on it does not count as a press outside its list. */
const FOLD_ATTR = 'data-crumb-fold';

/** A level above the current one in the title bar's path. */
export interface TitleCrumb {
  label: string;
  /** Goes straight to the level; the levels after it go without a question, as with Back. */
  onSelect: () => void;
  /** A shared formula's name, which gives way first, down to its first letters. */
  name?: boolean;
  /** The user's own formula, where every level starts: Back's, or folded into `…`, never shown. */
  root?: boolean;
}

/** One step of a flow, as the title bar lists them after the flow's title. */
export interface FlowStep {
  label: string;
  /** The step open now; the ones before it are done, the ones after it still to come. */
  current?: boolean;
  /** Goes back to a step done; a step to come is reached with Next, not from here. */
  onSelect?: () => void;
}

/** Props of {@link TitlePath}. */
export interface TitlePathProps {
  /** The levels above the current one, outermost first; the last is the one Back goes to. */
  crumbs: TitleCrumb[];
  /** The current level. */
  title: string;
  /**
   * Said after the title, quieter, and the first to give way: what and from where a new formula is
   * — `Measure · Sample ECommerce`.
   */
  note?: string;
  /**
   * A flow's steps, read as the rest of the path: `Create formula: Setup › Formula › Details`, the
   * title the flow's name (none when a crumb names it already). The ones done go back, the open one
   * reads as the title, the ones to come are quieter.
   */
  steps?: FlowStep[];
}

const same = <V,>(a: V[], b: V[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

/** What `foldPath` decided, and the least each crumb that gives way shrinks to. */
interface PathLayout {
  shown: PathEntry[];
  /** Per crumb: its natural width up to {@link NAME_MIN}, so a short label never grows to it. */
  mins: number[];
}

/**
 * The title bar's path: every level above the current one as a button that goes straight to it,
 * then the title. A path longer than the bar folds its middle into `…`, which lists the folded
 * levels (see `foldPath` for what gives way first).
 *
 * @param props - The crumbs and the title.
 * @returns The path, taking the room the title bar leaves it.
 */
export function TitlePath(props: TitlePathProps) {
  const { crumbs, title, note, steps = [] } = props;
  const { t } = useEditorTranslation();
  const currentStep = steps.findIndex((step) => step.current);
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const all = crumbs.map((_, index) => index);
  const [layout, setLayout] = useState<PathLayout>({ shown: all, mins: [] });
  const { shown, mins } = layout;
  const [menu, setMenu] = useState<{ position: Placement; trigger: HTMLElement } | null>(null);
  const frame = usePopupFrame();

  // Measured off a hidden copy of the labels at their natural widths: the shown ones may be cut.
  const labelsKey = `${crumbs
    .map((crumb) => `${crumb.name ? '*' : ''}${crumb.label}`)
    .join('\n')}\n${title}`;
  useLayoutEffect(() => {
    const root = rootRef.current;
    const probe = probeRef.current;
    if (!root || !probe) return undefined;
    const update = () => {
      const widths = Array.from(probe.children).map((child) => (child as HTMLElement).offsetWidth);
      const titleWidth = widths.pop() ?? 0;
      const next = root.clientWidth
        ? foldPath({
            crumbs: widths.map((natural, index) => ({
              natural,
              min: crumbs[index]?.name ? Math.min(natural, NAME_MIN) : natural,
            })),
            title: titleWidth,
            separator: SEPARATOR,
            fold: FOLD_WIDTH,
            available: root.clientWidth,
          })
        : // Not laid out (hidden, or no layout at all): nothing to fold for.
          widths.map((_, index): PathEntry => index);
      const nextMins = widths.map((natural) => Math.min(natural, NAME_MIN));
      setLayout((previous) =>
        same(previous.shown, next) && same(previous.mins, nextMins)
          ? previous
          : { shown: next, mins: nextMins },
      );
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(probe);
    return () => observer.disconnect();
    // `labelsKey` stands for the crumbs and the title.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey]);

  // Only the level above this one reads in the path; any above it fold into `…`, its menu. A step
  // of a shared formula's flow (`Edit formula`) keeps the formula's name in front of it.
  const parent = crumbs.length - 1;
  const from = parent > 0 && crumbs[parent - 1].name && !crumbs[parent].name ? parent - 1 : parent;
  const kept = all.slice(from);
  const visible: PathEntry[] =
    crumbs.length > 1 ? [...(from > 0 ? (['fold'] as PathEntry[]) : []), ...kept] : shown;
  const folded = all.filter((index) => !visible.includes(index)).map((index) => crumbs[index]);
  const openMenu = (button: HTMLElement) => {
    const rect = button.getBoundingClientRect();
    const height = Math.min(folded.length, MENU_ROWS) * MENU_ROW + 2;
    setMenu({
      trigger: button,
      position: placeOnEdge(rect, { width: MENU_MAX_WIDTH, height }, frame.getBounds(), {
        align: 'start',
        gap: 4,
        screen: boundsOf(null),
      }),
    });
  };

  return (
    <PathRoot ref={rootRef}>
      {visible.map((entry) =>
        entry === 'fold' ? (
          <Fragment key="fold">
            <FoldButton
              type="button"
              title={t('formulaEditor.editor.path.folded')}
              aria-label={t('formulaEditor.editor.path.showFolded')}
              aria-haspopup="menu"
              aria-expanded={menu !== null}
              $open={menu !== null}
              {...{ [FOLD_ATTR]: '' }}
              onClick={(event) => (menu ? setMenu(null) : openMenu(event.currentTarget))}
            >
              …
            </FoldButton>
            <CrumbChevron size={12} color={T.textTertiary} />
          </Fragment>
        ) : crumbs[entry] ? (
          <Fragment key={entry}>
            <CrumbButton
              type="button"
              title={crumbs[entry].label}
              $name={crumbs[entry].name}
              $parent={entry === crumbs.length - 1}
              style={{ minWidth: mins[entry] ?? 0 }}
              onClick={() => crumbs[entry].onSelect()}
            >
              {crumbs[entry].label}
            </CrumbButton>
            <CrumbChevron size={12} color={T.textTertiary} />
          </Fragment>
        ) : null,
      )}
      {steps.length === 0 ? (
        <>
          <TitleText title={title}>{title}</TitleText>
          {note && <TitleNote title={note}>{note}</TitleNote>}
        </>
      ) : (
        <>
          {/* A flow's steps read as the path does: the flow's name, the steps done to go back to,
              the open one as the title, the ones to come quieter. */}
          {title && (
            <FlowName title={title}>
              {t('formulaEditor.editor.path.flowName', {
                name: title,
                interpolation: { escapeValue: false },
              })}
            </FlowName>
          )}
          {steps.map((step, index) => (
            <Fragment key={step.label}>
              {index > 0 && <CrumbChevron size={12} color={T.textTertiary} />}
              {index === currentStep ? (
                <TitleText title={step.label} aria-current="step">
                  {step.label}
                </TitleText>
              ) : index < currentStep && step.onSelect ? (
                <CrumbButton type="button" title={step.label} onClick={step.onSelect}>
                  {step.label}
                </CrumbButton>
              ) : (
                <NextStep title={step.label}>{step.label}</NextStep>
              )}
            </Fragment>
          ))}
        </>
      )}

      <Probe ref={probeRef} aria-hidden="true">
        {crumbs.map((crumb, index) => (
          <ProbeCrumb key={index} data-label={crumb.label} />
        ))}
        <ProbeTitle data-label={title} />
      </Probe>

      {menu && folded.length > 0 && (
        <FoldedLevels
          crumbs={folded}
          position={menu.position}
          trigger={menu.trigger}
          onClose={() => setMenu(null)}
        />
      )}
    </PathRoot>
  );
}

/** Props of {@link FoldedLevels}. */
interface FoldedLevelsProps {
  crumbs: TitleCrumb[];
  /** Viewport-fixed placement, from `placeOnEdge`. */
  position: Placement;
  /** The `…` button, which takes the focus back when the list closes holding it. */
  trigger: HTMLElement;
  onClose: () => void;
}

/**
 * The levels `…` folds, outermost first: pressing one goes straight to it. It takes the focus onto
 * the first; the arrows move through them, as the pointer does, Enter or Space presses one, and
 * Escape or Tab closes the list only, the focus going back to `…`.
 *
 * @param props - The folded levels, where the list opens and its controls.
 * @returns The list.
 */
function FoldedLevels(props: FoldedLevelsProps) {
  const { crumbs, position, trigger, onClose } = props;
  const { t } = useEditorTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    root?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      if (root?.contains(document.activeElement)) trigger.focus();
    };
  }, [trigger]);
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });
  useCloseOnEscape(onClose);
  useEffect(() => {
    const onPress = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (rootRef.current?.contains(target) || target?.closest?.(`[${FOLD_ATTR}]`)) return;
      onCloseRef.current();
    };
    document.addEventListener('mousedown', onPress, true);
    return () => document.removeEventListener('mousedown', onPress, true);
  }, []);

  const go = (crumb: TitleCrumb) => {
    onClose();
    crumb.onSelect();
  };
  const maxHeight = Math.min(position.maxHeight ?? Infinity, MENU_ROWS * MENU_ROW + 2);
  return (
    <Menu
      ref={rootRef}
      role="menu"
      aria-label={t('formulaEditor.editor.path.folded')}
      style={{ top: position.top, left: position.left, maxHeight }}
      onMouseDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Tab') onClose();
        else moveFocus(event);
      }}
    >
      {crumbs.map((crumb, index) => (
        <Item
          key={`${index}-${crumb.label}`}
          role="menuitem"
          tabIndex={-1}
          title={crumb.label}
          // The row under the pointer is the one the arrows go on from.
          onMouseEnter={(event) => event.currentTarget.focus({ preventScroll: true })}
          onClick={() => go(crumb)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            go(crumb);
          }}
        >
          {crumb.label}
        </Item>
      ))}
    </Menu>
  );
}

/** Takes the room the title bar leaves between Back and its buttons. */
const PathRoot = styled.div`
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
`;
/**
 * How readily each part of the path gives way when the bar is short, as flex-shrink factors: a
 * shared formula's name, the note and a step to come first, the parent next, the title last. The
 * least is 1: factors that sum below 1 take only that share of the overflow, so a long title alone,
 * or beside the parent only, ran over the bar's buttons.
 */
const GIVES_WAY = { first: 1000, parent: 10, title: 1 };

// A level above the current one. Labels keep their width, up to `CRUMB_MAX`; a shared formula's
// name gives way first, down to its first letters; the parent after anything else folds; the
// title last.
const CrumbButton = styled.button<{ $name?: boolean; $parent?: boolean }>`
  flex: ${({ $name, $parent }) =>
    $name ? `0 ${GIVES_WAY.first} auto` : $parent ? `0 ${GIVES_WAY.parent} auto` : 'none'};
  max-width: ${CRUMB_MAX}px;
  /* The padding gives the hover and the focus ring room; the margin keeps the label where it was. */
  margin: 0 -4px;
  padding: 2px 4px;
  border: none;
  border-radius: ${T.radiusS};
  background: transparent;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  /* The title's face and size; only the open level, the title, is bolder. */
  font-weight: 400;
  font-size: 14px;
  line-height: 20px;
  color: ${T.textPrimary};
  cursor: pointer;
  &:hover {
    color: ${T.textPrimary};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  &:focus-visible {
    outline: none;
    box-shadow: ${T.focusRing};
  }
`;
const FoldButton = styled.button<{ $open: boolean }>`
  flex: none;
  width: 26px;
  height: 24px;
  padding: 0 0 4px;
  border: none;
  border-radius: ${T.radiusS};
  background: ${({ $open }) => ($open ? T.bgPressed : 'transparent')};
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 14px;
  line-height: 1;
  letter-spacing: 1px;
  color: ${T.textSecondary};
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
  &:focus-visible {
    outline: none;
    box-shadow: ${T.focusRing};
  }
`;
const CrumbChevron = styled(ChevronRightIcon)`
  flex: none;
`;
// After the title, and the first to give way when the bar is short.
const TitleNote = styled.div`
  flex: 0 ${GIVES_WAY.first} auto;
  min-width: 0;
  margin-left: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 20px;
  color: ${T.textSecondary};
`;
// A flow's name before its steps, a colon after it, in the crumbs' face; read, not pressed.
const FlowName = styled.div`
  flex: none;
  margin-right: 6px;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 14px;
  line-height: 20px;
  color: ${T.textPrimary};
`;
// A step still to come: the crumbs' face, quieter, and the first to give way.
const NextStep = styled.div`
  flex: 0 ${GIVES_WAY.first} auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 14px;
  line-height: 20px;
  color: ${T.textTertiary};
`;
/** Gives way last: next to the crumbs' shrink, its own is next to nothing (see `GIVES_WAY`). */
const TitleText = styled.div`
  flex: 0 ${GIVES_WAY.title} auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 14px;
  line-height: 20px;
  color: ${T.textStrong};
`;
/**
 * The labels at their natural widths, for `foldPath`; out of the layout and out of sight. Each is
 * drawn from its `data-label`, so the copies stay out of the page's text.
 */
const Probe = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
  pointer-events: none;
  white-space: nowrap;
`;
const ProbeCrumb = styled.span`
  display: inline-block;
  max-width: ${CRUMB_MAX}px;
  overflow: hidden;
  font-family: ${T.fontDisplay};
  font-size: 14px;
  line-height: 20px;
  &::before {
    content: attr(data-label);
  }
`;
const ProbeTitle = styled.span`
  display: inline-block;
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 14px;
  line-height: 20px;
  &::before {
    content: attr(data-label);
  }
`;
const Menu = styled.div`
  position: fixed;
  z-index: 1502;
  box-sizing: border-box;
  width: max-content;
  min-width: ${MENU_MIN_WIDTH}px;
  max-width: ${MENU_MAX_WIDTH}px;
  overflow-y: auto;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  font-family: ${T.fontUi};
`;
const Item = styled.div`
  height: ${MENU_ROW}px;
  box-sizing: border-box;
  padding: 0 12px;
  line-height: ${MENU_ROW}px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
  /* One row is lit, the pointer's — as in the editor's other menus; the keyboard's has a ring. */
  &:hover {
    background: ${T.hover};
  }
  &:focus {
    outline: none;
  }
  /* The crumbs' ring, inside the row: the menu clips anything outside it. */
  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${T.borderFocus};
  }
`;
