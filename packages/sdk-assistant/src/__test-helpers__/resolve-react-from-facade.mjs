// Node module resolution hook for the tests: `react` and `react-dom` (and their subpaths) resolve
// from the facade package for every module, so that the whole tree shares one React.
let reactParentURL;

export function initialize(data) {
  reactParentURL = data.reactParentURL;
}

export function resolve(specifier, context, nextResolve) {
  if (/^react(-dom)?(\/|$)/.test(specifier)) {
    return nextResolve(specifier, { ...context, parentURL: reactParentURL });
  }
  return nextResolve(specifier, context);
}
