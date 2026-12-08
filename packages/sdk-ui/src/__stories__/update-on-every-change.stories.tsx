import { UpdateOnEveryChange } from '../domains/filters/components/filters-panel/update-on-every-change.js';
import { templateForComponent } from './template.js';

const template = templateForComponent(UpdateOnEveryChange);

export default {
  title: 'filters/UpdateOnEveryChange',
  component: UpdateOnEveryChange,
};

export const On = template({
  updateOnEveryChange: true,
  onUpdateOnEveryChangeChange: (value) => console.log('onUpdateOnEveryChangeChange', value),
});

export const Off = template({
  updateOnEveryChange: false,
  onUpdateOnEveryChangeChange: (value) => console.log('onUpdateOnEveryChangeChange', value),
});
