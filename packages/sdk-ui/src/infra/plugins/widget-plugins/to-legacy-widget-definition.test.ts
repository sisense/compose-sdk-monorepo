import { PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity';

import { toLegacyWidgetDefinition } from './to-legacy-widget-definition';

describe('toLegacyWidgetDefinition', () => {
  const component = () => null;

  it('keys the definition by the custom widget type and names the type on the definition', () => {
    expect(toLegacyWidgetDefinition('my-widget', component)).toEqual({
      key: 'custom:my-widget',
      displayName: 'my-widget',
      widgetType: 'custom',
      customWidgetType: 'my-widget',
      abilities: PLUGIN_ABILITY_DEFAULTS,
      visualization: { Component: component },
    });
  });

  it('declares the plugin default abilities, since a legacy registration declares none', () => {
    expect(toLegacyWidgetDefinition('my-widget', component).abilities).toBe(
      PLUGIN_ABILITY_DEFAULTS,
    );
  });
});
