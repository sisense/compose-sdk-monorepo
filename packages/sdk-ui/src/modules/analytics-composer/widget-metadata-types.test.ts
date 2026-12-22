// Type-level checks only: each test asserts through `expectTypeOf`, which the rule does not count.

/* eslint-disable vitest/expect-expect */
import { expectTypeOf } from 'vitest';

import type { FusionWidgetType } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetType } from '@/domains/widgets/components/widget/types';
import type { BuiltInWidgetKey, WidgetAbilities } from '@/domains/widgets/widget-identity/types';
import type { WidgetKey } from '@/domains/widgets/widget-identity/widget-key';
import type {
  DataOptionsKey,
  DataOptionsKeyCardinality,
  DataOptionsKeyKind,
} from '@/domains/widgets/widget-metadata/data-options-keys';
import type {
  DataPanelConfig,
  DataPanelInput,
  JsonSchema,
  WidgetMetadata,
} from '@/domains/widgets/widget-metadata/types';
import type * as Root from '@/index';
import type * as SisenseInternal from '@/modules/sisense-internal';
import type { ChartType } from '@/types';

import type * as Composer from './index';
import type * as ComposerNode from './index-node';
import type { AxisValueJSON } from './nlq-v3-translator/shared/data-options/value-shape';

/**
 * Every in-company type that `getWidgetMetadata` and its result reach, by name. An entry that
 * exports the function exports each of them too. TypeScript cannot list the types a type reaches,
 * so the list is written by hand; the shape checks below fail when `WidgetMetadata` or
 * `DataPanelConfig` starts to reach a type the list does not hold.
 *
 * Left out on purpose, because they are public and a declaration cannot be both public and
 * in-company: `DataPanelInput` (`@beta`; a second `@sisenseInternal` tag would drop it from the
 * public docs), `ChartType`, `WidgetType` and the public parts of `FusionWidgetType`. Hosts import
 * them from `@sisense/sdk-ui`.
 */
interface ReachedTypes<
  Metadata,
  Key,
  CustomKey,
  BuiltInKey,
  Abilities,
  Interaction,
  Config,
  Schema,
  Cond,
  ColoringMode,
  ItemCapability,
  Fusion,
  FusionPlugin,
  Narrative,
  Skeleton,
> {
  WidgetMetadata: Metadata;
  WidgetKey: Key;
  CustomWidgetKey: CustomKey;
  BuiltInWidgetKey: BuiltInKey;
  WidgetAbilities: Abilities;
  WidgetInteraction: Interaction;
  DataPanelConfig: Config;
  JsonSchema: Schema;
  Condition: Cond;
  DataPanelColoringMode: ColoringMode;
  DataPanelItemCapability: ItemCapability;
  FusionWidgetType: Fusion;
  FusionPluginWidgetType: FusionPlugin;
  NarrativeWidgetType: Narrative;
  VisualizationSkeletonVariant: Skeleton;
}

type ReachedFromSisenseInternal = ReachedTypes<
  SisenseInternal.WidgetMetadata,
  SisenseInternal.WidgetKey,
  SisenseInternal.CustomWidgetKey,
  SisenseInternal.BuiltInWidgetKey,
  SisenseInternal.WidgetAbilities,
  SisenseInternal.WidgetInteraction,
  SisenseInternal.DataPanelConfig,
  SisenseInternal.JsonSchema,
  SisenseInternal.Condition,
  SisenseInternal.DataPanelColoringMode,
  SisenseInternal.DataPanelItemCapability,
  SisenseInternal.FusionWidgetType,
  SisenseInternal.FusionPluginWidgetType,
  SisenseInternal.NarrativeWidgetType,
  SisenseInternal.VisualizationSkeletonVariant
>;

type ReachedFromComposer = ReachedTypes<
  Composer.WidgetMetadata,
  Composer.WidgetKey,
  Composer.CustomWidgetKey,
  Composer.BuiltInWidgetKey,
  Composer.WidgetAbilities,
  Composer.WidgetInteraction,
  Composer.DataPanelConfig,
  Composer.JsonSchema,
  Composer.Condition,
  Composer.DataPanelColoringMode,
  Composer.DataPanelItemCapability,
  Composer.FusionWidgetType,
  Composer.FusionPluginWidgetType,
  Composer.NarrativeWidgetType,
  Composer.VisualizationSkeletonVariant
>;

type ReachedFromComposerNode = ReachedTypes<
  ComposerNode.WidgetMetadata,
  ComposerNode.WidgetKey,
  ComposerNode.CustomWidgetKey,
  ComposerNode.BuiltInWidgetKey,
  ComposerNode.WidgetAbilities,
  ComposerNode.WidgetInteraction,
  ComposerNode.DataPanelConfig,
  ComposerNode.JsonSchema,
  ComposerNode.Condition,
  ComposerNode.DataPanelColoringMode,
  ComposerNode.DataPanelItemCapability,
  ComposerNode.FusionWidgetType,
  ComposerNode.FusionPluginWidgetType,
  ComposerNode.NarrativeWidgetType,
  ComposerNode.VisualizationSkeletonVariant
>;

type Reached = ReachedFromSisenseInternal;

/** `WidgetMetadata<K>` rebuilt from the exported and the public types only. */
type MetadataFromExports<K extends Reached['WidgetKey']> = {
  readonly key: K;
  readonly displayName: string;
  readonly description?: string;
  readonly widgetType?: Root.WidgetType;
  readonly chartType?: Root.ChartType;
  readonly customWidgetType?: string;
  readonly fusionType?: Reached['FusionWidgetType'];
  readonly fusionTypeAliases?: readonly Reached['FusionWidgetType'][];
  readonly dataPanel?: { readonly config?: Reached['DataPanelConfig'] };
  readonly styleOptions?: { readonly defaults?: object };
  readonly abilities: Reached['WidgetAbilities'];
  readonly loadingSkeleton?: Reached['VisualizationSkeletonVariant'];
};

/** `DataPanelConfig` rebuilt from the exported and the public types only. */
type DataPanelConfigFromExports = {
  readonly inputs?: readonly Root.DataPanelInput[];
  readonly constraints?: readonly { readonly anyOf: readonly string[] }[];
  readonly settings?: Reached['JsonSchema'];
  readonly selection?: readonly string[];
  readonly selectionMode?: 'items' | 'hierarchyLevel' | 'identifyingPath';
};

describe('types reached by getWidgetMetadata', () => {
  it('are exported by every entry that exports getWidgetMetadata', () => {
    expectTypeOf<ReachedFromComposer>().toEqualTypeOf<ReachedFromSisenseInternal>();
    expectTypeOf<ReachedFromComposerNode>().toEqualTypeOf<ReachedFromSisenseInternal>();
    expectTypeOf<Reached['WidgetMetadata']>().toEqualTypeOf<WidgetMetadata>();
    expectTypeOf<Reached['WidgetKey']>().toEqualTypeOf<WidgetKey>();
    expectTypeOf<Reached['BuiltInWidgetKey']>().toEqualTypeOf<BuiltInWidgetKey>();
    expectTypeOf<Reached['WidgetAbilities']>().toEqualTypeOf<WidgetAbilities>();
    expectTypeOf<Reached['FusionWidgetType']>().toEqualTypeOf<FusionWidgetType>();
    expectTypeOf<Reached['JsonSchema']>().toEqualTypeOf<JsonSchema>();
  });

  it('include the result type of getWidgetMetadata from each entry', () => {
    type Result = readonly WidgetMetadata<BuiltInWidgetKey>[];
    expectTypeOf<ReturnType<typeof SisenseInternal.getWidgetMetadata>>().toEqualTypeOf<Result>();
    expectTypeOf<ReturnType<typeof Composer.getWidgetMetadata>>().toEqualTypeOf<Result>();
    expectTypeOf<ReturnType<typeof ComposerNode.getWidgetMetadata>>().toEqualTypeOf<Result>();
  });

  it('reach no other in-company type at the top of the metadata and of its data panel', () => {
    expectTypeOf<WidgetMetadata>().toEqualTypeOf<MetadataFromExports<WidgetKey>>();
    expectTypeOf<WidgetMetadata<BuiltInWidgetKey>>().toEqualTypeOf<
      MetadataFromExports<BuiltInWidgetKey>
    >();
    expectTypeOf<DataPanelConfig>().toEqualTypeOf<DataPanelConfigFromExports>();
  });

  it('export dataOptionsKeysOf and the types it reaches from every metadata entry', () => {
    // A host builds per-key schemas from the projection, so it names the key type and its members.
    expectTypeOf<SisenseInternal.DataOptionsKey>().toEqualTypeOf<DataOptionsKey>();
    expectTypeOf<Composer.DataOptionsKey>().toEqualTypeOf<DataOptionsKey>();
    expectTypeOf<ComposerNode.DataOptionsKey>().toEqualTypeOf<DataOptionsKey>();
    expectTypeOf<SisenseInternal.DataOptionsKeyKind>().toEqualTypeOf<DataOptionsKeyKind>();
    expectTypeOf<Composer.DataOptionsKeyKind>().toEqualTypeOf<DataOptionsKeyKind>();
    expectTypeOf<ComposerNode.DataOptionsKeyKind>().toEqualTypeOf<DataOptionsKeyKind>();
    expectTypeOf<SisenseInternal.DataOptionsKeyCardinality>().toEqualTypeOf<DataOptionsKeyCardinality>();
    expectTypeOf<Composer.DataOptionsKeyCardinality>().toEqualTypeOf<DataOptionsKeyCardinality>();
    expectTypeOf<ComposerNode.DataOptionsKeyCardinality>().toEqualTypeOf<DataOptionsKeyCardinality>();
    expectTypeOf<DataOptionsKey['kind']>().toEqualTypeOf<DataOptionsKeyKind>();
    expectTypeOf<DataOptionsKey['cardinality']>().toEqualTypeOf<DataOptionsKeyCardinality>();

    type Projection = (widget: Reached['WidgetMetadata']) => readonly DataOptionsKey[];
    expectTypeOf<typeof SisenseInternal.dataOptionsKeysOf>().toEqualTypeOf<Projection>();
    expectTypeOf<typeof Composer.dataOptionsKeysOf>().toEqualTypeOf<Projection>();
    expectTypeOf<typeof ComposerNode.dataOptionsKeysOf>().toEqualTypeOf<Projection>();
  });

  it('export the axis value type of isDimensionAxisType wherever the guard is exported', () => {
    // The guard's second parameter is this type, so a caller that cannot name it cannot declare
    // the value it passes.
    expectTypeOf<Composer.AxisValueJSON>().toEqualTypeOf<AxisValueJSON>();
    expectTypeOf<ComposerNode.AxisValueJSON>().toEqualTypeOf<AxisValueJSON>();
    expectTypeOf<
      Parameters<typeof Composer.isDimensionAxisType>[1]
    >().toEqualTypeOf<Composer.AxisValueJSON>();
    expectTypeOf<
      Parameters<typeof ComposerNode.isDimensionAxisType>[1]
    >().toEqualTypeOf<ComposerNode.AxisValueJSON>();
  });

  it('leave the public types to the root entry', () => {
    expectTypeOf<Root.DataPanelInput>().toEqualTypeOf<DataPanelInput>();
    expectTypeOf<Root.ChartType>().toEqualTypeOf<ChartType>();
    expectTypeOf<Root.WidgetType>().toEqualTypeOf<WidgetType>();
  });
});
