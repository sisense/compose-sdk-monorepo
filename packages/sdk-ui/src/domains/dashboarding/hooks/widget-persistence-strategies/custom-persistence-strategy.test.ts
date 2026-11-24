import { describe, expect, it, vi } from 'vitest';

import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';

import { customPersistenceStrategy } from './custom-persistence-strategy';
import type { WidgetPropsOfFamily } from './types';

type CustomWidgetProps = WidgetPropsOfFamily<'custom'>;

const customWidget = (overrides: Partial<CustomWidgetProps> = {}): CustomWidgetProps => ({
  id: 'cw-a',
  widgetType: 'custom',
  customWidgetType: 'my-plugin',
  dataOptions: {},
  ...overrides,
});

const visualizationChanged = (
  payload: Extract<CustomWidgetChangeEvent, { type: 'visualizationState/changed' }>['payload'],
): CustomWidgetChangeEvent => ({ type: 'visualizationState/changed', payload });

describe('customPersistenceStrategy', () => {
  describe('wire', () => {
    it('emits styleOptions and customOptions of a visualizationState/changed event', () => {
      const emit = vi.fn();
      const wired = customPersistenceStrategy.wire(customWidget(), emit);

      wired.onChange?.(
        visualizationChanged({ styleOptions: { color: 'red' }, customOptions: { page: 2 } }),
      );

      expect(emit).toHaveBeenCalledWith({
        styleOptions: { color: 'red' },
        customOptions: { page: 2 },
      });
    });

    it('emits only the fields the event carries', () => {
      const emit = vi.fn();
      const wired = customPersistenceStrategy.wire(customWidget(), emit);

      wired.onChange?.(visualizationChanged({ customOptions: { page: 2 } }));

      expect(emit).toHaveBeenCalledWith({ customOptions: { page: 2 } });
    });

    it('emits nothing for an empty update', () => {
      const emit = vi.fn();
      const wired = customPersistenceStrategy.wire(customWidget(), emit);

      wired.onChange?.(visualizationChanged({}));

      expect(emit).not.toHaveBeenCalled();
    });

    it('forwards every event to the incoming onChange', () => {
      const emit = vi.fn();
      const incoming = vi.fn();
      const wired = customPersistenceStrategy.wire(customWidget({ onChange: incoming }), emit);
      const titleChanged: CustomWidgetChangeEvent = {
        type: 'title/changed',
        payload: { title: 'T' },
      };
      const stateChanged = visualizationChanged({ customOptions: { page: 1 } });

      wired.onChange?.(titleChanged);
      wired.onChange?.(stateChanged);

      expect(incoming).toHaveBeenNthCalledWith(1, titleChanged);
      expect(incoming).toHaveBeenNthCalledWith(2, stateChanged);
      expect(emit).toHaveBeenCalledTimes(1);
    });

    it('wires a widget without an incoming onChange', () => {
      const emit = vi.fn();
      const wired = customPersistenceStrategy.wire(customWidget(), emit);

      expect(() => wired.onChange?.(visualizationChanged({ customOptions: {} }))).not.toThrow();
      expect(emit).toHaveBeenCalledWith({ customOptions: {} });
    });
  });

  describe('persistable', () => {
    it('keeps the whole styleOptions and customOptions bags, opaque plugin keys included', () => {
      expect(
        customPersistenceStrategy.persistable({
          styleOptions: { theme: 'dark', navigator: { mode: 'b' } },
          customOptions: { page: 2 },
        }),
      ).toEqual({
        styleOptions: { theme: 'dark', navigator: { mode: 'b' } },
        customOptions: { page: 2 },
      });
    });

    it('keeps only the bags the delta carries, and nothing from a delta without them', () => {
      expect(customPersistenceStrategy.persistable({ customOptions: { page: 2 } })).toEqual({
        customOptions: { page: 2 },
      });
      expect(customPersistenceStrategy.persistable({ title: 'T' })).toBeUndefined();
    });
  });

  describe('apply', () => {
    it('deep-merges styleOptions, a plugin-owned navigator key included', () => {
      // A plugin's style keys are opaque, so the update is not checked against the chart's
      // typed `navigator` subtree.
      const pluginStyleOptions: Record<string, unknown> = { navigator: { mode: 'b' } };
      const applied = customPersistenceStrategy.apply(
        customWidget({ styleOptions: { navigator: { enabled: true, mode: 'a' }, color: 'red' } }),
        { styleOptions: pluginStyleOptions },
      );

      expect(applied.styleOptions).toEqual({
        navigator: { enabled: true, mode: 'b' },
        color: 'red',
      });
    });

    it('deep-merges customOptions', () => {
      const applied = customPersistenceStrategy.apply(
        customWidget({ customOptions: { a: { x: 1 }, b: 2 } }),
        { customOptions: { a: { y: 3 } } },
      );

      expect(applied.customOptions).toEqual({ a: { x: 1, y: 3 }, b: 2 });
    });

    it('returns the widget as the same object for an update without plugin fields', () => {
      const widget = customWidget();

      expect(customPersistenceStrategy.apply(widget, { title: 'T' })).toBe(widget);
    });
  });
});
