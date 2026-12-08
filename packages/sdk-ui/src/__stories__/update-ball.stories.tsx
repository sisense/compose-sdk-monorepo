import { UpdateBall } from '../domains/dashboarding/components/update-ball.js';
import { templateForComponent } from './template.js';

const template = templateForComponent(UpdateBall);

export default {
  title: 'dashboarding/UpdateBall',
  component: UpdateBall,
};

/** Hover the ball: it grows and shows its caption under the icon. */
export const Default = template({
  top: '48px',
  onClick: () => console.log('onClick'),
});
