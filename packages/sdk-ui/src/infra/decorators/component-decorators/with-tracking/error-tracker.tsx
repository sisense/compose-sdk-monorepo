import type { ReactNode } from 'react';
import { Component } from 'react';

import type { ErrorEventOptions } from '@sisense/sdk-tracking';

import type { SisenseContextPayload } from '../../../../infra/contexts/sisense-context/sisense-context';
import { SisenseContext } from '../../../../infra/contexts/sisense-context/sisense-context';

type ErrorTrackerProps = {
  children: ReactNode;
  handler: (options: ErrorEventOptions) => Promise<void>;
  componentName: string;
};

/**
 * Error boundary that sends a tracking event for each error its children throw, and rethrows the
 * error. The client application and the handler are read from the current context and props, not
 * at mount: this boundary mounts while the application is still being created. An error caught
 * before the application is available is sent on a later render.
 */
export class ErrorTracker extends Component<ErrorTrackerProps, { error: Error | string | null }> {
  context: SisenseContextPayload;

  postponedErrors: Error[] = [];

  static contextType = SisenseContext;

  componentDidCatch(error: Error) {
    if (this.context.tracking.enabled) {
      if (!this.context.app) {
        this.postponedErrors.push(error);
      } else {
        this.sendErrorTracking(error);
      }
    }
    throw error;
  }

  private sendErrorTracking(error: Error) {
    try {
      this.props.handler({
        packageName: 'sdk-ui',
        packageVersion: __PACKAGE_VERSION__,
        component: this.props.componentName,
        error,
      });
    } catch (trackingSendingError) {
      console.log('Failed to send tracking error event: ', trackingSendingError);
    }
  }

  render(): ReactNode {
    if (this.context.app && this.postponedErrors.length > 0) {
      this.postponedErrors.forEach((error) => this.sendErrorTracking(error));
    }
    this.postponedErrors = [];
    return this.props.children;
  }
}
