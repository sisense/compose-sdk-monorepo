import styled from '@emotion/styled';

import { LoadingDots } from '@/shared/components/loading-dots';

const Container = styled.div`
  display: flex;
  justify-content: center;
  padding: 10px 0;
`;

/**
 * Grey loading dots, centred, shown at the end of a list while more items load.
 *
 * @returns The loader.
 */
export const SmallLoader = () => (
  <Container>
    <LoadingDots color={'grey'} />
  </Container>
);
