import { PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity';

import * as SisenseInternal from './index';

/**
 * A host that holds a plugin manifest resolves its abilities through the entry it imports, not
 * through the implementation module, so this goes through the entry namespace: removing the
 * barrel line fails it.
 */
describe('resolvePluginAbilities on the sisense-internal entry', () => {
  it('is exported as a runtime value by the entry', () => {
    expect(typeof SisenseInternal.resolvePluginAbilities).toBe('function');
  });

  it('completes a partial manifest declaration with the plugin defaults', () => {
    const abilities = SisenseInternal.resolvePluginAbilities({ drilldown: true }, 'some-plugin');

    expect(abilities).toEqual({ ...PLUGIN_ABILITY_DEFAULTS, drilldown: true });
    expect(Object.isFrozen(abilities)).toBe(true);
  });

  it('ignores an invalid field, warns, and applies the default instead', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const abilities = SisenseInternal.resolvePluginAbilities(
      { highlights: 'yes', nonsense: 1 },
      'some-plugin',
    );

    expect(abilities).toEqual(PLUGIN_ABILITY_DEFAULTS);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
