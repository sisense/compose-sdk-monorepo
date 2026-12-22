import type { LegacyDesignSettings } from '../../../themes/legacy-design-settings.js';
import type { Brand } from './brand.js';
import type { DeploymentProps } from './deployment-props.js';
import type { EcmProps } from './ecm-props.js';
import type { Features } from './features.js';
import type { Globalization } from './globalization.js';
import type { User } from './user.js';

/**
 * Response of the `api/globals` endpoint: the user, branding, design and deployment settings.
 *
 * @sisenseInternal
 */
export type GlobalsObject = {
  platform: string;
  user: User;
  brand: Brand;
  designSettings: LegacyDesignSettings;
  app: string;
  appData: {
    isDemo: boolean;
  };
  props: DeploymentProps;
  cdnURL: string;
  versionHash: string;
  version: string;
  globalization: Globalization;
  firstday: string;
  isBrandingDisabled: boolean;
  features: Features;
  favicon: string;
  language: string;
  locale: string;
  messages: Record<string, string>;
  env: string;
  proxyurl: string;
  socketUrl: string;
  ecmProps: EcmProps;
};
