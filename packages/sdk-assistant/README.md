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
| `2.42.0`                 | `0.58.3`                          | `2026.4.2`     |
| `2.43.0`                 | `0.60.0`                          | `2026.4.2`     |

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

## Look and errors

The Assistant takes its colours and font from the Look and Feel of your Sisense instance, and
draws its charts and dashboards with the same theme. A Compose SDK `ThemeProvider` on your page
does not reach inside the Assistant, and the component has no theme property: to change how the
Assistant looks, change the instance's Look and Feel.

An error while the Assistant renders is shown inside the Assistant, in the Compose SDK error box;
it does not reach the error boundaries of your application.

## Global styles

Importing the package adds the Assistant's stylesheet to the page. It is built with Tailwind CSS,
and its rules apply only inside the Assistant and the pop-ups it opens: its base style reset and its
utilities (which are `!important`) do not reach the rest of your page, and it loads no web fonts,
since the Assistant uses the font of your Sisense instance. Outside the Assistant, the stylesheet
only defines CSS custom properties, such as Tailwind's theme variables (`--primary`, `--text-base`)
on `:root`, so check your application if it uses variables with the same names.

Your page's element rules, such as a rule for `button`, do not restyle the Assistant either,
unless they are `!important` or use a selector with three ids or more.
