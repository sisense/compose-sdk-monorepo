/** ElastiCube Manager properties, from `api/globals`. */
export type EcmProps = {
  limitQueryEditorEnabled: boolean;
  listViewEnabled: boolean;
  materializedTableEnable: boolean;
  skipBuildEnabled: boolean;
  buildBehaviorCentralizedEnabled: boolean;
  streamMaxSizeMB: number;
  systemFiscalYear: string;
  alwaysDirectRelations: boolean;
  maxColumnsDirectRelationsConverter: number;
};
