import { NO_QUERY_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';

/**
 * Manifest of the built-in text widget.
 */
export const text = defineBuiltInWidget({
  key: 'text',
  displayName: 'Text',
  description: 'Shows formatted text, such as titles and notes, without data.',
  widgetType: 'text',
  fusionType: 'richtexteditor',
  abilities: withAbilityOverrides(NO_QUERY_ABILITIES, {
    interactions: ['widgetClick'],
    // The text widget has no title bar of its own, so there is no title to edit.
    editableTitle: false,
  }),
});
