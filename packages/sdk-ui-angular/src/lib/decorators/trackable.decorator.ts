import type { TrackingEventType } from '@sisense/sdk-tracking';
import { trackProductEvent } from '@sisense/sdk-tracking';

import packageVersion from '../../version';
import { DecoratorsModule } from './decorators.module';

/**
 * Method decorator that reports a usage-tracking event each time the decorated method is called,
 * then runs the original method.
 *
 * @param target - The class prototype that owns the method (unused).
 * @param propertyKey - Name of the method, reported as the tracked method name.
 * @param descriptor - Property descriptor of the method; its `value` is replaced in place.
 * @returns The same descriptor, with its `value` wrapped.
 */
export function Trackable(target: unknown, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;

  descriptor.value = function (...args: unknown[]) {
    track('sdkAngularServiceMethodExecuted', propertyKey);
    return originalMethod.apply(this, args);
  };

  return descriptor;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
type ConstructorOf<T> = { new (...args: any[]): T };

type SubType<Base, Condition> = Pick<
  Base,
  {
    [Key in keyof Base]: Base[Key] extends Condition ? Key : never;
  }[keyof Base]
>;
type MethodsOnly<T> = SubType<T, (...args: never[]) => unknown>;
type MethodsArray<T> = T extends infer C ? (keyof MethodsOnly<C>)[] : [];

/**
 * Class decorator that reports a usage-tracking event each time one of the listed methods of the
 * service is called, then runs the original method.
 *
 * @param trackableMethods - Names of the service methods to track. Each call is reported as
 *   `<ServiceClass>.<method>`.
 * @returns The class decorator. It patches the methods on the class prototype in place and returns
 *   nothing, so the class itself is kept.
 * @internal
 */
export function TrackableService<T>(trackableMethods: MethodsArray<T>) {
  return function (ServiceClass: ConstructorOf<T>): void | ConstructorOf<T> {
    trackableMethods.forEach((methodName) => {
      const original = ServiceClass.prototype[methodName];

      ServiceClass.prototype[methodName] = function (...params: unknown[]) {
        track('sdkAngularServiceMethodExecuted', `${ServiceClass.name}.${methodName}`);
        return original.apply(this, params);
      };
    });
  };
}

/**
 * Sends a usage-tracking event for an SDK method call, once the Sisense app is loaded. Nothing is
 * sent if the app has no HTTP client.
 *
 * @param action - Type of the tracking event.
 * @param methodName - Name of the called method, for example `ThemeService.updateThemeSettings`.
 * @returns A promise that resolves when the event is handed off; it never rejects, as errors are
 *   logged as a warning.
 */
export async function track(action: TrackingEventType, methodName: string) {
  try {
    const app = await DecoratorsModule.sisenseContextService.getApp();

    const trackingEnabled = app.settings?.trackingConfig?.enabled ?? true;

    if (app?.httpClient) {
      const payload = {
        packageName: 'sdk-ui-angular',
        packageVersion,
        methodName,
      };

      void trackProductEvent(action, payload, app.httpClient, !trackingEnabled);
    }
  } catch (e) {
    console.warn('tracking error', e);
  }
}
