import path from 'node:path';
import ts from 'typescript';

import * as facade from './index';

// The public surface of the package. Adding a name is a deliberate change of these lists, made in
// the merge request that adopts it.
const RUNTIME_EXPORTS = ['Assistant', 'useBindDashboardByIdWithAssistant'];

const TYPE_EXPORTS = [
  'ActionRejectedEvent',
  'AddWidgetResult',
  'AssistantAvailabilityStatus',
  'AssistantConfig',
  'AssistantContextItem',
  'AssistantContextKind',
  'AssistantContextSuggestion',
  'AssistantPermissions',
  'AssistantProps',
  'BindDashboardByIdWithAssistantOptions',
  'BindDashboardByIdWithAssistantResult',
  'ChartArtifactConfig',
  'DashboardHostCapabilities',
  'DashboardNavigationCapabilities',
  'DashboardPermissions',
  'HostCapabilities',
  'NavigationResult',
  'OpenDashboardByIdTarget',
  'OpenWidgetByIdTarget',
  'PulseChange',
  'PulseHostCapabilities',
  'StarterPrompt',
  'StarterPromptIcon',
  'WidgetAddedEvent',
  'WidgetHostCapabilities',
];

const packageRoot = path.resolve(__dirname, '..');
const entryPath = path.join(packageRoot, 'src', 'index.ts');

const createEntryProgram = () => {
  const config = ts.getParsedCommandLineOfConfigFile(
    path.join(packageRoot, 'tsconfig.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic(diagnostic) {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
      },
    },
  );
  if (!config) throw new Error('Cannot parse tsconfig.json');
  return ts.createProgram({ rootNames: [entryPath], options: config.options });
};

describe('@sisense/sdk-assistant entry', () => {
  it('exports exactly the listed runtime names', () => {
    expect(Object.keys(facade).sort()).toEqual(RUNTIME_EXPORTS);
  });

  // Type-checking the entry loads the declarations of the implementation package and of sdk-ui. It
  // takes about 1.5 s alone and went past the default 5 s in CI, beside other packages' tests.
  it('exports exactly the listed type names, each resolved in the implementation package', () => {
    const program = createEntryProgram();
    const sourceFile = program.getSourceFile(entryPath);
    if (!sourceFile) throw new Error(`${entryPath} is not part of the program`);

    expect(
      ts
        .getPreEmitDiagnostics(program, sourceFile)
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')),
    ).toEqual([]);

    const checker = program.getTypeChecker();
    const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
    if (!moduleSymbol) throw new Error(`${entryPath} is not a module`);
    const exported = checker.getExportsOfModule(moduleSymbol);

    const typeNames = exported
      .map((symbol) => symbol.getName())
      .filter((name) => !RUNTIME_EXPORTS.includes(name))
      .sort();
    expect(typeNames).toEqual(TYPE_EXPORTS);

    const unresolved = exported
      .filter((symbol) => (symbol.flags & ts.SymbolFlags.Alias) !== 0)
      .filter((symbol) => (checker.getAliasedSymbol(symbol).declarations ?? []).length === 0)
      .map((symbol) => symbol.getName());
    expect(unresolved).toEqual([]);
  }, 30_000);
});
