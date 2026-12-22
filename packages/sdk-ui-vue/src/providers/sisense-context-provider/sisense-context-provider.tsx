import type { SisenseContextProviderProps as SisenseContextProviderPropsPreact } from '@sisense/sdk-ui-preact';
import {
  type ClientApplication,
  createClientApplication,
  type CustomSisenseContext,
} from '@sisense/sdk-ui-preact/internal';
import { computed, defineComponent, provide, shallowRef, watch } from 'vue';
import type { PropType } from 'vue';

import { ThemeProvider } from '../theme-provider';
import { defaultSisenseContext, pluginsContextKey, sisenseContextKey } from './sisense-context';

/**
 * Configurations and authentication for Sisense Context.
 *
 * Use one of the following to authenticate:
 *
 * - {@link @sisense/sdk-ui-vue!SisenseContextProviderProps.ssoEnabled | `ssoEnabled`}
 * - {@link @sisense/sdk-ui-vue!SisenseContextProviderProps.token | `token`}
 * - {@link @sisense/sdk-ui-vue!SisenseContextProviderProps.wat | `wat`}
 *
 * @public
 */
export interface SisenseContextProviderProps
  extends Omit<SisenseContextProviderPropsPreact, 'modules' | 'client'> {}

/**
 * Sisense Context Provider Component allowing you to connect to
 * a Sisense instance and provide that context
 * to all Compose SDK components in your application.
 *
 * @example
 * Here's how to use the `SisenseContextProvider` component to wrap your Sisense-enabled application:
 * Add SisenseContextProvider to the main component of your app as below and then wrap
 * other SDK components inside this component.
 * ```vue
 * <template>
 *   <SisenseContextProvider
 *     :url="sisenseUrl"
 *     :defaultDataSource="defaultDataSource"
 *     :ssoEnabled="true"
 *     :token="authToken"
 *     :wat="watToken"
 *     :appConfig="appConfigurations"
 *   >
 *     <!-- Your application components here -->
 *   </SisenseContextProvider>
 * </template>
 *
 * <script>
 * import { ref } from 'vue';
 * import SisenseContextProvider from './SisenseContextProvider.vue';
 *
 * export default {
 *   components: { SisenseContextProvider },
 *   setup() {
 *     const sisenseUrl = ref('https://your-sisense-instance.com');
 *     const defaultDataSource = ref('default_datasource_id');
 *     const authToken = ref('your_auth_token');
 *     const watToken = ref('your_wat_token');
 *     const appConfigurations = ref({});
 *
 *     return { sisenseUrl, defaultDataSource, authToken, watToken, appConfigurations };
 *   }
 * };
 * </script>
 * ```
 *
 * @param props - Sisense context provider props
 * @returns A Sisense Context Provider Component
 * @group Contexts
 * @public
 */
export const SisenseContextProvider = defineComponent({
  props: {
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.defaultDataSource}
     *
     * @category Sisense App
     */
    defaultDataSource: [String, Object] as PropType<
      SisenseContextProviderProps['defaultDataSource']
    >,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.url}
     *
     * @category Sisense App
     */
    url: {
      type: String as PropType<SisenseContextProviderProps['url']>,
      required: true,
    },
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.ssoEnabled}
     *
     * @category Sisense Authentication
     */
    ssoEnabled: Boolean as PropType<SisenseContextProviderProps['ssoEnabled']>,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.enableSilentPreAuth}
     *
     * @category Sisense Authentication
     */
    enableSilentPreAuth: {
      type: Boolean as PropType<SisenseContextProviderProps['enableSilentPreAuth']>,
      default: false,
    },
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.token}
     *
     * @category Sisense Authentication
     */
    token: String as PropType<SisenseContextProviderProps['token']>,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.wat}
     *
     * @category Sisense Authentication
     */
    wat: String as PropType<SisenseContextProviderProps['wat']>,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.appConfig}
     *
     * @category Sisense App
     */
    appConfig: Object as PropType<SisenseContextProviderProps['appConfig']>,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.plugins}
     *
     * @category Sisense App
     * @internal
     */
    plugins: {
      type: Array as PropType<SisenseContextProviderProps['plugins']>,
      default: () => [],
    },
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.ssoMaxAuthRedirectAttempts}
     *
     * @category Sisense Authentication
     * @alpha
     */
    ssoMaxAuthRedirectAttempts: Number as PropType<
      SisenseContextProviderProps['ssoMaxAuthRedirectAttempts']
    >,
    /**
     * {@inheritDoc @sisense/sdk-ui!SisenseContextProviderProps.ssoRedirectAttemptsTtlMs}
     *
     * @category Sisense Authentication
     * @alpha
     */
    ssoRedirectAttemptsTtlMs: Number as PropType<
      SisenseContextProviderProps['ssoRedirectAttemptsTtlMs']
    >,
    /**
     * How pivot tables load their data from the Sisense instance: `'websocket'` (the default) or
     * `'http'`, with the same authentication and headers as the other requests, for an application
     * that cannot open a WebSocket to the instance. The Sisense instance must serve the pivot query
     * endpoint (`api/v1/pivot2/query`).
     *
     * @example
     * ```vue
     * <SisenseContextProvider :url="sisenseUrl" :token="token" pivot-query-transport="http">
     *   <PivotTable v-bind="pivotTableProps" />
     * </SisenseContextProvider>
     * ```
     * @category Sisense App
     * @alpha
     */
    pivotQueryTransport: String as PropType<SisenseContextProviderProps['pivotQueryTransport']>,
    /**
     * @internal
     */
    showRuntimeErrors: {
      type: Boolean as PropType<SisenseContextProviderProps['showRuntimeErrors']>,
      default: defaultSisenseContext.errorBoundary.showErrorBox,
    },
  },

  setup(props, { slots }) {
    const app = shallowRef<ClientApplication>();

    // Recreates the app when the connection changes, as the React provider does; the old app stays until the new one is ready.
    watch(
      () => [
        props.url,
        props.token,
        props.wat,
        props.ssoEnabled,
        props.defaultDataSource,
        props.appConfig,
        props.enableSilentPreAuth,
        props.ssoMaxAuthRedirectAttempts,
        props.ssoRedirectAttemptsTtlMs,
        props.pivotQueryTransport,
      ],
      (_, __, onCleanup) => {
        let ignore = false;
        onCleanup(() => {
          ignore = true;
        });
        // A `null` token is still being fetched, so wait for it instead of failing.
        if (props.token === null || props.wat === null) return;
        createClientApplication({ ...props, packageName: 'sdk-ui-vue' })
          .then((newApp) => {
            if (!ignore) app.value = newApp;
          })
          .catch((error: unknown) => {
            if (!ignore) console.error('Failed to create the Sisense app', error);
            else console.debug('Ignoring a failed Sisense app creation that was superseded', error);
          });
      },
      { immediate: true },
    );

    const context = computed<CustomSisenseContext>(() => ({
      ...defaultSisenseContext,
      isInitialized: true,
      app: app.value,
      loadingIndicatorConfig: props.appConfig?.loadingIndicatorConfig,
      errorBoundary: {
        showErrorBox: props.showRuntimeErrors ?? true,
      },
      tracking: {
        ...defaultSisenseContext.tracking,
        enabled: props.appConfig?.trackingConfig?.enabled ?? true,
      },
    }));

    provide(sisenseContextKey, context);
    const pluginsRef = computed(() => props.plugins ?? []);
    provide(pluginsContextKey, pluginsRef);

    return () => {
      return (
        <ThemeProvider theme={context.value.app?.settings.serverThemeSettings}>
          {slots.default?.()}
        </ThemeProvider>
      );
    };
  },
});
