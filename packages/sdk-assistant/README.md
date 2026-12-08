# @sisense/sdk-assistant

This library, which is a part of Sisense Compose SDK, contains the AI Assistant React component:
a chat panel in which users ask questions about their data in natural language, get answers with
charts, and work with the dashboard or widget on screen.

The package is in beta: its API may change in a minor release. Two shapes of the current types
are expected to change: the `host` field of `HostCapabilities`, and the second (options)
parameter of `DashboardHostCapabilities.addWidget`. Do not depend on them.

## Installation

```sh
npm i @sisense/sdk-assistant @sisense/sdk-ui @sisense/sdk-data @sisense/sdk-rest-client @sisense/sdk-common
```

Peer dependencies:

| Package                                                                                   | Version                                                                                                  |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `@sisense/sdk-ui`, `@sisense/sdk-data`, `@sisense/sdk-rest-client`, `@sisense/sdk-common` | `^` of the Compose SDK version released with this package: that version or a later one of the same major |
| `react`, `react-dom`                                                                      | `^18.0.0 \|\| ^19.0.0`                                                                                   |

The package installs Zod 4 itself; when your application also uses a compatible Zod 4, your package
manager can keep one copy for both.

The package is ESM-only.

## Compatibility with Fusion

The Assistant talks to the AI services of your Sisense Fusion instance, so each version of this
package needs a minimum Fusion version:

| `@sisense/sdk-assistant` | `@sisense/sdk-assistant-internal` | Minimum Fusion |
| ------------------------ | --------------------------------- | -------------- |
| not published yet        | `0.45.0-rc.0`                     | `2026.4.2`     |

The package checks the Fusion version when it loads the app settings. On an older Fusion version,
`Assistant` shows that the AI Assistant is not available, with the version it needs and the current
one, instead of the chat, and `useBindDashboardByIdWithAssistant` returns `status: 'unavailable'`,
so you can hide your own "Ask AI" button. The browser console names both versions. When the Fusion
version cannot be read, or the instance runs a develop build of Fusion (its version contains the
word `develop`, for example `0.0.23207-develop`), the Assistant is shown as usual.

A release of this package may use the same `@sisense/sdk-assistant-internal` version as the
previous one. New Assistant capabilities reach this package in the first Compose SDK release after
the Fusion version that contains them is generally available.

## Usage

Render the `Assistant` inside a `SisenseContextProvider`:

```tsx
import { Assistant } from '@sisense/sdk-assistant';
import { SisenseContextProvider } from '@sisense/sdk-ui';

export const App = () => (
  <SisenseContextProvider url="https://your-instance.sisense.com" token="your-api-token">
    <Assistant />
  </SisenseContextProvider>
);
```

What is on screen and what the Assistant may do with it reach it only through its props:
`capabilities` (the dashboard or widget on screen), `permissions` (what the current user may do)
and `contextItems` (other content the Assistant can see). The Assistant follows them as they
change, without being remounted.

To connect the Assistant to a `DashboardById`, call `useBindDashboardByIdWithAssistant` and spread
the props it returns into both components:

```tsx
import { Assistant, useBindDashboardByIdWithAssistant } from '@sisense/sdk-assistant';
import { DashboardById } from '@sisense/sdk-ui';

export const AnalyticsPage = () => {
  const { dashboardByIdProps, assistantProps, status } = useBindDashboardByIdWithAssistant({
    dashboardOid: 'your-dashboard-oid',
  });

  return (
    <>
      <DashboardById {...dashboardByIdProps} />
      {status !== 'loading' && <Assistant {...assistantProps} />}
    </>
  );
};
```

The Assistant can then read the dashboard, add widgets to it and follow its changes, within the
current user's rights.

Render one `Assistant` per page: its state is shared by the whole page.

## Example

[`examples/assistant-demo`](../../examples/assistant-demo) is a runnable application that binds the
Assistant to a `DashboardById` with this hook.

## Global styles

Importing the package adds the Assistant's stylesheet to the page. It is built with Tailwind CSS
(its utilities are `!important`), includes a base style reset, and loads the Poppins and DM Sans
fonts from Google Fonts. These styles apply to the whole page, so check your application's own
styling with the Assistant on the page.
