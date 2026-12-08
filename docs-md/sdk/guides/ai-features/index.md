---
title: Generative AI
indexTopics:
    - title: Quickstart Guide (React)
      description: Learn how to get started with Generative AI in using React and Compose SDK
      link: ./quickstart
    - title: AI Assistant Quickstart (React)
      description: Learn how to embed the AI Assistant next to a dashboard using React and Compose SDK (Beta)
      link: ./assistant
---

# Generative AI powered by Sisense Intelligence

Compose SDK contains generative AI (GenAI) components and hooks/services that enable the following possibilities:

- **Deliver in-app analytics chat**: Enable business users to uncover data insights easily, by asking questions in a conversational interface using the `<Chatbot />` component. See how to [get started using the chatbot](./quickstart.md#chatbot) in your code.
- **Suggest recommended questions**: Encourage exploration of the data landscape with AI-generated recommended queries, either directly within the chatbot or as a standalone feature using the `useGetQueryRecommendations()` hook in React and Vue, or the `AiService.getQueryRecommendations` in Angular. See how to [get started using query recommendations](./quickstart.md#query-recommendations) in your code.
- **Bring insights to life with data storytelling**: Enhance collaboration and add context to your data with auto-generated, natural language insights using the `<GetNlgInsights />` component (`GetNlgInsightsComponent` in Angular) or the `useGetNlgInsights()` hook (`AiService.getNlgInsights` in Angular). See how to [get started using natural language insights](./quickstart.md#natural-language-generation-nlg-insights) in your code.
- **Embed an AI Assistant next to a dashboard (Beta)**: Let business users ask questions about the dashboard on screen, get answers with charts, and add widgets to the dashboard, using the `<Assistant />` component and the `useBindDashboardByIdWithAssistant()` hook from `@sisense/sdk-assistant` (React). See how to [get started using the AI Assistant](./assistant.md) in your code.

<SectionIndex />

Visit the following API References to learn more about usage and examples:

- Generative for [React](../../modules/sdk-ui/generative-ai/)
- Generative for [Angular](../../modules/sdk-ui-angular/generative-ai/)
- Generative for [Vue](../../modules/sdk-ui-vue/generative-ai/)
- AI Assistant for [React](../../modules/sdk-assistant/generative-ai/)
