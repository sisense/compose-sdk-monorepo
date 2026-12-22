// Mock of DataService class
export class DataServiceMock {
  private listeners: Record<string, Array<(...args: unknown[]) => void>> = {};

  on(eventName: string, callback: (...args: unknown[]) => void) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(callback);
  }

  off(eventName: string, callback: (...args: unknown[]) => void) {
    if (this.listeners[eventName]) {
      this.listeners[eventName] = this.listeners[eventName].filter((cb) => cb !== callback);
    }
  }

  setPluginHandlers() {}

  setGlobalStyles() {}

  destroy() {
    // Mock destroy method
    this.listeners = {};
  }
}
