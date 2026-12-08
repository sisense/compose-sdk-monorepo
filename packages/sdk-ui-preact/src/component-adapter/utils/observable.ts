/**
 * Callback that receives each new value an observable emits.
 */
export type Listener<T> = (newValue: T) => void;

/**
 * Handle returned when a listener subscribes; call `unsubscribe` to stop receiving values.
 */
export interface Subscription {
  unsubscribe: () => void;
}

/**
 * Minimal observable: keeps a set of listeners and passes each notified value to all of them,
 * synchronously and in subscription order. It does not remember values; see `DataObserver` for
 * one that keeps the last value.
 *
 * @typeParam T - Type of the values it emits.
 */
export class Observable<T> {
  private listeners: Set<Listener<T>> = new Set();

  // Subscribe a listener to the observable
  subscribe(listener: Listener<T>): Subscription {
    this.listeners.add(listener);

    // Return a SubscriptionLike object with unsubscribe method
    return {
      unsubscribe: () => this.listeners.delete(listener),
    };
  }

  // Notify all listeners with the new value
  notify(newValue: T) {
    this.listeners.forEach((listener) => listener(newValue));
  }

  destroy(): void {
    this.listeners.clear();
  }
}
