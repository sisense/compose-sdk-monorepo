/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import styled from '@emotion/styled';

import type { AnchorRect } from '../core/anchor-position';
import {
  describeReferences,
  type FormulaUsage,
  isDeletable,
  type UsageItem,
} from '../core/formula-usage';
import { tokens as T } from '../tokens';
import { scrollArea, spin } from './common-styles';
import { CloseIcon, ExternalLinkIcon, WarningIcon } from './icons';
import { RowPopover } from './row-popover';

/** Props for {@link PopoverHeader}. */
interface PopoverHeaderProps {
  /** Heading. */
  title: string;
  /** A line under the heading, if any. */
  subtitle?: React.ReactNode;
  /** Called when ✕ is pressed. */
  onClose: () => void;
}

/**
 * The heading row shared by the popovers: title, an optional line under it, and ✕.
 *
 * @param props - Component props.
 * @returns The header row.
 */
function PopoverHeader(props: PopoverHeaderProps) {
  const { title, subtitle, onClose } = props;
  return (
    <Header>
      <HeaderMain>
        <Title>{title}</Title>
        {subtitle && <Subtitle>{subtitle}</Subtitle>}
      </HeaderMain>
      <IconButton type="button" title="Close" aria-label="Close" onClick={onClose}>
        <CloseIcon size={14} color={T.iconPrimary} />
      </IconButton>
    </Header>
  );
}

function UsageRow({
  item,
  dashboardHref,
}: {
  item: UsageItem;
  dashboardHref?: (oid: string) => string;
}) {
  const href = item.dashboardOid ? dashboardHref?.(item.dashboardOid) : undefined;
  return (
    <Row>
      <UsageName>{item.name}</UsageName>
      <UsageWhere>{item.where && `in ${item.where}`}</UsageWhere>
      {href && (
        <OpenLink
          href={href}
          target="_blank"
          rel="noreferrer"
          title={`Open ${item.where ?? item.name} in a new tab`}
          aria-label={`Open ${item.where ?? item.name} in a new tab`}
        >
          <ExternalLinkIcon color={T.textLink} />
        </OpenLink>
      )}
    </Row>
  );
}

/**
 * Props for {@link SharedFormulaUsagePopover}.
 */
export interface SharedFormulaUsagePopoverProps {
  /** Viewport rect of the row, or the token, it belongs to. */
  anchor: DOMRect;
  /** The ⋯ button of the row menu it was opened from; it then opens where that menu did. */
  button?: AnchorRect;
  /** Name of the shared formula, shown under the heading. */
  name: string;
  /** What references the formula, grouped by kind. */
  usage: FormulaUsage;
  /** Whether the references are still loading; a spinner stands in for the list and the count. */
  isLoading: boolean;
  /** Builds a dashboard URL, so every reference can be opened in a new tab. */
  dashboardHref?: (oid: string) => string;
  /** Called when the popover is dismissed. */
  onClose: () => void;
}

/**
 * "Where used" — the list, not the count, in a popover beside the row. Grouped by kind; widgets,
 * formulas and alerts show the dashboard they sit in, since they have no address of their own. The
 * list scrolls, so fifty references read the same as three.
 *
 * @param props - Component props.
 * @returns The popover listing every reference to the formula.
 */
export function SharedFormulaUsagePopover(props: SharedFormulaUsagePopoverProps) {
  const { anchor, button, name, usage, isLoading, dashboardHref, onClose } = props;
  const references = usage.total === 1 ? '1 reference' : `${usage.total} references`;
  return (
    <RowPopover anchor={anchor} button={button} label="Where used" onClose={onClose}>
      <PopoverHeader
        title="Where used"
        subtitle={
          <>
            <Fx>fx</Fx>
            {name}
            {/* The count appears only once known, so the line never rewrites itself. */}
            {!isLoading && !usage.unknown && ` · ${references}`}
          </>
        }
        onClose={onClose}
      />
      <List>
        {isLoading && (
          <Loading>
            <Spinner role="status" aria-label="Loading references" />
          </Loading>
        )}
        {!isLoading && usage.unknown && <Hint>Could not load what references this formula.</Hint>}
        {!isLoading && !usage.unknown && usage.total === 0 && (
          <Hint>
            Nothing references this formula — no dashboard, widget, alert or other shared formula.
          </Hint>
        )}
        {!isLoading &&
          usage.groups.map((group) => (
            <div key={group.key}>
              <GroupHeading>
                <GroupLabel>{group.label}</GroupLabel>
                <GroupCount>{group.items.length}</GroupCount>
              </GroupHeading>
              {group.items.map((item, index) => (
                <UsageRow key={`${item.name}-${index}`} item={item} dashboardHref={dashboardHref} />
              ))}
            </div>
          ))}
      </List>
    </RowPopover>
  );
}

SharedFormulaUsagePopover.displayName = 'SharedFormulaUsagePopover';

/**
 * Props for {@link SharedFormulaDeletePopover}.
 */
export interface SharedFormulaDeletePopoverProps {
  /** Viewport rect of the row it belongs to. */
  anchor: DOMRect;
  /** The ⋯ button of the row menu it was opened from; it then opens where that menu did. */
  button?: AnchorRect;
  /** Name of the shared formula, shown in the message. */
  name: string;
  /** What references the formula; anything referenced, or unknown, blocks the delete. */
  usage: FormulaUsage;
  /** Whether the references are still being checked; Delete stays inactive until they are known. */
  isLoading: boolean;
  /** Whether the delete is in flight; Delete is inactive and reads "Deleting…". */
  busy?: boolean;
  /** Why the last delete failed; shown above the buttons, which stay so the user can retry. */
  error?: string | null;
  /** Opens the "where used" list; offered only when a known reference blocks the delete. */
  onSeeUsage: () => void;
  /** Called when Delete is pressed while the formula may be deleted. */
  onConfirm: () => void;
  /** Called when the popover is dismissed without deleting. */
  onClose: () => void;
}

/**
 * Delete, in a popover beside the row, following Fusion's rule: a referenced formula cannot be
 * deleted. It explains why BEFORE the attempt — Delete stays visible but inactive so the rule is
 * legible and the buttons do not move — and becomes an ordinary destructive confirmation once
 * nothing references the formula.
 *
 * @param props - Component props.
 * @returns The delete confirmation, or the explanation of why the formula cannot be deleted.
 */
export function SharedFormulaDeletePopover(props: SharedFormulaDeletePopoverProps) {
  const {
    anchor,
    button,
    name,
    usage,
    isLoading,
    busy = false,
    error,
    onSeeUsage,
    onConfirm,
    onClose,
  } = props;
  const blocked = !isLoading && !isDeletable(usage);
  const canDelete = !isLoading && !blocked && !busy;

  return (
    <RowPopover
      anchor={anchor}
      button={button}
      label="Delete shared formula"
      role="alertdialog"
      onClose={onClose}
    >
      <PopoverHeader title="Delete shared formula" onClose={onClose} />
      <Body>
        {isLoading && (
          <Loading>
            <Spinner role="status" aria-label="Checking references" />
          </Loading>
        )}
        {!isLoading && blocked && (
          <>
            <BodyText>
              <strong>{name}</strong>{' '}
              {usage.unknown
                ? 'cannot be deleted right now.'
                : 'cannot be deleted while it is in use.'}
            </BodyText>
            <BlockedBox>
              <BoxIcon size={14} color={T.negative} />
              <span>
                {usage.unknown
                  ? 'Its references could not be checked, so it is not safe to remove it yet.'
                  : `${describeReferences(
                      usage,
                    )} Remove those references first, or edit the formula instead.`}
              </span>
            </BlockedBox>
          </>
        )}
        {!isLoading && !blocked && (
          <>
            <BodyText>
              <strong>{name}</strong> will be removed from the library. This cannot be undone.
            </BodyText>
            <SafeBox>Not used by any dashboard, widget, alert or other shared formula.</SafeBox>
            {error && (
              <BlockedBox role="alert">
                <BoxIcon size={14} color={T.negative} />
                <span>{error}</span>
              </BlockedBox>
            )}
          </>
        )}
      </Body>
      <Footer>
        {blocked && usage.total > 0 && (
          <LinkButton type="button" onClick={onSeeUsage}>
            See where it is used
          </LinkButton>
        )}
        <Spacer />
        <SecondaryButton type="button" onClick={onClose}>
          {blocked ? 'Close' : 'Cancel'}
        </SecondaryButton>
        <DestructiveButton type="button" disabled={!canDelete} onClick={onConfirm}>
          {busy ? 'Deleting…' : 'Delete'}
        </DestructiveButton>
      </Footer>
    </RowPopover>
  );
}

SharedFormulaDeletePopover.displayName = 'SharedFormulaDeletePopover';

const Header = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 10px 10px 14px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const HeaderMain = styled.div`
  flex: 1;
  min-width: 0;
`;
const Title = styled.div`
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 13px;
  color: ${T.textStrong};
`;
const Subtitle = styled.div`
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: ${T.fontDisplay};
  font-size: 12px;
  color: ${T.textSecondary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const IconButton = styled.button`
  width: 24px;
  height: 24px;
  flex: none;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;
/** About ten references, then the list scrolls inside the popover. */
const List = styled.div`
  max-height: 360px;
  overflow-y: auto;
  ${scrollArea}
`;
const Body = styled.div`
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: ${T.bgSubtle};
  border-top: 1px solid ${T.borderSubtle};
`;
const Spacer = styled.div`
  flex: 1;
`;
const BodyText = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 12.5px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const Box = styled.div`
  display: flex;
  gap: 8px;
  padding: 8px 10px;
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 12px;
  line-height: 17px;
  color: ${T.textPrimary};
`;
const BlockedBox = styled(Box)`
  background: ${T.negativeBg};
  border: 1px solid #f5cccc;
`;
const SafeBox = styled(Box)`
  background: ${T.bgSubtle};
  border: 1px solid ${T.borderSubtle};
`;
const BoxIcon = styled(WarningIcon)`
  flex: none;
  margin-top: 1px;
`;
const Hint = styled.div`
  padding: 12px 14px;
  font-family: ${T.fontDisplay};
  font-size: 12px;
  line-height: 18px;
  color: ${T.textSecondary};
`;
/** Holds the height steady while references load, so nothing jumps when they arrive. */
const Loading = styled.div`
  min-height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
`;
const Spinner = styled.div`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid ${T.borderSubtle};
  border-top-color: ${T.brand};
  animation: ${spin} 0.7s linear infinite;
`;
const Fx = styled.span`
  font-family: ${T.fontDisplay};
  font-weight: 700;
  font-style: italic;
`;
const GroupHeading = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px 7px 14px;
  background: ${T.bgSubtle};
  border-bottom: 1px solid ${T.borderSubtle};
  font-family: ${T.fontDisplay};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const GroupLabel = styled.span`
  flex: 1;
`;
const GroupCount = styled.span`
  padding: 0 6px;
  border-radius: 999px;
  background: ${T.bgSunken};
  border: 1px solid ${T.borderSubtle};
  letter-spacing: 0;
  font-size: 10.5px;
`;
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 10px 0 16px;
  border-bottom: 1px solid ${T.bgSunken};
`;
const UsageName = styled.span`
  flex: none;
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
`;
const UsageWhere = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 12px;
  color: ${T.textSecondary};
`;
const OpenLink = styled.a`
  flex: none;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: ${T.radiusS};
`;
const SecondaryButton = styled.button`
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
`;
const DestructiveButton = styled(SecondaryButton)`
  background: ${T.negative};
  color: #ffffff;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
const LinkButton = styled.button`
  height: 28px;
  padding: 0;
  border: none;
  background: transparent;
  font-family: ${T.fontDisplay};
  font-size: 12px;
  color: ${T.textLink};
  cursor: pointer;
`;
