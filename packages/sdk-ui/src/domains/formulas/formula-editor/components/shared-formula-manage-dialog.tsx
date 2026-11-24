import { useMemo } from 'react';

import { sharedFormulaOutputType } from '../core/shared-formula-reference';
import { useDataSourceColumns } from '../hooks/use-data-source-columns';
import { useReturnFocus } from '../hooks/use-return-focus';
import { useSharedFormulas } from '../hooks/use-shared-formulas';
import { useSharedFormulasEnabled } from '../hooks/use-shared-formulas-enabled';
import type { SharedFormulaDetails, SharedFormulaManageDialogProps } from '../types';
import { OpenFormulaEditor, sameSharedFormula, StepDialog } from './formula-editor';
import { SharedFormulasOffStep } from './shared-formulas-off-step';

/**
 * One shared formula in the formula editor's dialog, opened on its overview — the editor's Manage —
 * as the dialog's first and root level, for a page that lists shared formulas. `access` decides what
 * the user may do there: `view` shows the overview alone; `edit` adds Edit shared formula, Edit
 * details and Edit — the formula, then its details — which come back to the overview, Delete formula,
 * after which the dialog closes, and Duplicate with `onCreate`, which closes it once the copy is
 * saved. It opens large
 * unless `size` says otherwise, with Expand or Collapse only for a host that passes `onSizeChange`,
 * and the formula's name alone in its title bar. The data source's columns load from `dataSource`
 * unless the host passes them. Where the instance has shared formulas off, the dialog says so and
 * offers only Close.
 *
 * @example
 * ```tsx
 * const shared = useSharedFormulas(dataSource);
 * const [open, setOpen] = useState<SharedFormula | null>(null);
 *
 * return open ? (
 *   <SharedFormulaManageDialog
 *     formula={open}
 *     dataSource={dataSource}
 *     access={canEdit ? 'edit' : 'view'}
 *     onUpdate={shared.update}
 *     onDelete={(formula) => shared.remove(formula.oid!)}
 *     onClose={() => setOpen(null)}
 *   />
 * ) : null;
 * ```
 * @param props - Component props.
 * @returns The dialog, or its placeholder while the columns load.
 * @sisenseInternal
 */
export function SharedFormulaManageDialog(props: SharedFormulaManageDialogProps) {
  const {
    formula,
    dataSource,
    access,
    size,
    onSizeChange,
    onClose,
    onUpdate,
    onDelete,
    onCreate,
    catalog,
    inset,
    backdropColor,
    config,
    onExplainFormula,
    onRequestAiFormula,
  } = props;
  useReturnFocus();
  const off = useSharedFormulasEnabled(config?.sharedFormulas) === false;
  const loaded = useDataSourceColumns(dataSource, !off);
  // The host's setting too: off, the list is not asked for.
  const { formulas: savedFormulas, refresh } = useSharedFormulas(off ? undefined : dataSource);
  const canEdit = access === 'edit';

  // The dialog's own list reloads after each save, so its copy of the formula is the current one: a
  // host that keeps the formula it opened with still shows a rename, and the next save keeps it. The
  // dialog reads the formula under management from the list; one the list lacks leads it.
  const listed = savedFormulas.find((other) => sameSharedFormula(other, formula));
  const current = listed ?? formula;
  const formulas = useMemo(
    () => (listed ? savedFormulas : [formula, ...savedFormulas]),
    [listed, formula, savedFormulas],
  );
  // The host saves and reloads its own list; the dialog's list reloads here.
  const update = useMemo(
    () =>
      onUpdate &&
      (async (oid: string, details: SharedFormulaDetails) => {
        await onUpdate(oid, details);
        refresh();
      }),
    [onUpdate, refresh],
  );

  const create = useMemo(
    () =>
      onCreate &&
      (async (details: SharedFormulaDetails) => {
        await onCreate(details);
        refresh();
      }),
    [onCreate, refresh],
  );

  if (off) {
    return (
      <StepDialog
        title={formula.name}
        inset={inset}
        backdropColor={backdropColor}
        onClose={onClose}
      >
        <SharedFormulasOffStep onClose={onClose} />
      </StepDialog>
    );
  }

  return (
    <OpenFormulaEditor
      open
      // A host that fixes the size without listening for changes gets no size button; one that
      // listens without passing `size` lets the dialog switch it, starting large.
      size={onSizeChange ? size : size ?? 'large'}
      defaultSize="large"
      onSizeChange={onSizeChange}
      inset={inset}
      backdropColor={backdropColor}
      heading={current.name}
      // A calculated dimension opens as one: its functions, its check, its columns read raw.
      outputType={sharedFormulaOutputType(current)}
      loading={loaded.isLoading}
      dataSource={dataSource}
      columns={loaded.columns}
      catalog={catalog}
      savedFormulas={formulas}
      config={config}
      onExplainFormula={onExplainFormula}
      onRequestAiFormula={onRequestAiFormula}
      // Without them Manage offers no pencil, no Delete and no Duplicate, and so no footer.
      onUpdateSharedFormula={canEdit ? update : undefined}
      onDeleteSharedFormula={canEdit ? onDelete : undefined}
      onSaveSharedFormula={canEdit ? create : undefined}
      onCancel={onClose}
      manageRoot={current}
    />
  );
}

SharedFormulaManageDialog.displayName = 'SharedFormulaManageDialog';
