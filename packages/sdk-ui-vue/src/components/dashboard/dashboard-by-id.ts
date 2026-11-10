import { DashboardById as DashboardByIdPreact } from '@sisense/sdk-ui-preact';
import type {
  DashboardByIdConfig as DashboardByIdConfigPreact,
  DashboardByIdProps as DashboardByIdPropsPreact,
} from '@sisense/sdk-ui-preact';
import { defineComponent } from 'vue';
import type { PropType } from 'vue';

import { createComponentTranslator } from '../../helpers/component-translator';
import { toPreactDashboardByIdProps } from '../../helpers/dashboard-props-preact-translator';
import { setupHelper, toDeepRaw } from '../../helpers/setup-helper';
import { getCustomWidgetsContext } from '../../providers/custom-widgets-provider';
import { getSisenseContext } from '../../providers/sisense-context-provider/sisense-context';
import { getThemeContext } from '../../providers/theme-provider/theme-context';
import { type DashboardHeaderConfig } from './dashboard-header-config';

/**
 * Configuration for the {@link @sisense/sdk-ui-vue!DashboardById | `DashboardById`} component.
 *
 * @public
 */
export interface DashboardByIdConfig extends Omit<DashboardByIdConfigPreact, 'header'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardConfig.header}
   */
  header?: DashboardHeaderConfig;
}

/**
 * Props of the {@link @sisense/sdk-ui-vue!DashboardById | `DashboardById`} component.
 *
 * @public
 */
export interface DashboardByIdProps extends Omit<DashboardByIdPropsPreact, 'config'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.config}
   */
  config?: DashboardByIdConfig;
}

/**
 * A component used for easily rendering a dashboard by its ID in a Sisense Fusion instance.
 *
 * **Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.
 *
 * @example
 * Here's how you can use the DashboardById component in a Vue application:
 * ```vue
 * <template>
 *    <DashboardById
 *      :dashboardOid="dashboardOid"
 *    />
 * </template>
 *
 * <script setup lang="ts">
 * import { DashboardById } from '@sisense/sdk-ui-vue';
 *
 * const dashboardOid = '6441e728dac1920034bce737';
 * </script>
 * ```
 *
 * To learn more about this and related dashboard components,
 * see [Embedded Dashboards](/guides/sdk/guides/dashboards/index.html).
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const DashboardById = defineComponent({
  props: {
    /**
     * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.dashboardOid}
     */
    dashboardOid: {
      type: String as PropType<DashboardByIdProps['dashboardOid']>,
      required: true,
    },
    /**
     * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.config}
     */
    config: Object as PropType<DashboardByIdProps['config']>,
  },
  setup: (props) => {
    const componentTranslator = createComponentTranslator({
      sisenseContext: getSisenseContext(),
      themeContext: getThemeContext(),
      customWidgetsContext: getCustomWidgetsContext(),
    });
    // a props getter, so the conversion re-runs on every render and prop updates keep flowing
    return setupHelper(DashboardByIdPreact, () =>
      toPreactDashboardByIdProps(toDeepRaw(props), componentTranslator),
    );
  },
});
