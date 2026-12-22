/** @vitest-environment jsdom */
import type { Type } from '@angular/core';
import type { CustomWidgetComponentProps } from '@sisense/sdk-ui-preact';
import { createElement } from '@sisense/sdk-ui-preact/internal';
import type { ExternalComponentAdapterElementProps } from '@sisense/sdk-ui-preact/internal';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AngularComponentAdapter } from './angular-component-adapter';
import { ComponentTranslator } from './component-translator.service';
import { CustomWidgetsService } from './custom-widgets.service';
import type { DynamicRenderer } from './dynamic-renderer.service';

// Mock the Preact dependencies
vi.mock('@sisense/sdk-ui-preact/internal', async () => {
  const actual = await vi.importActual('@sisense/sdk-ui-preact/internal');
  return {
    ...actual,
    createElement: vi.fn(),
  };
});

// Mock the AngularComponentAdapter
vi.mock('./angular-component-adapter');

const createElementMock = createElement as Mock;

// Test component classes (partial implementation for testing)
class TestCustomWidget {
  dataOptions: CustomWidgetComponentProps['dataOptions'];

  filters?: CustomWidgetComponentProps['filters'];
}

class AnotherCustomWidget {
  dataOptions: CustomWidgetComponentProps['dataOptions'];

  filters?: CustomWidgetComponentProps['filters'];
}

/** Returns `value`, failing the test when it is missing. */
function defined<T>(value: T | null | undefined, what: string): T {
  if (value == null) throw new Error(`${what} is missing`);
  return value;
}

describe('CustomWidgetsService', () => {
  let service: CustomWidgetsService;
  let dynamicRendererMock: DynamicRenderer;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create mock dynamic renderer
    dynamicRendererMock = {
      renderComponent: vi.fn(),
    } as unknown as DynamicRenderer;

    // Create service instance
    service = new CustomWidgetsService(new ComponentTranslator(dynamicRendererMock));
  });

  describe('constructor', () => {
    it('should initialize with customWidgetsMap$ BehaviorSubject', () => {
      expect(service.customWidgetsMap$).toBeDefined();
      expect(service.customWidgetsMap$.value).toBeInstanceOf(Map);
    });

    it('should initialize with TabberButtonsWidget pre-registered', () => {
      const initialMap = service.customWidgetsMap$.value;

      expect(initialMap.has('tabber-buttons')).toBe(true);
      expect(initialMap.get('tabber-buttons')).toBeDefined();
    });

    it('should have only one widget registered initially', () => {
      const initialMap = service.customWidgetsMap$.value;

      expect(initialMap.size).toBe(1);
    });
  });

  describe('registerCustomWidget', () => {
    it('should register a new custom widget', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.customWidgetsMap$.value.has(widgetType)).toBe(true);
      expect(service.customWidgetsMap$.value.size).toBe(2); // tabber-buttons + test-widget
    });

    it('should not register duplicate widget types', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);
      const mapAfterFirst = service.customWidgetsMap$.value;
      const firstSize = mapAfterFirst.size;

      // Try to register again
      service.registerCustomWidget(widgetType, widgetComponent);
      const mapAfterSecond = service.customWidgetsMap$.value;

      expect(mapAfterSecond.size).toBe(firstSize);
      expect(mapAfterFirst).toBe(mapAfterSecond); // Same map instance
    });

    it('should emit new map value after registration', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      const emitSpy = vi.fn();
      service.customWidgetsMap$.subscribe(emitSpy);

      // Clear initial emission
      emitSpy.mockClear();

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(emitSpy).toHaveBeenCalledTimes(1);
      expect(emitSpy).toHaveBeenCalledWith(expect.any(Map));
    });

    it('should register multiple different widget types', () => {
      const widgetType1 = 'widget-1';
      const widgetType2 = 'widget-2';
      const widgetComponent1 = TestCustomWidget as Type<CustomWidgetComponentProps>;
      const widgetComponent2 = AnotherCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType1, widgetComponent1);
      service.registerCustomWidget(widgetType2, widgetComponent2);

      expect(service.customWidgetsMap$.value.has(widgetType1)).toBe(true);
      expect(service.customWidgetsMap$.value.has(widgetType2)).toBe(true);
      expect(service.customWidgetsMap$.value.size).toBe(3); // tabber-buttons + 2 custom
    });

    it('should create wrapper component that uses ExternalComponentAdapterElement', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      // Call the wrapper component
      const testProps: CustomWidgetComponentProps = {
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(testProps);

      // Verify createElement was called with correct arguments
      expect(createElementMock).toHaveBeenCalledTimes(1);
      expect(createElementMock).toHaveBeenCalledWith(
        expect.anything(), // ExternalComponentAdapterElement
        expect.objectContaining({
          adapterFactory: expect.any(Function),
          componentProps: testProps,
        }),
      );
    });

    it('should create adapter factory that returns AngularComponentAdapter', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      const testProps: CustomWidgetComponentProps = {
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(testProps);

      // Extract the adapter factory from createElement call
      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<CustomWidgetComponentProps>;

      // Call the adapter factory
      const adapter = adapterElementProps.adapterFactory();

      expect(adapter).toBeInstanceOf(AngularComponentAdapter);
    });

    it('should pass correct component props through wrapper', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      const testProps: CustomWidgetComponentProps = {
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(testProps);

      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<CustomWidgetComponentProps>;

      expect(adapterElementProps.componentProps).toBe(testProps);
    });

    it('should create new adapter instance for each factory call', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      defined(registeredComponent, 'registered widget')({ dataOptions: {}, filters: [] });

      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<CustomWidgetComponentProps>;

      const adapter1 = adapterElementProps.adapterFactory();
      const adapter2 = adapterElementProps.adapterFactory();

      expect(adapter1).not.toBe(adapter2);
      expect(adapter1).toBeInstanceOf(AngularComponentAdapter);
      expect(adapter2).toBeInstanceOf(AngularComponentAdapter);
    });

    it('should pass dynamic renderer to adapter', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      defined(registeredComponent, 'registered widget')({ dataOptions: {}, filters: [] });

      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<CustomWidgetComponentProps>;

      adapterElementProps.adapterFactory();

      // Verify AngularComponentAdapter was constructed with correct arguments
      expect(AngularComponentAdapter).toHaveBeenCalledWith(dynamicRendererMock, widgetComponent);
    });

    it('should handle registration with generic type parameter', () => {
      interface CustomProps extends CustomWidgetComponentProps {
        customField: string;
      }

      class CustomTypedWidget {
        customField!: string;

        dataOptions: CustomWidgetComponentProps['dataOptions'];

        filters?: CustomWidgetComponentProps['filters'];
      }

      const widgetType = 'typed-widget';
      const widgetComponent = CustomTypedWidget as Type<CustomProps>;

      service.registerCustomWidget<CustomProps>(widgetType, widgetComponent);

      expect(service.customWidgetsMap$.value.has(widgetType)).toBe(true);

      const registeredComponent = service.customWidgetsMap$.value.get(widgetType);
      expect(registeredComponent).toBeDefined();

      const props: CustomProps = {
        customField: 'test',
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(props);

      expect(createElementMock).toHaveBeenCalled();
    });
  });

  describe('unregisterCustomWidget', () => {
    it('should remove a registered custom widget and emit', () => {
      const widgetType = 'unregister-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);
      expect(service.customWidgetsMap$.value.size).toBe(2);

      const emitSpy = vi.fn();
      service.customWidgetsMap$.subscribe(emitSpy);
      emitSpy.mockClear();

      service.unregisterCustomWidget(widgetType);

      expect(service.hasCustomWidget(widgetType)).toBe(false);
      expect(service.customWidgetsMap$.value.size).toBe(1);
      expect(emitSpy).toHaveBeenCalledTimes(1);
    });

    it('should not throw and should not emit when unregistering unknown type', () => {
      const emitSpy = vi.fn();
      service.customWidgetsMap$.subscribe(emitSpy);
      emitSpy.mockClear();

      expect(() => service.unregisterCustomWidget('never-registered')).not.toThrow();
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it('should allow registering again after unregister', () => {
      const widgetType = 're-register-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);
      service.unregisterCustomWidget(widgetType);
      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.hasCustomWidget(widgetType)).toBe(true);
      expect(service.customWidgetsMap$.value.get(widgetType)).toBeDefined();
    });
  });

  describe('hasCustomWidget', () => {
    it('should return true for registered widget', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.hasCustomWidget(widgetType)).toBe(true);
    });

    it('should return false for unregistered widget', () => {
      expect(service.hasCustomWidget('non-existent-widget')).toBe(false);
    });

    it('should return true for pre-registered TabberButtonsWidget', () => {
      expect(service.hasCustomWidget('tabber-buttons')).toBe(true);
    });

    it('should return false after checking multiple non-existent widgets', () => {
      expect(service.hasCustomWidget('widget-1')).toBe(false);
      expect(service.hasCustomWidget('widget-2')).toBe(false);
      expect(service.hasCustomWidget('widget-3')).toBe(false);
    });

    it('should return correct status after multiple registrations', () => {
      const widgetType1 = 'widget-1';
      const widgetType2 = 'widget-2';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      expect(service.hasCustomWidget(widgetType1)).toBe(false);

      service.registerCustomWidget(widgetType1, widgetComponent);
      expect(service.hasCustomWidget(widgetType1)).toBe(true);
      expect(service.hasCustomWidget(widgetType2)).toBe(false);

      service.registerCustomWidget(widgetType2, widgetComponent);
      expect(service.hasCustomWidget(widgetType1)).toBe(true);
      expect(service.hasCustomWidget(widgetType2)).toBe(true);
    });

    it('should handle empty string widget type', () => {
      expect(service.hasCustomWidget('')).toBe(false);
    });

    it('should handle special characters in widget type', () => {
      const widgetType = 'widget-with-special_chars.123';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.hasCustomWidget(widgetType)).toBe(true);
    });

    it('should be case-sensitive', () => {
      const widgetType = 'TestWidget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.hasCustomWidget(widgetType)).toBe(true);
      expect(service.hasCustomWidget('testwidget')).toBe(false);
      expect(service.hasCustomWidget('TESTWIDGET')).toBe(false);
    });
  });

  describe('customWidgetsMap$ observable', () => {
    it('should emit current map to new subscribers', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const subscriber = vi.fn();
      service.customWidgetsMap$.subscribe(subscriber);

      expect(subscriber).toHaveBeenCalledWith(service.customWidgetsMap$.value);
      expect(subscriber.mock.calls[0][0].has(widgetType)).toBe(true);
    });

    it('should emit updates when new widgets are registered', () => {
      const emissions: CustomWidgetsService['customWidgetsMap$']['value'][] = [];
      service.customWidgetsMap$.subscribe((map) => emissions.push(map));

      const initialEmissions = emissions.length;

      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;
      service.registerCustomWidget('widget-1', widgetComponent);

      expect(emissions.length).toBe(initialEmissions + 1);
      expect(emissions[emissions.length - 1].has('widget-1')).toBe(true);
    });

    it('should not emit when trying to register duplicate widget', () => {
      const widgetType = 'test-widget';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      const emissions: CustomWidgetsService['customWidgetsMap$']['value'][] = [];
      service.customWidgetsMap$.subscribe((map) => emissions.push(map));

      const initialEmissions = emissions.length;

      // Try to register duplicate
      service.registerCustomWidget(widgetType, widgetComponent);

      // Should only have initial emission, no new emission
      expect(emissions.length).toBe(initialEmissions);
    });

    it('should emit a new map on each change, leaving the previous one untouched', () => {
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      const mapBefore = service.customWidgetsMap$.value;
      service.registerCustomWidget('widget-1', widgetComponent);
      const mapAfterRegister = service.customWidgetsMap$.value;
      service.unregisterCustomWidget('widget-1');
      const mapAfterUnregister = service.customWidgetsMap$.value;

      // A new map per change: the provider adapter reconciles the registry on a map change only.
      expect(mapAfterRegister).not.toBe(mapBefore);
      expect(mapBefore.has('widget-1')).toBe(false);
      expect(mapAfterUnregister).not.toBe(mapAfterRegister);
      expect(mapAfterRegister.has('widget-1')).toBe(true);
      expect(mapAfterUnregister.has('widget-1')).toBe(false);
    });
  });

  describe('integration scenarios', () => {
    it('should support registering and checking multiple widgets in sequence', () => {
      const widgets = [
        { type: 'chart-widget', component: TestCustomWidget },
        { type: 'table-widget', component: AnotherCustomWidget },
        { type: 'custom-widget', component: TestCustomWidget },
      ];

      widgets.forEach(({ type, component }) => {
        service.registerCustomWidget(type, component);
      });

      widgets.forEach(({ type }) => {
        expect(service.hasCustomWidget(type)).toBe(true);
      });

      expect(service.customWidgetsMap$.value.size).toBe(4); // 3 custom + tabber-buttons
    });

    it('should properly wrap widgets with different prop types', () => {
      interface ExtendedProps extends CustomWidgetComponentProps {
        customProp: string;
        onCustomEvent?: () => void;
      }

      class ExtendedWidget {
        customProp!: string;

        onCustomEvent?: () => void;

        dataOptions: CustomWidgetComponentProps['dataOptions'];

        filters?: CustomWidgetComponentProps['filters'];
      }

      service.registerCustomWidget<ExtendedProps>('extended-widget', ExtendedWidget);

      const registeredComponent = service.customWidgetsMap$.value.get('extended-widget');
      expect(registeredComponent).toBeDefined();

      const props: ExtendedProps = {
        customProp: 'test',
        onCustomEvent: vi.fn(),
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(props);

      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<ExtendedProps>;

      expect(adapterElementProps.componentProps).toEqual(props);
    });

    it('should handle rapid sequential registrations', () => {
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      for (let i = 0; i < 10; i++) {
        service.registerCustomWidget(`widget-${i}`, widgetComponent);
      }

      expect(service.customWidgetsMap$.value.size).toBe(11); // 10 custom + tabber-buttons

      for (let i = 0; i < 10; i++) {
        expect(service.hasCustomWidget(`widget-${i}`)).toBe(true);
      }
    });

    it('should maintain service state across multiple operations', () => {
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      // Register
      service.registerCustomWidget('widget-1', widgetComponent);
      expect(service.hasCustomWidget('widget-1')).toBe(true);

      // Try duplicate
      service.registerCustomWidget('widget-1', widgetComponent);
      expect(service.customWidgetsMap$.value.size).toBe(2);

      // Register another
      service.registerCustomWidget('widget-2', widgetComponent);
      expect(service.hasCustomWidget('widget-2')).toBe(true);
      expect(service.customWidgetsMap$.value.size).toBe(3);

      // Check non-existent
      expect(service.hasCustomWidget('widget-3')).toBe(false);

      // Verify all registered widgets are still present
      expect(service.hasCustomWidget('tabber-buttons')).toBe(true);
      expect(service.hasCustomWidget('widget-1')).toBe(true);
      expect(service.hasCustomWidget('widget-2')).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle widget registration with minimal props', () => {
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget('minimal-widget', widgetComponent);
      const registeredComponent = service.customWidgetsMap$.value.get('minimal-widget');
      expect(registeredComponent).toBeDefined();

      defined(registeredComponent, 'registered widget')({});

      expect(createElementMock).toHaveBeenCalled();
    });

    it('should handle widget type with Unicode characters', () => {
      const widgetType = 'widget-测试-🎨';
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget(widgetType, widgetComponent);

      expect(service.hasCustomWidget(widgetType)).toBe(true);
    });

    it('should not throw when accessing map directly', () => {
      const widgetComponent = TestCustomWidget as Type<CustomWidgetComponentProps>;

      service.registerCustomWidget('test-widget', widgetComponent);

      expect(() => {
        const map = service.customWidgetsMap$.value;
        map.forEach((component, key) => {
          expect(key).toBeDefined();
          expect(component).toBeDefined();
        });
      }).not.toThrow();
    });

    it('should handle widgets with complex prop structures', () => {
      interface ComplexProps extends CustomWidgetComponentProps {
        nested: {
          deep: {
            value: number;
          };
        };
        array: string[];
        callback: (data: unknown) => void;
      }

      class ComplexWidget {
        nested!: { deep: { value: number } };

        array!: string[];

        callback!: (data: unknown) => void;

        dataOptions: CustomWidgetComponentProps['dataOptions'];

        filters?: CustomWidgetComponentProps['filters'];
      }

      service.registerCustomWidget<ComplexProps>('complex-widget', ComplexWidget);

      const registeredComponent = service.customWidgetsMap$.value.get('complex-widget');
      const complexProps: ComplexProps = {
        nested: { deep: { value: 42 } },
        array: ['a', 'b', 'c'],
        callback: vi.fn(),
        dataOptions: {},
        filters: [],
      };

      defined(registeredComponent, 'registered widget')(complexProps);

      const createElementCall = createElementMock.mock.calls[0];
      const adapterElementProps =
        createElementCall[1] as ExternalComponentAdapterElementProps<ComplexProps>;

      expect(adapterElementProps.componentProps).toEqual(complexProps);
    });
  });
});
