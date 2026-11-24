import { useCallback, useRef, useState } from 'react';

import type { DataSourceInfo } from '@sisense/sdk-data';

import { isNameConflict, NameTakenError, nameTakenMessage } from '../core/name-taken';
import { useDataSourceColumns } from '../hooks/use-data-source-columns';
import { useDataSources } from '../hooks/use-data-sources';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useReturnFocus } from '../hooks/use-return-focus';
import { useSharedFormulas } from '../hooks/use-shared-formulas';
import { useSharedFormulasEnabled } from '../hooks/use-shared-formulas-enabled';
import type { SharedFormulaCreateDialogProps, SharedFormulaDetails } from '../types';
import {
  CREATE_FLOW,
  CREATE_FORMULA_STEP,
  CREATE_SAVE_STEP,
  OpenFormulaEditor,
  StepDialog,
} from './formula-editor';
import {
  type CreateOutputType,
  type DataSourceListState,
  matchesSearch,
  sameSource,
  SharedFormulaSetupStep,
} from './shared-formula-setup-step';
import { SharedFormulasOffStep } from './shared-formulas-off-step';

/**
 * Creates a shared formula, for a page that lists them: one frame, the editor's, large all the way.
 * Three steps, which the title bar lists after New formula — the ones done to go back to, the
 * ones to come quieter: **Setup** asks the type — Measure or Calculated dimension — and the data
 * source; Next opens the editor on that data source, **Formula**, its type beside it; the editor's
 * Next opens **Details**, where the formula gets its name, description and AI context; Save
 * calls `onCreate`, and the dialog closes when it resolves. Back and `Escape` go one level up; from
 * the editor back to Setup they keep the type and the data source but not the formula, so
 * Next opens the editor empty. × closes the dialog from any level, and the focus goes back to what
 * opened it. The data sources load from the instance unless the host passes them; the picked one's
 * columns and shared formulas always load from it. Where the instance has shared formulas off, the
 * dialog says so and offers only Close.
 *
 * @example
 * ```tsx
 * const [creating, setCreating] = useState(false);
 *
 * return creating ? (
 *   <SharedFormulaCreateDialog
 *     onCreate={(details) => api.create(details)}
 *     onClose={() => setCreating(false)}
 *   />
 * ) : null;
 * ```
 * @param props - Component props.
 * @returns The dialog.
 * @sisenseInternal
 */
export function SharedFormulaCreateDialog(props: SharedFormulaCreateDialogProps) {
  const {
    dataSources: hostSources,
    defaultDataSource,
    defaultType = 'measure',
    onCreate,
    onClose,
    catalog,
    inset,
    backdropColor,
    config,
    onExplainFormula,
    onRequestAiFormula,
  } = props;

  const { t } = useEditorTranslation();
  // The flow's steps, as its title bar reads them: done ones to go back to, those to come quieter.
  const setupStep = t('formulaEditor.editor.levels.setup');
  useReturnFocus();
  const off = useSharedFormulasEnabled(config?.sharedFormulas) === false;
  const [level, setLevel] = useState<'setup' | 'formula'>('setup');
  const [outputType, setOutputType] = useState<CreateOutputType>(defaultType);
  const [dataSource, setDataSource] = useState<DataSourceInfo | null>(defaultDataSource ?? null);
  const [query, setQuery] = useState('');

  // × or Escape during Save closes at once, so the save's answer must not close a second time. Each
  // save starts it afresh.
  const closedSinceSave = useRef(false);
  const close = useCallback(() => {
    closedSinceSave.current = true;
    onClose();
  }, [onClose]);
  const created = useCallback(() => {
    if (!closedSinceSave.current) onClose();
  }, [onClose]);

  const instance = useDataSources(!hostSources && !off);
  let list: DataSourceListState;
  if (hostSources) list = { status: 'ready', dataSources: hostSources };
  else if (instance.isError) list = { status: 'failed', retry: instance.retry };
  else if (instance.isLoading) list = { status: 'loading' };
  else list = { status: 'ready', dataSources: instance.dataSources };
  // A default the loaded list does not have (no access, another title) is no pick: Next never goes
  // on with a source the user cannot see.
  const unlisted =
    list.status === 'ready' &&
    dataSource !== null &&
    !list.dataSources.some((source) => sameSource(dataSource, source));

  // Off, the editor's columns and shared formulas load no more, as in Manage.
  const inEditor = !off && level === 'formula' && dataSource ? dataSource : undefined;
  const loaded = useDataSourceColumns(inEditor);
  const shared = useSharedFormulas(inEditor);

  const save = useCallback(
    async (details: SharedFormulaDetails) => {
      if (!dataSource) return;
      closedSinceSave.current = false;
      try {
        await onCreate({ ...details, dataSource, outputType });
      } catch (reason) {
        if (isNameConflict(reason)) {
          throw new NameTakenError(nameTakenMessage(details.name, dataSource.title));
        }
        throw reason;
      }
    },
    [dataSource, outputType, onCreate],
  );

  if (off) {
    return (
      <StepDialog
        title={t(CREATE_FLOW)}
        inset={inset}
        backdropColor={backdropColor}
        onClose={close}
      >
        <SharedFormulasOffStep onClose={close} />
      </StepDialog>
    );
  }

  if (level === 'formula' && dataSource) {
    return (
      <OpenFormulaEditor
        open
        // Large only: a fixed size with no listener has no size button.
        size="large"
        inset={inset}
        backdropColor={backdropColor}
        heading={t(CREATE_FORMULA_STEP)}
        origin={setupStep}
        // The editor unmounts, so the formula, its bindings and filters go: Next starts it over.
        onBack={() => setLevel('setup')}
        loading={loaded.isLoading}
        dataSource={dataSource}
        columns={loaded.columns}
        outputType={outputType}
        catalog={catalog}
        savedFormulas={shared.formulas}
        config={config}
        onExplainFormula={onExplainFormula}
        onRequestAiFormula={onRequestAiFormula}
        onSaveSharedFormula={save}
        onCancel={close}
        createEntry={{ onCreated: created }}
      />
    );
  }

  return (
    <StepDialog
      title={t(CREATE_FLOW)}
      steps={[
        { label: setupStep, current: true },
        { label: t(CREATE_FORMULA_STEP) },
        { label: t(CREATE_SAVE_STEP) },
      ]}
      inset={inset}
      backdropColor={backdropColor}
      onClose={close}
    >
      <SharedFormulaSetupStep
        outputType={outputType}
        onOutputTypeChange={setOutputType}
        list={list}
        query={query}
        onQueryChange={(value) => {
          setQuery(value);
          // A search that hides the picked source unpicks it: Next never goes on with one out of sight.
          if (dataSource && !matchesSearch(dataSource, value)) setDataSource(null);
        }}
        dataSource={unlisted ? null : dataSource}
        onPick={setDataSource}
        onNext={() => setLevel('formula')}
        onCancel={close}
      />
    </StepDialog>
  );
}

SharedFormulaCreateDialog.displayName = 'SharedFormulaCreateDialog';
