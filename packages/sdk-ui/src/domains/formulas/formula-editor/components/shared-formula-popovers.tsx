import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';

import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { AbstractTranslatableError, type TFunction } from '@sisense/sdk-common';

import {
  describeReferences,
  type FormulaUsage,
  type UsageGroupKey,
  type UsageItem,
} from '../core/formula-usage';
import { useDialogKeys } from '../hooks/use-dialog-keys';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useFormulaUsage } from '../hooks/use-formula-usage';
import { useFormulaEditorThemeVars } from '../theme-vars';
import { tokens as T } from '../tokens';
import type { SharedFormulaDeleteDialogProps } from '../types';
import { scrollArea, spin } from './common-styles';
import {
  AlertIcon,
  CloseIcon,
  DashboardIcon,
  ExternalLinkIcon,
  FxIcon,
  WarningIcon,
  WidgetIcon,
} from './icons';

/** Props for {@link DialogHeader}. */
interface DialogHeaderProps {
  /** Heading. */
  title: string;
  /** Called when ✕ is pressed. */
  onClose: () => void;
}

/**
 * The dialog's title bar: title and ✕.
 *
 * @param props - Component props.
 * @returns The header row.
 */
function DialogHeader(props: DialogHeaderProps) {
  const { title, onClose } = props;
  const { t } = useEditorTranslation();
  const close = t('formulaEditor.common.close');
  return (
    <Header>
      <HeaderMain>
        <Title>{title}</Title>
      </HeaderMain>
      <IconButton type="button" title={close} aria-label={close} onClick={onClose}>
        <CloseIcon size={16} color={T.iconPrimary} />
      </IconButton>
    </Header>
  );
}

// What a row of Used in is, told by its icon as the shared formula's tooltip does — no group heading.
// 16px, as the Columns and Functions lists' icons are.
const KINDS: Record<UsageGroupKey, { nameKey: string; glyph: ReactNode }> = {
  dashboards: {
    nameKey: 'formulaEditor.sharedFormulas.usedIn.dashboard',
    glyph: <DashboardIcon size={16} />,
  },
  widgets: {
    nameKey: 'formulaEditor.sharedFormulas.usedIn.widget',
    glyph: <WidgetIcon size={16} />,
  },
  // The same fx mark the Formulas list puts on a shared formula.
  formulas: {
    nameKey: 'formulaEditor.sharedFormulas.usedIn.sharedFormula',
    glyph: <FxIcon size={16} />,
  },
  alerts: { nameKey: 'formulaEditor.sharedFormulas.usedIn.alert', glyph: <AlertIcon size={16} /> },
};

/** Props of {@link FormulaName}. */
interface FormulaNameProps {
  /** The formula's name. */
  text: string;
}

/**
 * The formula's name in bold, in a sentence `Trans` builds around it. A component rather than
 * `<strong>{name}</strong>`, whose text `Trans` would replace with the tag's (none).
 *
 * @param props - The name.
 * @returns The name in bold.
 */
function FormulaName(props: FormulaNameProps) {
  const { text } = props;
  return <strong>{text}</strong>;
}

function UsageRow({
  kind,
  item,
  dashboardHref,
}: {
  kind: UsageGroupKey;
  item: UsageItem;
  dashboardHref?: (oid: string) => string;
}) {
  const { t } = useEditorTranslation();
  // A place the instance names none of is still listed, in the language in force.
  const name = item.name || t('formulaEditor.common.untitled');
  const nameRef = useRef<HTMLSpanElement | null>(null);
  // How far a name too long for its row slides while the pointer is on the row; null at rest.
  const [slide, setSlide] = useState<number | null>(null);
  // Whether the row cuts the name: a row with no link to focus then lets the name take the focus.
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => setCut(hiddenWidth(nameRef.current) > 0), [name]);
  const href = item.dashboardOid ? dashboardHref?.(item.dashboardOid) : undefined;
  const { nameKey, glyph } = KINDS[kind];
  const kindName = t(nameKey);
  const openLabel = t('formulaEditor.sharedFormulas.usedIn.open', {
    name: item.where ?? name,
    interpolation: { escapeValue: false },
  });
  // A name the row cuts slides across it to its end and back while the pointer is on the row.
  const startSlide = () => {
    const overflow = hiddenWidth(nameRef.current);
    if (overflow > 0 && !prefersReducedMotion()) setSlide(overflow);
  };
  const stopSlide = () => setSlide(null);
  return (
    <Row onMouseEnter={startSlide} onMouseLeave={stopSlide}>
      <Kind role="img" aria-label={kindName} title={kindName}>
        {glyph}
      </Kind>
      <UsageName
        ref={nameRef}
        data-usage-name
        // The whole name without motion too: under the pointer, and wrapped while the row has focus.
        title={name}
        // A cut name in a row with no link to focus takes the focus itself.
        tabIndex={cut && !href ? 0 : undefined}
      >
        {slide === null ? name : <SlidingName $distance={slide}>{name}</SlidingName>}
      </UsageName>
      {href && (
        <OpenLink
          data-open-link
          href={href}
          target="_blank"
          rel="noreferrer"
          title={openLabel}
          aria-label={openLabel}
        >
          <ExternalLinkIcon size={14} />
        </OpenLink>
      )}
    </Row>
  );
}

/**
 * How much of an element's content its box cuts off.
 *
 * @param element - The element, if it is on the page.
 * @returns The hidden width in pixels; 0 when it all shows.
 */
function hiddenWidth(element: HTMLElement | null): number {
  return element ? Math.max(0, element.scrollWidth - element.clientWidth) : 0;
}

/**
 * Whether the user asked the system for less motion.
 *
 * @returns True when animations should be left out.
 */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** How fast a cut name slides, in pixels a second. */
const SLIDE_SPEED = 40;

/**
 * One way of a cut name's slide, its pauses at either end included: the slide itself at
 * {@link SLIDE_SPEED}, but never quicker than a second, so a name a few pixels too long still reads.
 *
 * @param distance - How far the name slides, in pixels.
 * @returns The duration in seconds.
 */
function slideSeconds(distance: number): number {
  // The slide takes 70% of the time (see `slideAcross`); the rest is the pauses.
  return Math.max(1, distance / SLIDE_SPEED) / 0.7;
}

/**
 * Props for {@link SharedFormulaUsageList}.
 */
export interface SharedFormulaUsageListProps {
  /** What references the formula, by kind. */
  usage: FormulaUsage;
  /** Whether the references are still loading; a spinner stands in for the list. */
  isLoading: boolean;
  /** Builds a dashboard URL, so every reference can be opened in a new tab. */
  dashboardHref?: (oid: string) => string;
  /**
   * Every place, in a list that scrolls past this many rows — the shared formula's card, which has
   * no room to grow. Every place at full height when left out, as Manage has it.
   */
  maxRows?: number;
}

/** One row of the Used in list. */
interface Place {
  kind: UsageGroupKey;
  item: UsageItem;
  /** Its React key, which stays with it when places come, go or sort anew. */
  key: string;
}

/**
 * A key for each name that stays with its item when others come, go or sort anew: the name, and
 * which of the items of that name it is.
 *
 * @param names - The items' names, in their order.
 * @returns One key per name, unique among them.
 */
function occurrenceKeys(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const nth = seen.get(name) ?? 0;
    seen.set(name, nth + 1);
    return `${name}#${nth}`;
  });
}

/** A run of rows the list sets apart from the one before with a line. */
interface PlaceGroup {
  /** Its React key. */
  id: string;
  /** What a screen reader calls the group; widgets with no dashboard have no name. */
  label?: string;
  places: Place[];
  /** Places of the group's kind the viewer may not open, counted on a row at the group's end. */
  hidden?: HiddenPlaces;
}

/** Places of one kind the viewer may not open: counted, never named. */
interface HiddenPlaces {
  kind: 'formulas' | 'dashboards' | 'alerts';
  count: number;
}

/** What the row of places the viewer may not open says, by their kind. */
const HIDDEN_TEXT_KEYS: Record<HiddenPlaces['kind'], string> = {
  formulas: 'formulaEditor.sharedFormulas.usedIn.hiddenFormulas',
  dashboards: 'formulaEditor.sharedFormulas.usedIn.hiddenDashboards',
  alerts: 'formulaEditor.sharedFormulas.usedIn.hiddenAlerts',
};

/**
 * The list's groups, top to bottom: each dashboard's row with its widgets' rows right under it, the
 * dashboards the viewer may not open as one counted row, the widgets with no dashboard, the alerts,
 * then the shared formulas — each group by name, a place with no title last. A widget names its
 * dashboard, so one the list leaves out still heads its widgets.
 *
 * @param usage - The formula's usage.
 * @param t - Names the groups.
 * @param compare - Orders two names in the language in force.
 * @returns The groups that have rows, in that order.
 */
function groupsOf(
  usage: FormulaUsage,
  t: TFunction,
  compare: (a: string, b: string) => number,
): PlaceGroup[] {
  const itemsOf = (key: UsageGroupKey) =>
    usage.groups.find((group) => group.key === key)?.items ?? [];
  const sorted = (items: UsageItem[]) =>
    [...items].sort((a, b) => Number(!a.name) - Number(!b.name) || compare(a.name, b.name));
  const placesOf = (kind: UsageGroupKey, items: UsageItem[]) => {
    const inOrder = sorted(items);
    const keys = occurrenceKeys(inOrder.map((item) => item.name));
    return inOrder.map((item, index): Place => ({ kind, item, key: `${kind}-${keys[index]}` }));
  };
  const widgets = itemsOf('widgets');
  const dashboards = itemsOf('dashboards');
  const listed = new Set(dashboards.map((dashboard) => dashboard.dashboardOid));
  const unlisted = new Map<string, UsageItem>();
  for (const { dashboardOid, where } of widgets) {
    if (dashboardOid && !listed.has(dashboardOid) && !unlisted.has(dashboardOid)) {
      unlisted.set(dashboardOid, { name: where ?? '', dashboardOid });
    }
  }
  const untitled = t('formulaEditor.common.untitled');
  const heads = sorted([...dashboards, ...unlisted.values()]);
  const headKeys = occurrenceKeys(heads.map((dashboard) => dashboard.name));
  const groups: PlaceGroup[] = [
    ...heads.map((dashboard, index) => ({
      // A dashboard is known by its id; one with none by its name.
      id: dashboard.dashboardOid
        ? `dashboard-${dashboard.dashboardOid}`
        : `dashboard-named-${headKeys[index]}`,
      label: dashboard.name || untitled,
      places: [
        { kind: 'dashboards' as const, item: dashboard, key: 'dashboard' },
        ...placesOf(
          'widgets',
          widgets.filter(
            (widget) => !!widget.dashboardOid && widget.dashboardOid === dashboard.dashboardOid,
          ),
        ),
      ],
    })),
    {
      // Dashboards the viewer may not open, with their widgets: counted, never named.
      id: 'hidden-dashboards',
      label: t(KINDS.dashboards.nameKey),
      places: [],
      ...(usage.hiddenDashboards
        ? { hidden: { kind: 'dashboards' as const, count: usage.hiddenDashboards } }
        : {}),
    },
    {
      id: 'widgets',
      places: placesOf(
        'widgets',
        widgets.filter((widget) => !widget.dashboardOid),
      ),
    },
    {
      id: 'alerts',
      label: t('formulaEditor.sharedFormulas.usedIn.alerts'),
      places: placesOf('alerts', itemsOf('alerts')),
      ...(usage.hiddenAlerts
        ? { hidden: { kind: 'alerts' as const, count: usage.hiddenAlerts } }
        : {}),
    },
    {
      id: 'formulas',
      label: t('formulaEditor.catalog.tabs.sharedFormulas'),
      places: placesOf('formulas', itemsOf('formulas')),
      ...(usage.hiddenFormulas
        ? { hidden: { kind: 'formulas' as const, count: usage.hiddenFormulas } }
        : {}),
    },
  ];
  return groups.filter((group) => group.places.length > 0 || !!group.hidden);
}

/** Props of {@link HiddenPlacesRow}. */
interface HiddenPlacesRowProps {
  /** The places the viewer may not open that use this formula. */
  hidden: HiddenPlaces;
}

/**
 * The places of one kind the viewer may not open: one quiet row, counted but not named, with
 * nothing to open.
 *
 * @param props - Component props.
 * @returns The row.
 */
function HiddenPlacesRow(props: HiddenPlacesRowProps) {
  const { kind, count } = props.hidden;
  const { t } = useEditorTranslation();
  const kindName = t(KINDS[kind].nameKey);
  const text = t(HIDDEN_TEXT_KEYS[kind], { count });
  return (
    <Row>
      <MutedKind role="img" aria-label={kindName} title={kindName}>
        {KINDS[kind].glyph}
      </MutedKind>
      <MutedName title={text}>{text}</MutedName>
    </Row>
  );
}

/**
 * Where a shared formula is used — the list, not the count. Each dashboard's row with its widgets'
 * rows right under it, then the alerts, then the shared formulas, each group by name and set apart
 * from the one before by a line lighter than the panel's own rules. Each row is its kind's icon, the
 * name across the row and, for a place on a dashboard, a link that opens the dashboard in a new tab.
 * No tooltip: a name too long for its row slides across it under the pointer, to its end and back.
 *
 * @param props - Component props.
 * @returns The list, a spinner while it loads, or a line saying why there is none.
 */
export function SharedFormulaUsageList(props: SharedFormulaUsageListProps) {
  const { usage, isLoading, dashboardHref, maxRows } = props;
  const { t, i18n } = useEditorTranslation();
  if (isLoading) {
    return (
      <Loading>
        <Spinner role="status" aria-label={t('formulaEditor.sharedFormulas.usedIn.loading')} />
      </Loading>
    );
  }
  if (usage.unknown) return <Hint>{t('formulaEditor.sharedFormulas.usedIn.loadFailed')}</Hint>;
  if (usage.total === 0) {
    return <Hint>{t('formulaEditor.sharedFormulas.usedIn.notUsed')}</Hint>;
  }
  // The same order for everyone: names as the editor's language sorts them, numbers by value.
  const collator = new Intl.Collator(i18n.language, { numeric: true, sensitivity: 'base' });
  const compare = (a: string, b: string) => collator.compare(a, b);
  const groups = groupsOf(usage, t, compare).map(({ id, label, places, hidden }) => (
    // A group with no name is no group to a screen reader, only a run of rows.
    <Group key={id} role={label ? 'group' : undefined} aria-label={label}>
      {places.map(({ kind, item, key }) => (
        <UsageRow key={key} kind={kind} item={item} dashboardHref={dashboardHref} />
      ))}
      {!!hidden && <HiddenPlacesRow hidden={hidden} />}
    </Group>
  ));
  if (maxRows === undefined) return <div>{groups}</div>;
  return (
    <ScrollRows
      role="group"
      aria-label={t('formulaEditor.sharedFormulas.usedIn.title')}
      $rows={maxRows}
    >
      {groups}
    </ScrollRows>
  );
}

SharedFormulaUsageList.displayName = 'SharedFormulaUsageList';

/** The key of what a failed delete says when it brings no reason of its own. */
export const DELETE_FAILED = 'formulaEditor.sharedFormulas.delete.failed';

/**
 * Why a delete failed, as the dialog says it. A Compose SDK error carries the server's own reason
 * beside a text of its own, so the reason is read when there is one. A failed response without
 * one reads only "Request failed with status 409", so it gets the generic line; any other Compose
 * SDK error (access denied, an expired session, the network) says its own text in the editor's
 * language, or in English, the language its message is made in, where its package has no other.
 * A host error keeps its text.
 *
 * @param reason - What `onDelete` rejected with.
 * @param t - Translates the generic line and a Compose SDK error's own text.
 * @returns The line to show.
 */
function deleteFailure(reason: unknown, t: TFunction): string {
  if (reason instanceof AbstractTranslatableError) {
    const { errorMessage } = reason.interpolationOptions;
    if (errorMessage) return errorMessage;
    if (reason.key === 'errors.responseError') return t(DELETE_FAILED);
    // The options name the error's namespace.
    return t(reason.key, { ...reason.interpolationOptions, defaultValue: reason.message });
  }
  return reason instanceof Error && reason.message ? reason.message : t(DELETE_FAILED);
}

/**
 * Delete, asked in a modal centred on the whole screen over the design system's grey scrim. Use does
 * not stop it: the instance leaves every place that uses the formula a copy of its definition, so the
 * dialog says where it is used and what those places keep. It loads that itself, runs `onDelete`,
 * and shows the delete running and why it failed. The focus starts on Cancel, so Enter never deletes,
 * and Tab stays inside. It needs a Sisense context, which the usage is read through.
 *
 * @example
 * ```tsx
 * const [deleting, setDeleting] = useState<{ oid: string; name: string } | null>(null);
 *
 * return deleting ? (
 *   <SharedFormulaDeleteDialog
 *     formula={deleting}
 *     onDelete={({ oid }) => shared.remove(oid)}
 *     onClose={() => setDeleting(null)}
 *   />
 * ) : null;
 * ```
 * @param props - Component props.
 * @returns The grey layer over the screen, with the dialog centred on it.
 * @sisenseInternal
 */
export function SharedFormulaDeleteDialog(props: SharedFormulaDeleteDialogProps) {
  const { usage, isLoading } = useFormulaUsage(props.formula.oid);
  return <DeleteDialog {...props} usage={usage} isLoading={isLoading} />;
}

SharedFormulaDeleteDialog.displayName = 'SharedFormulaDeleteDialog';

/** Props for {@link DeleteDialog}: the delete dialog's, with the usage it reports. */
interface DeleteDialogProps extends SharedFormulaDeleteDialogProps {
  /** Where the formula is used, as far as it has loaded. */
  usage: FormulaUsage;
  /** Whether the usage is still loading: the note says so, and Delete waits. */
  isLoading: boolean;
}

/**
 * {@link SharedFormulaDeleteDialog} for a host that has loaded the usage already, as the editor's
 * Manage has for Used in: the dialog opens with its note in place and does not ask a second time.
 *
 * @param props - Component props.
 * @returns The grey layer over the screen, with the dialog centred on it.
 */
export function DeleteDialog(props: DeleteDialogProps) {
  const { formula, onDelete, onClose, usage, isLoading } = props;
  const { t, i18n } = useEditorTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Outside the editor, as on a page that lists shared formulas, it takes the app's colours itself.
  const themeVars = useFormulaEditorThemeVars();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // A delete in flight is already sent: the dialog stays to say how it ends.
  const dismiss = () => {
    if (!busy) onClose();
  };

  const confirm = () => {
    setBusy(true);
    setError(null);
    // A host that throws at once rejects it too, so the dialog says why instead of staying busy.
    new Promise<void>((resolve) => resolve(onDelete(formula)))
      // Gone: it closes still reading Deleting…, with no Delete flashing back first.
      .then(onClose)
      .catch((reason: unknown) => {
        setBusy(false);
        setError(deleteFailure(reason, t));
      });
  };

  // On the document, so Escape and Tab keep to the dialog even when the focus is lost: a Delete
  // button that turns inactive while the delete runs drops it. The editor under it lets go of the keys.
  useDialogKeys(dialogRef, dismiss);

  // The focus goes back where it was when the dialog closes, when that element is still on the page.
  useEffect(() => {
    const previous = document.activeElement;
    cancelRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return (
    <Scrim
      style={themeVars}
      onMouseDown={(event) => {
        // A press on the grey itself; one inside the dialog belongs to its controls.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }}
      onClick={(event) => event.stopPropagation()}
    >
      <Dialog
        ref={dialogRef}
        data-testid="csdk-formula-editor-delete-view"
        role="alertdialog"
        aria-modal="true"
        aria-label={t('formulaEditor.sharedFormulas.delete.title')}
      >
        <DialogHeader title={t('formulaEditor.sharedFormulas.delete.title')} onClose={dismiss} />
        <Body>
          <BodyText>
            <Trans
              t={t}
              i18n={i18n}
              i18nKey="formulaEditor.sharedFormulas.delete.body"
              // Keyed: Trans renders its components in a list.
              components={{ name: <FormulaName key="name" text={formula.name} /> }}
            />
          </BodyText>
          {/* The live region stays while its content changes, so the result of the check is read out. */}
          <NoteSlot role="status">
            {isLoading ? (
              <CheckingBox>
                <InlineSpinner aria-hidden="true" />
                {t('formulaEditor.sharedFormulas.delete.checking')}
              </CheckingBox>
            ) : usage.unknown || usage.total > 0 ? (
              <NoticeBox>
                <BoxIcon size={14} color={T.warning} />
                <span>
                  {usage.unknown
                    ? t('formulaEditor.sharedFormulas.delete.usageUnknown')
                    : describeReferences(usage, t)}
                </span>
              </NoticeBox>
            ) : (
              <SafeBox>{t('formulaEditor.sharedFormulas.delete.notUsed')}</SafeBox>
            )}
          </NoteSlot>
          {error && (
            <BlockedBox role="alert">
              <BoxIcon size={14} color={T.negative} />
              <span>{error}</span>
            </BlockedBox>
          )}
        </Body>
        <Footer>
          <SecondaryButton
            ref={cancelRef}
            type="button"
            onClick={dismiss}
            data-testid="csdk-formula-editor-cancel-button"
          >
            {t('formulaEditor.common.cancel')}
          </SecondaryButton>
          <PrimaryButton
            type="button"
            disabled={isLoading || busy}
            onClick={confirm}
            data-testid="csdk-formula-editor-delete-button"
          >
            {busy
              ? t('formulaEditor.sharedFormulas.delete.deleting')
              : t('formulaEditor.common.delete')}
          </PrimaryButton>
        </Footer>
      </Dialog>
    </Scrim>
  );
}

DeleteDialog.displayName = 'DeleteDialog';

/** The design system's grey over the whole screen, the editor included; the dialog sits centred on it. */
const Scrim = styled.div`
  position: fixed;
  inset: 0;
  /* Above the editor and its menus. */
  z-index: 1500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: ${T.scrim};
`;
const Dialog = styled.div`
  width: 440px;
  max-width: 100%;
  max-height: 100%;
  display: flex;
  flex-direction: column;
  overflow: auto;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowFloating};
`;
const Header = styled.div`
  flex: none;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px 0 16px;
  border-bottom: 1px solid ${T.borderDefault};
`;
const HeaderMain = styled.div`
  flex: 1;
  min-width: 0;
`;
const Title = styled.div`
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 15px;
  line-height: 20px;
  color: ${T.textStrong};
`;
const IconButton = styled.button`
  width: 28px;
  height: 28px;
  flex: none;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background: ${T.hover};
  }
`;
const Body = styled.div`
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
const Footer = styled.div`
  flex: none;
  min-height: 52px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid ${T.borderDefault};
`;
const BodyText = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 19px;
  color: ${T.textPrimary};
`;
const Box = styled.div`
  display: flex;
  gap: 8px;
  padding: 9px 11px;
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const BlockedBox = styled(Box)`
  background: ${T.negativeBg};
  border: 1px solid ${T.negativeBorder};
`;
const SafeBox = styled(Box)`
  background: ${T.bgSubtle};
  border: 1px solid ${T.borderSubtle};
`;
/** A caution: the formula is used, or where could not be checked. */
const NoticeBox = styled(Box)`
  background: ${T.warningBg};
  border: 1px solid ${T.warningBorder};
`;
const BoxIcon = styled(WarningIcon)`
  flex: none;
  margin-top: 2px;
`;
// One line, as tall as a place's row: "not used" and a single place take the same height.
const Hint = styled.div`
  padding: 6px 16px;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textSecondary};
`;
const Spinner = styled.div`
  box-sizing: border-box;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid ${T.borderSubtle};
  border-top-color: ${T.brand};
  animation: ${spin} 0.7s linear infinite;
`;
/**
 * The delete note's three lines, its padding and border: what a formula in use most often reads, so
 * the dialog keeps its size and place when the usage arrives.
 */
const NOTE_HEIGHT = '74px';
/** Holds the note's place: a shorter note leaves the rest empty, a longer one grows it. */
const NoteSlot = styled.div`
  min-height: ${NOTE_HEIGHT};
  display: flex;
  flex-direction: column;
`;
/** While the references load: a grey box that says so, as large as the note that takes its place. */
const CheckingBox = styled(SafeBox)`
  min-height: ${NOTE_HEIGHT};
  box-sizing: border-box;
  align-items: center;
  color: ${T.textSecondary};
`;
const InlineSpinner = styled(Spinner)`
  flex: none;
  width: 16px;
  height: 16px;
`;
const Kind = styled.span`
  flex: none;
  width: 16px;
  display: flex;
  justify-content: center;
  color: ${T.textPrimary};
`;
// The Columns and Functions lists' row — 30px, a 16px icon, 10px to the name, the name 40px in, and
// under the pointer a rounded fill inset 8px from the panel's sides — with no rules between rows.
// The open-in-a-new-tab link shows with the hover, or when the keyboard reaches it.
const ROW_HEIGHT = 30;
/**
 * One row's height while the places load: what "not used" and a single place take, so the list
 * does not jump when they arrive. The spinner sits where their text starts.
 */
const Loading = styled.div`
  box-sizing: border-box;
  height: ${ROW_HEIGHT}px;
  padding: 0 16px;
  display: flex;
  align-items: center;
`;
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: calc(100% - 16px);
  min-height: ${ROW_HEIGHT}px;
  margin: 0 8px;
  padding: 0 6px;
  border-radius: ${T.radiusS};
  /* No fill under the pointer: the link it shows is what says the row opens. */
  &:hover [data-open-link] {
    opacity: 1;
  }
  /* The keyboard on the row, on its link or its cut name: the whole name, wrapped, with no motion. */
  &:focus-within [data-usage-name] {
    white-space: normal;
    overflow-wrap: anywhere;
  }
`;
// A group of rows: each after the first starts under a 1px line, lighter than the panel's own rules,
// set in to the icons' edge (the rows' 8px margin and 6px padding), with 6px above and below it.
const Group = styled.div`
  & + & {
    position: relative;
    margin-top: 13px;
  }
  & + &::before {
    content: '';
    position: absolute;
    top: -7px;
    left: 14px;
    right: 14px;
    height: 1px;
    background: ${T.borderSubtle};
  }
`;
// Every place, scrolling past the rows it has room for.
const ScrollRows = styled.div<{ $rows: number }>`
  max-height: ${({ $rows }) => $rows * ROW_HEIGHT}px;
  overflow-y: auto;
  ${scrollArea}
`;
const MutedKind = styled(Kind)`
  color: ${T.textSecondary};
`;
const UsageName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
`;
const MutedName = styled(UsageName)`
  font-style: italic;
  color: ${T.textSecondary};
`;
// To the name's end, a pause, and back: `--fe-slide` is how far, set from the width the row cuts off.
// The pause at the start (the first 15%) is for the way back; the first slide skips it (see SlidingName).
const slideAcross = keyframes`
  0%,
  15% {
    transform: translateX(0);
  }
  85%,
  100% {
    transform: translateX(var(--fe-slide));
  }
`;
// While it slides the name is one unbroken run, with no ellipsis: its whole width moves in the row.
const SlidingName = styled.span<{ $distance: number }>`
  --fe-slide: ${({ $distance }) => -$distance}px;
  display: inline-block;
  /* Started 15% in, past the opening pause: the name moves as soon as the pointer is on the row. */
  animation: ${slideAcross} ${({ $distance }) => slideSeconds($distance)}s ease-in-out
    ${({ $distance }) => -0.15 * slideSeconds($distance)}s infinite alternate;
`;
// Styled as the Formulas list's Manage button: a 24px square at the row's end, the icon in the
// icon colour, a stronger tint under the pointer.
/* eslint-disable rulesdir/opacity-zero-needs-focus-visible -- shown on :focus-visible below */
const OpenLink = styled.a`
  flex: none;
  width: 24px;
  height: 24px;
  /* 3px from the row's end, as from its top and bottom. */
  margin-right: -3px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: ${T.iconPrimary};
  &:hover {
    background: ${T.hoverStrong};
  }
  /* Hidden until its row is hovered (see Row), or the keyboard reaches it. */
  opacity: 0;
  &:focus-visible {
    opacity: 1;
  }
`;
/* eslint-enable rulesdir/opacity-zero-needs-focus-visible */
const SecondaryButton = styled.button`
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.secondaryFill};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.secondaryText};
  cursor: pointer;
`;
/** Delete, in the brand fill as Fusion's own delete confirmations are. */
const PrimaryButton = styled(SecondaryButton)`
  background: ${T.brand};
  color: ${T.brandText};

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
