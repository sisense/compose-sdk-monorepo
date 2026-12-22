---
title: AI Assistant Quickstart (React)
---

# AI Assistant with React: Quickstart Guide

The AI Assistant is a chat panel in which your users ask questions about their data in natural language, get answers with charts, and work with the dashboard on screen.

This guide shows the basic scenario: an embedded Fusion dashboard and the Assistant side by side, connected so that the Assistant works with that dashboard.

::: warning Beta
The AI Assistant is in beta: its API may change in a minor release.
:::

## Prerequisites

This guide assumes you already have a React project working with Compose SDK. If you don't already have a working project, follow the [Compose SDK Quickstart](../../getting-started/quickstart.md) before continuing here. The additional prerequisites for the AI Assistant are listed below:

- React 18 or 19 (`react` and `react-dom` version `^18.0.0 || ^19.0.0`)
- Sisense Fusion version 2026.4.2 or higher, with Generative AI enabled and an LLM configured per the [Sisense Documentation](https://docs.sisense.com/main/SisenseLinux/genai.htm)
- Your application's URL in the **CORS Allowed Origins** of your Sisense instance, see [Authentication and Security](../../getting-started/authentication-security.md#cross-origin-resource-sharing-cors)
- A user with access to the AI Assistant who can view the dashboard and its data model. For the Assistant to add widgets to the dashboard, the user must be able to edit the dashboard.

## Installation

Install the `@sisense/sdk-assistant` package together with the Compose SDK packages it uses:

```sh
npm i @sisense/sdk-assistant @sisense/sdk-ui @sisense/sdk-data @sisense/sdk-rest-client @sisense/sdk-common
```

The package also needs `react` and `react-dom` version 18 or 19 as peer dependencies.

## Embed the Assistant Next to a Dashboard

Use the [`useBindDashboardByIdWithAssistant`](../../modules/sdk-assistant/generative-ai/function.useBindDashboardByIdWithAssistant.md) hook to connect a [`DashboardById`](../../modules/sdk-ui/fusion-assets/function.DashboardById.md) and the [`Assistant`](../../modules/sdk-assistant/generative-ai/function.Assistant.md) component. Pass the hook the props you would give `DashboardById`, then spread the props it returns into both components.

The hook must be called inside the `SisenseContextProvider` that `DashboardById` uses, so the page is a component of its own:

```ts
import { Assistant, useBindDashboardByIdWithAssistant } from '@sisense/sdk-assistant';
import { DashboardById, SisenseContextProvider } from '@sisense/sdk-ui';

const AnalyticsPage = () => {
  const { dashboardByIdProps, assistantProps, status } = useBindDashboardByIdWithAssistant({
    dashboardOid: 'your-dashboard-oid',
  });

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <DashboardById {...dashboardByIdProps} />
      </div>
      {status !== 'loading' && (
        <div style={{ width: 420 }}>
          <Assistant {...assistantProps} />
        </div>
      )}
    </div>
  );
};

const App = () => (
  <SisenseContextProvider url="<instance url>" token="<api token>">
    <AnalyticsPage />
  </SisenseContextProvider>
);

export default App;
```

## What Your Users Can Do

With the Assistant connected to the dashboard, your users can, within their rights:

- **Ask a question about the dashboard's data.** For example, on a dashboard of the Sample Healthcare data model: "How many divisions are there?"
- **Get an answer as a chart.** For example: "Show admissions by division as a bar chart".
- **Add a widget to the dashboard.** For example: "Add a chart of admissions by month to the dashboard". The Assistant offers this only when the user may edit the dashboard.

When the dashboard changes, the Assistant follows it.

## Availability Status

The hook returns `status`, which tells whether the current user can use the Assistant:

| `status`      | Meaning                                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `loading`     | The app settings are not known yet.                                                                                        |
| `ready`       | The user can use the Assistant.                                                                                            |
| `unavailable` | The user has no AI Assistant access, the Assistant is not enabled, or the Sisense version is older than the package needs. |

Mount the `Assistant` for `unavailable` too, as the example above does: it then shows that the AI Assistant is not available, instead of the chat. You can use `status` to hide your own "Ask AI" button while the Assistant is `unavailable`.

::: tip Note
Render one `Assistant` per page: its state is shared by the whole page.

The Assistant takes its colors and font from the Look and Feel of your Sisense instance. A `ThemeProvider` on your page does not change it.
:::

## Other Ways to Use the Assistant

Beyond the basic scenario, here is a summary of other ways to use the Assistant. See the linked API reference for details.

With the hook, pass the props of `Assistant` (such as `onClose`, `permissions`, `contextItems` and `config`) in the second argument of the hook: it returns them in `assistantProps`.

### Any Layout

The layout is yours: place the Assistant in a side panel, a drawer, a tab or a modal. To show the Assistant's close button, pass `onClose` in the second argument of the hook, for example `{ onClose: () => setIsOpen(false) }`, and hide the Assistant when it is called. See [`AssistantProps`](../../modules/sdk-assistant/interfaces/interface.AssistantProps.md).

### Switch the Dashboard

To bind the Assistant to another dashboard, for example from a dashboard selector on your page, pass the new `dashboardOid` to the hook. The Assistant follows the new dashboard without being remounted.

### The Assistant Without a Dashboard

To offer the Assistant on a page without a dashboard, render [`Assistant`](../../modules/sdk-assistant/generative-ai/function.Assistant.md) inside the `SisenseContextProvider` without the hook:

```ts
<SisenseContextProvider url="<instance url>" token="<api token>">
  <Assistant />
</SisenseContextProvider>
```

### The User's Rights

The hook applies the user's view-only rights on the dashboard: the Assistant offers changes only when the user may make them. To apply your application's own rules instead, pass `permissions` in the second argument of the hook; they win over the derived ones. For example, with `widgetViewOnly: true` the Assistant offers no action that changes the dashboard:

```ts
import type { AssistantPermissions } from '@sisense/sdk-assistant';

const viewOnly: AssistantPermissions = { dashboard: { widgetViewOnly: true } };

// ...

const { dashboardByIdProps, assistantProps, status } = useBindDashboardByIdWithAssistant(
  { dashboardOid: 'your-dashboard-oid' },
  { permissions: viewOnly },
);
```

See [`AssistantPermissions`](../../modules/sdk-assistant/interfaces/interface.AssistantPermissions.md).

### Your Own Context

To let the Assistant see content it cannot read by itself, such as a record shown on your page, pass it as `contextItems`. An active item is shown as a badge above the chat input and sent to the model with the next message. Keep the array stable between renders. See [`AssistantContextItem`](../../modules/sdk-assistant/interfaces/interface.AssistantContextItem.md).

### Events on the Dashboard

To react when the Assistant adds a widget to the dashboard, or when its action on the dashboard does not succeed, pass `onWidgetAdded` or `onActionRejected` in the third argument of the hook. See [`BindDashboardByIdWithAssistantOptions`](../../modules/sdk-assistant/interfaces/interface.BindDashboardByIdWithAssistantOptions.md).

### Configuration

To change how the Assistant behaves, pass `config`. For example, `config: { contextItems: { separators: { enabled: false } } }` hides the labelled line the Assistant draws above a message that refers to other dashboards or widgets than the previous one. See [`AssistantConfig`](../../modules/sdk-assistant/interfaces/interface.AssistantConfig.md).

#### Starter Prompts

Starter prompts are the buttons on the Assistant's welcome screen that start a chat. To add your own, pass `config.starterPrompts`:

```ts
import type { AssistantConfig } from '@sisense/sdk-assistant';

const config: AssistantConfig = {
  starterPrompts: {
    custom: [
      {
        label: 'Admissions by division',
        prompt: 'Show admissions by division as a bar chart',
        icon: 'chart',
      },
      { label: 'Summarize this dashboard', prompt: 'Summarize the main insights of this dashboard' },
    ],
    builtIns: 'last',
    maxVisible: 4,
  },
};

// ...

<Assistant config={config} />;
```

- `custom`: your prompts, in the order shown. `label` is the text of the button and `prompt` is the text sent to the Assistant. `icon` is optional.
- `builtIns`: where the built-in prompts go: after yours (`'last'`, the default), before yours (`'first'`), or not shown (`'none'`).
- `maxVisible`: how many prompts are shown, custom and built-in together, from 1 to 10. The default is 5.

See [`StarterPrompt`](../../modules/sdk-assistant/interfaces/interface.StarterPrompt.md) and [`StarterPromptIcon`](../../modules/sdk-assistant/type-aliases/type-alias.StarterPromptIcon.md).

## Next Steps

To learn more about the Assistant, see the API reference:

- [`Assistant`](../../modules/sdk-assistant/generative-ai/function.Assistant.md)
- [`useBindDashboardByIdWithAssistant`](../../modules/sdk-assistant/generative-ai/function.useBindDashboardByIdWithAssistant.md)
