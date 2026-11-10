/**
 * Internal API exports of `@sisense/sdk-ui-angular`.
 *
 * Compose SDK-internal helpers the package's other entries import through the package name.
 * They stay here until the package has an internal entry of its own.
 */

export { type CommonWidgetProps } from '../lib/sdk-ui-core-exports';

export {
  createCustomWidgetsContextConnector,
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
} from '../lib/component-wrapper-helpers';

export { TrackableService } from '../lib/decorators';
