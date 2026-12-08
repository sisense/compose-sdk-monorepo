import ts from 'typescript';

/**
 * Transpiles generated data-model TypeScript into an ES2015 JavaScript module and emits its
 * matching declaration file.
 *
 * @param tsCode - Source of a single TypeScript module (the generated data model).
 * @returns The transpiled module source as `jsCode` and the `.d.ts` declarations as `typeDefs`.
 */
export function compileTsCode(tsCode: string): { jsCode: string; typeDefs: string } {
  const jsCode = ts.transpileModule(tsCode, { compilerOptions: { module: ts.ModuleKind.ES2015 } });

  return { jsCode: jsCode.outputText, typeDefs: getTypeDefs(tsCode) };
}

function getTypeDefs(tsCode: string): string {
  const options = {
    emitDeclarationOnly: true,
    declaration: true,
  };

  let dts = '';
  const host = ts.createCompilerHost(options);
  host.writeFile = (_, contents) => (dts = contents);
  host.readFile = () => tsCode;

  const program = ts.createProgram([''], options, host);
  program.emit();

  return dts;
}
