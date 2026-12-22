import type { ReactNode } from 'react';
import { forwardRef } from 'react';

import styled from '@emotion/styled';

type ToolbarStyle = {
  textColor: string;
  backgroundColor: string;
};
/** Props for the chat toolbar. */
export interface Props {
  /** Title shown after the left navigation. */
  title: string;
  /** Content at the start of the toolbar, such as a back button. */
  leftNav: ReactNode;
  /** Content pushed to the end of the toolbar. */
  rightNav?: JSX.Element;
  /** Text and background colors of the toolbar. */
  style: ToolbarStyle;
}

type Styleable = {
  style: ToolbarStyle;
};

const ToolbarContainer = styled.div<Styleable>`
  flex: 0 0 80px;
  padding-left: 14px;
  padding-right: 14px;
  display: flex;
  align-items: center;
  position: relative;

  background-color: ${({ style }) => style.backgroundColor};
`;

const ToolbarTitle = styled.div<Styleable>`
  font-size: 18px;
  line-height: 22px;
  font-weight: 600;
  margin-left: 20px;

  color: ${({ style }) => style.textColor};
`;
export default forwardRef<HTMLDivElement, Props>(function Toolbar(
  { title, leftNav, rightNav, style },
  ref,
) {
  return (
    <ToolbarContainer ref={ref} style={style}>
      {leftNav}
      <ToolbarTitle style={style}>{title}</ToolbarTitle>
      {rightNav && <div className="csdk-ml-auto">{rightNav}</div>}
    </ToolbarContainer>
  );
});
