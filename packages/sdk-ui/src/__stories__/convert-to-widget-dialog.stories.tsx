import { ConvertToWidgetDialog } from '../domains/dashboarding/convert-filter-to-widget/convert-to-widget-dialog.js';
import { templateForComponent } from './template.js';

const template = templateForComponent(ConvertToWidgetDialog);

export default {
  title: 'dashboarding/ConvertToWidgetDialog',
  component: ConvertToWidgetDialog,
};

export const SingleChange = template({
  open: true,
  reasons: ['custom'],
  onConfirm: () => console.log('onConfirm'),
  onCancel: () => console.log('onCancel'),
});

export const SeveralChanges = template({
  open: true,
  reasons: ['locked', 'primary', 'isWithin'],
  onConfirm: () => console.log('onConfirm'),
  onCancel: () => console.log('onCancel'),
});
