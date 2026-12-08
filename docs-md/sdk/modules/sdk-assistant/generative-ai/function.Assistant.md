---
title: Assistant
---

# Function Assistant <Badge type="beta" text="Beta" />

> **Assistant**(`props`): `Promise`\< `ReactNode` \> \| `ReactNode`

AI Assistant: a chat panel in which users ask questions about their data in natural language,
get answers with charts, and work with the dashboard or widget on screen.

Render it inside a `SisenseContextProvider`. What is on screen and what the Assistant may do
with it reach the Assistant only through its props (`capabilities`, `permissions` and
`contextItems`), and it follows them as they change, without being remounted.

Render one `Assistant` per page: its state is shared by the whole page.

The Assistant takes its look from the instance's Look and Feel: a Compose SDK `ThemeProvider`
on the host page does not reach inside it. An error while it renders is shown inside the
Assistant and does not reach the host's error boundaries.

Each version of this package needs a minimum Sisense version (see the compatibility table in the
package README). On an older Sisense, the component shows that the AI Assistant is not available
instead of the chat.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `props` | [`AssistantProps`](../interfaces/interface.AssistantProps.md) | Assistant properties. |

## Returns

`Promise`\< `ReactNode` \> \| `ReactNode`

Assistant component.

## Example

```ts
import { SisenseContextProvider } from '@sisense/sdk-ui';
import { Assistant } from '@sisense/sdk-assistant';

export const App = () => (
  <SisenseContextProvider url="https://your-instance.sisense.com" token="your-api-token">
    <Assistant />
  </SisenseContextProvider>
);
```
