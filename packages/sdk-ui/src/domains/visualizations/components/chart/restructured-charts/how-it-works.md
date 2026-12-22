# How Restructured Charts Work

## Overview

The restructured charts architecture is a modular, type-safe approach to implementing chart types in the Compose SDK. It provides a standardized way to add new chart types while maintaining strong TypeScript type safety throughout the entire data flow.

## Core Principles

### 1. **Separation of Concerns**

Each chart type is broken down into four distinct areas:

- **Data Options**: Handling and validation of chart configuration
- **Data Loading & Processing**: Fetching and transforming data
- **Design Options**: Styling and visual configuration
- **Rendering**: The actual chart component

### 2. **Type Safety**

The architecture uses TypeScript generics extensively to ensure type safety from data options through to rendering, eliminating runtime type errors and improving developer experience.

### 3. **Modularity**

Each chart type is self-contained with its own builder that implements the `ChartBuilder` interface, making it easy to add new chart types without modifying existing code.

## Architecture Components

### ChartBuilder Interface

The `ChartBuilder<CT>` interface is the core contract that every chart type must implement:

```typescript
interface ChartBuilder<CT extends SupportedChartType> {
  dataOptions: {
    translateDataOptionsToInternal: (options) => InternalOptions;
    getAttributes: (options) => Attribute[];
    getMeasures: (options) => Measure[];
    isCorrectDataOptions: TypeGuard;
    isCorrectDataOptionsInternal: TypeGuard;
  };
  data: {
    loadData: LoadDataFunction;
    getChartData: (options, dataTable) => ChartData;
  };
  designOptions: {
    translateStyleOptionsToDesignOptions: (style, data) => DesignOptions;
    isCorrectStyleOptions: TypeGuard;
  };
  renderer: {
    ChartRendererComponent: React.Component;
    isCorrectRendererProps: TypeGuard;
  };
}
```

### Where a builder lives

A builder is reached only through the chart body of its chart type, which closes over it. There is
no table of builders and no lookup by chart type on the render path: the definition module of a
chart type builds its body from its manifest and its builder together, in
`domains/widgets/built-in-widgets/<key>/definition.tsx`, and the definition record holds only the
body:

```typescript
export const LineChartBody = asChartBody(line, lineChartBuilder);

export const lineDefinition = defineBuiltInDefinition(line, {
  visualization: { Component: LineChartBody },
}) satisfies WidgetDefinition<LineChartProps>;
```

The record carries no builder because nothing reads one there: it keeps the definition contract
free of `ChartBuilder`, and a reference held on the record would keep the builder in the main chunk
once bodies load lazily.

`asChartBody` keys the builder to the manifest's chart type: the fourteen chart types this
architecture builds must be given their own builder, and the five the legacy renderers draw must
be given none. `domains/widgets/widget-definitions/built-in-definitions.data-options.test.ts` pins
that the chart types whose body is built with a builder are exactly the keys of
`CHART_DATA_OPTIONS`.

### Translating data options for a chart type known at runtime

A reader outside the render path — the query definition, a widget export, the narrative query —
has a chart type and data options and nothing else. It calls `getTranslatedDataOptions`
(`chart/helpers/use-translated-data-options.ts`), which resolves `CHART_DATA_OPTIONS`
(`chart-data-options-map.ts`): the `dataOptions` part of all fourteen builders, by chart type.

That table imports data-options translators and nothing else. They are pure functions over data
options, so it reaches no renderer, no chart body and no widget definition — which is the whole
reason it exists rather than a table of builders. Each of its entries is the very object the
matching builder module holds, which `built-in-definitions.data-options.test.ts` pins by identity,
so the two routes to a chart type's translation cannot drift apart. It is the named exception to
"every built-in in one place": a second by-chart-type table beside the definitions, kept because it
is pure and small. Resolving builders through the definitions instead was measured and rejected:
it cost the `ai` entry 188 KB, because every builder drags its renderer in.

The render path may not import either that table or `getTranslatedDataOptions`: an ESLint guard
rejects the import, with a fixture for every spelling in
`internal-definitions-import-guard.test.ts`. A chart that renders one chart type must not reach
the translators of the other thirteen. On the render path the translation arrives from the chart's
own builder and is applied by `helpers/translate-data-options.ts`, which resolves nothing.

## Integration Flow

The restructured charts integrate seamlessly with the existing chart rendering pipeline:

1. **Builder Hand-off**: the shared chart body is built from a chart type's manifest and builder, and passes that builder to `RegularChart`, which passes it on to every chart helper (`getLoadDataFunction`, `useChartDataPreparation`, `useChartOnReady`, `useTranslatedDataOptions`, `prepareChartDesignOptions`)
2. **Chart Type Detection**: none on the render path — a chart type is built by this architecture exactly when a builder reached it, so each helper branches on the builder it was handed. `isRestructuredChartType` remains for readers that have only a chart type, and is backed by the same fourteen chart types as `CHART_DATA_OPTIONS`
3. **Data Flow**: The builder's methods are used throughout the data pipeline
4. **Rendering**: The builder's renderer component is used to display the chart

## Creating a New Chart Type

### Step 1: Define Types

First, extend the `SupportedChartType` union and create type mappings:

```typescript
// In types.ts
export type SupportedChartType = 'areamap' | 'area' | 'column' | 'bar' | 'line' | 'mynewchart';

// Add type mappings for your chart
export type TypedChartDataOptions<CT> = CT extends 'mynewchart'
  ? MyNewChartDataOptions
  : // ... other mappings
```

### Step 2: Create Chart Builder Structure

Create a directory structure for your chart:

```
mynewchart/
├── types.ts              # Chart-specific types
├── data-options/         # Data options handling
│   └── index.ts
├── data/                 # Data loading and processing
│   └── index.ts
├── design-options/       # Style to design translation
│   └── index.ts
├── renderer/             # Chart component
│   └── index.ts
└── mynewchart-builder.ts # Main builder
```

### Step 3: Implement Data Options

```typescript
// data-options/index.ts
export const dataOptionsTranslators = {
  translateDataOptionsToInternal: (options) => {
    // Convert user-facing options to internal format
  },
  getAttributes: (options) => {
    // Extract dimension attributes
  },
  getMeasures: (options) => {
    // Extract measure attributes
  },
  isCorrectDataOptions: (options): options is MyNewChartDataOptions => {
    // Type guard for data options
  },
  isCorrectDataOptionsInternal: (options): options is MyNewChartDataOptionsInternal => {
    // Type guard for internal options
  },
};
```

### Step 4: Implement Data Processing

```typescript
// data/index.ts
export const dataTranslators = {
  loadData: loadDataBySingleQuery, // default implementation for single query execution, override if your chart has different data loading logic then a single JAQL query
  getChartData: (dataOptions, dataTable) => {
    // Transform data table to chart-specific format
  },
};
```

### Step 5: Implement Design Options

```typescript
// design-options/index.ts
export const designOptionsTranslators = {
  translateStyleOptionsToDesignOptions: (styleOptions, dataOptions) => {
    // Convert style options to design options
  },
  isCorrectStyleOptions: (options): options is MyNewChartStyleOptions => {
    // Type guard for style options
  },
};
```

### Step 6: Create Renderer Component

```typescript
// renderer/index.tsx
export const MyNewChart: React.FC<MyNewChartProps> = (props) => {
  // Implement chart rendering logic
};

export const isMyNewChartProps = (props): props is MyNewChartProps => {
  // Type guard for renderer props
};
```

### Step 7: Assemble the Builder

```typescript
// mynewchart-builder.ts
import { ChartBuilder } from '../types';

export const myNewChartBuilder: ChartBuilder<'mynewchart'> = {
  dataOptions: dataOptionsTranslators,
  data: dataTranslators,
  designOptions: designOptionsTranslators,
  renderer: {
    ChartRendererComponent: MyNewChart,
    isCorrectRendererProps: isMyNewChartProps,
  },
};
```

### Step 8: Build the Chart Type's Body with the Builder

Hand your builder to `asChartBody` in the definition module of your chart type, and nowhere else.
The body closes over it; the definition record holds only the body, as "Where a builder lives"
above explains:

```typescript
// domains/widgets/built-in-widgets/mynewchart/definition.tsx
export const MyNewChartBody = asChartBody(mynewchart, myNewChartBuilder);

export const mynewchartDefinition = defineBuiltInDefinition(mynewchart, {
  visualization: { Component: MyNewChartBody },
}) satisfies WidgetDefinition<MyNewChartProps>;
```

Give the `dataOptions` part its own exported constant (most chart types already have one in
`<type>/data-options/`), use it in the builder, and file the same constant in `CHART_DATA_OPTIONS`
(`chart-data-options-map.ts`) so a runtime reader can translate this chart type's data options
without reaching its renderer. Add the chart type to `RESTRUCTURED_CHART_TYPES`, and add its
builder to the test-local `BUILDERS` in
`domains/widgets/widget-definitions/built-in-definitions.data-options.test.ts`, which pins that the
builder holds the very object the table holds and that the chart types whose body is built with a
builder are exactly the table's keys.

## Best Practices

1. **Type Guards**: Always implement proper type guards for runtime type checking
2. **Error Handling**: Throw descriptive errors when data doesn't match expected format
3. **Reusability**: Look for opportunities to reuse helpers from existing chart implementations
4. **Testing**: Write comprehensive tests for each component of your chart builder
5. **Documentation**: Document the expected data format and options for your chart type

## Highcharts-Based Charts

For charts based on Highcharts, there's additional infrastructure that simplifies the creation of new Highcharts-based chart types. This infrastructure includes specialized builders, renderers, and helpers designed specifically for Highcharts integration.

For detailed information on how to create and work with Highcharts-based charts, see the [Highcharts-Based Charts Guide](./highchart-based-charts/how-it-works.md).

## Benefits

1. **Type Safety**: Compile-time guarantees about data flow
2. **Modularity**: Easy to add new chart types without affecting existing ones
3. **Testability**: Each component can be tested in isolation
4. **Maintainability**: Clear separation of concerns makes debugging easier
5. **Consistency**: Standardized approach across all chart types
