import { register } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// One React, as in an application. The implementation package requires React 18.3.1, which the
// facade installs in its own `node_modules`; the workspace `sdk-ui` and the root of the workspace
// keep React 19 for the other packages. The implementation package, `sdk-ui` and their
// dependencies are loaded by Node, not by Vite, so `resolve.alias` and `resolve.dedupe` never
// reach them: `sdk-ui` would call hooks on the second React and every hook would fail. The resolve
// hook below aliases `react` and `react-dom` to the facade's copy for every module, at the level
// where those modules are resolved.
register('./resolve-react-from-facade.mjs', {
  parentURL: pathToFileURL(__filename),
  data: { reactParentURL: pathToFileURL(resolve(__dirname, '../../package.json')).href },
});
