import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import type { Plugin } from './types.js';
import { getValidPlugins } from './validate-plugins.js';

describe('getValidPlugins', () => {
  describe('version compatibility', () => {
    it('should accept plugins when SDK satisfies caret range (^) - allows minor and patch updates', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '^2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.9.5')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.10.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.20.0')).toHaveLength(1);

      expect(getValidPlugins(plugins, '2.8.9')).toHaveLength(0);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(0);
      expect(getValidPlugins(plugins, '1.9.0')).toHaveLength(0);
    });

    it('should accept plugins when SDK satisfies tilde range (~) - allows only patch updates', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '~2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.9.5')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.9.99')).toHaveLength(1);

      expect(getValidPlugins(plugins, '2.10.0')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.8.9')).toHaveLength(0);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(0);
    });

    it('should accept plugins when SDK matches exact version', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '2.20.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.20.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.20.1')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.19.0')).toHaveLength(0);
    });

    it('should accept plugins when SDK satisfies >= operator', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '>=2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.9.1')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.10.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.8.9')).toHaveLength(0);
    });

    it('should accept plugins when SDK satisfies > operator', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '>2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.9.1')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.10.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(1);
    });

    it('should accept plugins when SDK satisfies <= operator', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '<=2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.8.9')).toHaveLength(1);
      expect(getValidPlugins(plugins, '1.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.9.1')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.10.0')).toHaveLength(0);
    });

    it('should accept plugins when SDK satisfies < operator', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '<2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.8.9')).toHaveLength(1);
      expect(getValidPlugins(plugins, '1.0.0')).toHaveLength(1);
    });

    it('should accept plugin when SDK satisfies any of multiple version ranges (OR)', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '^2.9.0 || ^3.0.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.9.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.20.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.5.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '1.0.0')).toHaveLength(0);
      expect(getValidPlugins(plugins, '4.0.0')).toHaveLength(0);
    });

    it('should accept plugin when SDK satisfies AND range (space-separated comparators)', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '>1.2.3 <=2.3.1',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '1.2.4')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.3.1')).toHaveLength(1);
      expect(getValidPlugins(plugins, '1.2.3')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.3.2')).toHaveLength(0);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(0);
    });

    it('should accept plugin when SDK satisfies combined AND and OR range', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '>1.2.3 <=2.3.1 || ^3.0.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.3.1')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.0.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.5.0')).toHaveLength(1);
      expect(getValidPlugins(plugins, '1.2.3')).toHaveLength(0);
      expect(getValidPlugins(plugins, '2.3.2')).toHaveLength(0);
    });

    it('should normalize prerelease SDK version to x.y.z for comparison', () => {
      const plugins: Plugin[] = [
        {
          name: 'test-plugin',
          version: '1.0.0',
          requiredApiVersion: '^2.9.0',
          pluginType: 'widget',
        },
      ];

      expect(getValidPlugins(plugins, '2.20.0-alpha.1')).toHaveLength(1);
      expect(getValidPlugins(plugins, '2.20.0-beta.2')).toHaveLength(1);
      expect(getValidPlugins(plugins, '3.0.0-rc.1')).toHaveLength(0);

      const exactPlugin: Plugin[] = [
        { name: 'exact', version: '1.0.0', requiredApiVersion: '2.20.0', pluginType: 'widget' },
      ];
      expect(getValidPlugins(exactPlugin, '2.20.0-alpha.1')).toHaveLength(1);
    });
  });

  describe('duplicate plugin names', () => {
    it('should return only first occurrence when duplicates exist', () => {
      const plugins: Plugin[] = [
        { name: 'duplicate', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'duplicate', version: '2.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'unique', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      const valid = getValidPlugins(plugins, '2.20.0');

      expect(valid).toHaveLength(2);
      expect(valid[0].name).toBe('duplicate');
      expect(valid[0].version).toBe('1.0.0');
      expect(valid[1].name).toBe('unique');
    });

    it('should keep first occurrence of duplicate and filter second', () => {
      const plugins: Plugin[] = [
        { name: 'dup', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'dup', version: '2.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      const valid = getValidPlugins(plugins, '2.20.0');

      expect(valid).toHaveLength(1);
      expect(valid[0].version).toBe('1.0.0');
    });
  });

  describe('combined validation', () => {
    it('should return only valid plugins and first of duplicates', () => {
      const plugins: Plugin[] = [
        { name: 'valid', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        {
          name: 'invalid-version',
          version: '1.0.0',
          requiredApiVersion: '^3.0.0',
          pluginType: 'widget',
        },
        { name: 'duplicate', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'duplicate', version: '2.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      const valid = getValidPlugins(plugins, '2.20.0');

      expect(valid).toHaveLength(2);
      expect(valid[0].name).toBe('valid');
      expect(valid[1].name).toBe('duplicate');
      expect(valid[1].version).toBe('1.0.0');
    });

    it('should return empty array for empty plugins', () => {
      expect(getValidPlugins([], '2.20.0')).toEqual([]);
    });
  });

  describe('return value', () => {
    it('should return only valid plugins when some are invalid', () => {
      const plugins: Plugin[] = [
        { name: 'valid1', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'invalid', version: '1.0.0', requiredApiVersion: '^3.0.0', pluginType: 'widget' },
        { name: 'valid2', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      const valid = getValidPlugins(plugins, '2.20.0');

      expect(valid).toHaveLength(2);
      expect(valid[0].name).toBe('valid1');
      expect(valid[1].name).toBe('valid2');
    });
  });

  describe('console warnings for invalid plugins', () => {
    let consoleWarnSpy: MockInstance<typeof console.warn>;

    beforeEach(() => {
      consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleWarnSpy.mockRestore();
    });

    it('should log warnings for invalid plugins when calling getValidPlugins', () => {
      const plugins: Plugin[] = [
        { name: 'valid', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'invalid', version: '1.0.0', requiredApiVersion: '^3.0.0', pluginType: 'widget' },
      ];

      getValidPlugins(plugins, '2.20.0');

      expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('[Plugin]'));
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('invalid'));
    });

    it('should not log when all plugins are valid', () => {
      const plugins: Plugin[] = [
        { name: 'valid1', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'valid2', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      getValidPlugins(plugins, '2.20.0');

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('should log for each invalid plugin (version and duplicate)', () => {
      const plugins: Plugin[] = [
        {
          name: 'invalid-version',
          version: '1.0.0',
          requiredApiVersion: '^3.0.0',
          pluginType: 'widget',
        },
        { name: 'dup', version: '1.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
        { name: 'dup', version: '2.0.0', requiredApiVersion: '^2.0.0', pluginType: 'widget' },
      ];

      getValidPlugins(plugins, '2.20.0');

      expect(consoleWarnSpy).toHaveBeenCalledTimes(2);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('requires API versions'));
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('duplicated'));
    });
  });
  describe('data slot rules', () => {
    let consoleWarnSpy: MockInstance<typeof console.warn>;

    beforeEach(() => {
      consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleWarnSpy.mockRestore();
    });

    const withInputs = (inputs: unknown[]): Plugin => ({
      name: 'slots-plugin',
      version: '1.0.0',
      requiredApiVersion: '^2.0.0',
      pluginType: 'widget',
      customWidget: {
        name: 'slots',
        displayName: 'Slots',
        visualization: { Component: () => null },
        // Simulates a manifest from untyped code or a newer SDK version.
        dataPanel: { config: { inputs: inputs as never } },
      },
    });

    it('keeps the plugin and warns about a condition it cannot read', () => {
      const plugins = [
        withInputs([
          { name: 'goal', type: 'measure', visibleWhen: { path: 'styleOptions.size', gt: 5 } },
        ]),
      ];

      expect(getValidPlugins(plugins, '2.20.0')).toHaveLength(1);
      expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('"slots-plugin": data slot "goal"'),
      );
    });

    it.each([{}, 'inputs', [null], [42, { name: 'goal', visibleWhen: { gt: 1 } }]])(
      'does not throw on malformed inputs %j',
      (inputs) => {
        expect(getValidPlugins([withInputs(inputs as unknown[])], '2.20.0')).toHaveLength(1);
      },
    );

    it('does not warn about slots that follow every rule', () => {
      const plugins = [
        withInputs([
          { name: 'value', type: 'measure' },
          { name: 'goal', type: 'measure', visibleWhen: { slot: 'value', minItems: 1 } },
        ]),
      ];

      getValidPlugins(plugins, '2.20.0');

      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('keeps the plugin and warns once per broken slot rule, naming the plugin and the slot', () => {
      const plugins = [
        withInputs([
          { name: 'size', type: 'measure', maxItems: 0 },
          { name: 'break-by', type: 'dimension' },
          { name: 'filters', type: 'dimension' },
          { name: 'width', type: 'measure', displayName: 'size' },
        ]),
      ];

      expect(getValidPlugins(plugins, '2.20.0')).toHaveLength(1);
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "slots-plugin": data slot "size" has maxItems 0; maxItems must be a whole number of at least 1.',
        '[Plugin] "slots-plugin": data slot "break-by" has a name that is not camelCase; saved widgets load its items under "breakBy".',
        '[Plugin] "slots-plugin": data slot "filters" has a name reserved by hosts; choose another name.',
        '[Plugin] "slots-plugin": data slot "width" has the displayName "size", which is the name of another data slot; a host may apply that slot\'s color settings to the wrong slot.',
      ]);
    });
  });

  describe('plain data panel', () => {
    let consoleWarnSpy: MockInstance<typeof console.warn>;

    beforeEach(() => {
      consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleWarnSpy.mockRestore();
    });

    const withDataPanel = (dataPanel: unknown): Plugin =>
      ({
        name: 'panel-plugin',
        version: '1.0.0',
        requiredApiVersion: '^2.0.0',
        pluginType: 'widget',
        customWidget: {
          name: 'panel',
          displayName: 'Panel',
          visualization: { Component: () => null },
          // Simulates a manifest from untyped host code.
          dataPanel: dataPanel as never,
        },
      } as Plugin);

    const panelOf = (plugin: Plugin) => plugin.customWidget?.dataPanel;

    it('drops a value that is not plain data, keeps the rest, and warns once per dropped value', () => {
      const plugins = [
        withDataPanel({
          config: {
            inputs: [
              { name: 'value', type: 'measure', format: () => 'x' },
              { name: 'from', type: 'dimension', min: new Date(0) },
            ],
          },
        }),
      ];

      const [valid] = getValidPlugins(plugins, '2.20.0');

      expect(panelOf(valid)).toEqual({
        config: {
          inputs: [
            { name: 'value', type: 'measure' },
            { name: 'from', type: 'dimension' },
          ],
        },
      });
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel.config.inputs[0].format" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
        '[Plugin] "panel-plugin": the value at "dataPanel.config.inputs[1].min" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
      ]);
    });

    it('drops a maxItems of Infinity, keeping the slot, and warns about it by its path', () => {
      const plugins = [
        withDataPanel({
          config: { inputs: [{ name: 'value', type: 'measure', maxItems: Infinity }] },
        }),
      ];

      const [valid] = getValidPlugins(plugins, '2.20.0');

      // The slot stays; only the field JSON would write as `null` goes.
      expect(panelOf(valid)).toEqual({
        config: { inputs: [{ name: 'value', type: 'measure' }] },
      });
      // One message, not two: the slot checks read the sanitised panel, where the field is
      // already gone, and a slot that declares no `maxItems` breaks no rule. `checkMaxItems`
      // would reject `Infinity` as a limit, but it never sees it.
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel.config.inputs[0].maxItems" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
      ]);
    });

    it('drops an `undefined` element of a `visibleWhen` list and warns by its path', () => {
      const plugins = [
        withDataPanel({
          config: {
            inputs: [
              {
                name: 'value',
                type: 'measure',
                visibleWhen: { path: 'settings.mode', in: [undefined, 'advanced'] },
              },
            ],
          },
        }),
      ];

      const [valid] = getValidPlugins(plugins, '2.20.0');

      // `JSON.stringify` writes the element as `null`, which is a member the condition never
      // declared, so the element goes and the ones after it move up.
      expect(panelOf(valid)).toEqual({
        config: {
          inputs: [
            {
              name: 'value',
              type: 'measure',
              visibleWhen: { path: 'settings.mode', in: ['advanced'] },
            },
          ],
        },
      });
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel.config.inputs[0].visibleWhen.in[0]" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
      ]);
    });

    it('makes the data panel survive structuredClone, which the metadata promises a host', () => {
      const plugins = [
        withDataPanel({ config: { inputs: [{ name: 'value', render: () => null }] } }),
      ];

      const panel = panelOf(getValidPlugins(plugins, '2.20.0')[0]);

      // The promise itself, not a proxy for it: the un-cleaned panel makes structuredClone throw.
      expect(panel).toEqual(structuredClone(panel));
    });

    it('leaves a plain data panel as it is, with no warning', () => {
      const dataPanel = {
        config: { inputs: [{ name: 'value', type: 'measure', maxItems: 2 }] },
      };
      const plugins = [withDataPanel(dataPanel)];

      const valid = getValidPlugins(plugins, '2.20.0');

      expect(valid).toHaveLength(1);
      // The same plugin and the same panel, not copies: a plain panel costs nothing at the
      // boundary, and a host that kept a reference to its manifest still holds what registered.
      expect(valid[0]).toBe(plugins[0]);
      expect(panelOf(valid[0])).toBe(dataPanel);
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('keeps a slot declared as a class instance, in its place and without a warning', () => {
      class Slot {
        constructor(public name: string, public type: string) {}
      }
      const plugins = [
        withDataPanel({
          config: {
            inputs: [new Slot('category', 'dimension'), { name: 'value', type: 'measure' }],
          },
        }),
      ];

      const valid = getValidPlugins(plugins, '2.20.0');

      // Every serializer turns a class instance into exactly this object, so registration does
      // too: the declared slot keeps its place, its neighbour keeps its index, and nothing is
      // reported, because nothing was lost.
      expect(panelOf(valid[0])).toEqual({
        config: {
          inputs: [
            { name: 'category', type: 'dimension' },
            { name: 'value', type: 'measure' },
          ],
        },
      });
      // `toEqual` ignores prototypes, so pin the recast itself: the slot that reaches the
      // registry is a plain object, not the instance the manifest built.
      const slots = panelOf(valid[0])?.config?.inputs as object[];
      expect(Object.getPrototypeOf(slots[0])).toBe(Object.prototype);
      expect(structuredClone(panelOf(valid[0]))).toEqual(panelOf(valid[0]));
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('judges a slot condition by what is left of it after the drop, not by what came in', () => {
      const plugins = [
        withDataPanel({
          config: {
            // A well-formed `equals` condition whose value is not plain data: the `equals` key goes,
            // and `{ path }` alone is a condition the SDK cannot read.
            inputs: [
              { name: 'value', type: 'measure', visibleWhen: { path: 'x', equals: new Date(0) } },
            ],
          },
        }),
      ];

      getValidPlugins(plugins, '2.20.0');

      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel.config.inputs[0].visibleWhen.equals" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
        '[Plugin] "panel-plugin": data slot "value" has a visibleWhen condition the SDK cannot read; the slot is always shown.',
      ]);
    });

    it('registers a cyclic data panel, and the plugins beside it, instead of overflowing', () => {
      const dataPanel: Record<string, unknown> = { config: { inputs: [{ name: 'value' }] } };
      dataPanel.self = dataPanel;
      const other: Plugin = {
        name: 'other-plugin',
        version: '1.0.0',
        requiredApiVersion: '^2.0.0',
        pluginType: 'widget',
      };

      const valid = getValidPlugins([withDataPanel(dataPanel), other], '2.20.0');

      expect(valid.map(({ name }) => name)).toEqual(['panel-plugin', 'other-plugin']);
      expect(panelOf(valid[0])).toEqual({ config: { inputs: [{ name: 'value' }] } });
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel.self" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
      ]);
    });

    it('drops a data panel that is not plain data at all, keeping the plugin valid', () => {
      const valid = getValidPlugins([withDataPanel(() => null)], '2.20.0');

      expect(valid).toHaveLength(1);
      expect(panelOf(valid[0])).toBeUndefined();
      expect(consoleWarnSpy.mock.calls.map(([message]) => message)).toEqual([
        '[Plugin] "panel-plugin": the value at "dataPanel" is not plain data and was dropped. A data panel configuration must survive structuredClone.',
      ]);
    });

    it('keeps a plugin that declares no data panel untouched', () => {
      const plugin: Plugin = {
        name: 'bare-plugin',
        version: '1.0.0',
        requiredApiVersion: '^2.0.0',
        pluginType: 'widget',
      };

      expect(getValidPlugins([plugin], '2.20.0')[0]).toBe(plugin);
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });
  });
});
