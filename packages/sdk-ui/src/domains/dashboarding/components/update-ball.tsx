import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

const BALL_SIZE = 58;
const BALL_SIZE_EXPANDED = 93;
const BALL_COLOR = '#24d8e5';

/** The distance of the ball from the corner of the dashboard, collapsed and expanded. */
const BALL_OFFSET = 48;
const BALL_OFFSET_EXPANDED = BALL_OFFSET - (BALL_SIZE_EXPANDED - BALL_SIZE) / 2;

/* eslint-disable rulesdir/opacity-zero-needs-focus-visible -- shown on the ball's hover and :focus-visible */
const Caption = styled.span`
  position: absolute;
  bottom: 21px;
  left: 0;
  width: 100%;
  text-align: center;
  color: #fff;
  font-size: 15px;
  font-weight: 100;
  opacity: 0;
  transition: opacity 160ms ease-in;

  &:focus-visible {
    opacity: 1;
  }
`;
/* eslint-enable rulesdir/opacity-zero-needs-focus-visible */

/* Placed, not centered: a button centers its content vertically, which would put the icon over the
   caption once the ball has grown. */
const Icon = styled.svg`
  position: absolute;
  top: 14px;
  left: 50%;
  width: 24px;
  height: 31px;
  margin-left: -12px;
  transition: top 150ms ease;
`;

const Ball = styled.button<{ top: string }>`
  position: absolute;
  z-index: 101;
  top: ${({ top }) => top};
  right: ${BALL_OFFSET}px;
  width: ${BALL_SIZE}px;
  height: ${BALL_SIZE}px;
  padding: 0;
  border: none;
  border-radius: 100%;
  background-color: ${BALL_COLOR};
  box-shadow: 0 0 5px 1px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition: all 150ms ease;

  &:hover,
  &:focus-visible {
    top: ${({ top }) => `calc(${top} - ${BALL_OFFSET - BALL_OFFSET_EXPANDED}px)`};
    right: ${BALL_OFFSET_EXPANDED}px;
    width: ${BALL_SIZE_EXPANDED}px;
    height: ${BALL_SIZE_EXPANDED}px;

    & > svg {
      top: 16px;
    }

    & > span {
      opacity: 1;
    }
  }
`;

/** Props of the {@link UpdateBall} component. */
export type UpdateBallProps = {
  /**
   * Distance of the ball from the top of its positioned parent when collapsed, as a CSS length.
   * Defaults to a distance that also fits a parent shorter than the ball's usual place.
   */
  top?: string;
  /** Called when the user clicks the ball. */
  onClick: () => void;
};

/**
 * The round button that applies the filter changes the dashboard is holding back. It grows and
 * shows its caption on hover, and sits at the top right of its positioned parent.
 *
 * @param props - See {@link UpdateBallProps}.
 * @returns The button.
 */
export const UpdateBall = (props: UpdateBallProps) => {
  const { top = `min(${BALL_OFFSET}px, 12%)`, onClick } = props;
  const { t } = useTranslation();
  const title = t('dashboard.updateBall.caption');

  return (
    <Ball
      type="button"
      top={top}
      title={title}
      aria-label={title}
      onClick={onClick}
      data-testid="dashboard-update-ball"
    >
      <Icon viewBox="0 0 24 31" aria-hidden="true">
        <path
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 12a8.5 8.5 0 0 0-15.4-3.4M4 4.6v4.4h4.4M4 19a8.5 8.5 0 0 0 15.4 3.4M20 26.4V22h-4.4"
        />
      </Icon>
      <Caption>{t('dashboard.updateBall.caption')}</Caption>
    </Ball>
  );
};
