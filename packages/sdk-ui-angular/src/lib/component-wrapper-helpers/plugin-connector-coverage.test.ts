import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

/**
 * Every widget family host with a body — the chart, pivot and custom hosts, and so every
 * component that renders one of them — resolves its body in the widget definition registry. The
 * registry is mounted by the plugin context provider, which this package attaches through
 * `createPluginContextConnector`. A component that mounts a preact component without it would
 * render an unsupported widget box instead of the widget.
 *
 * This checks every mount site in the package, not a fixed list, so a component added without the
 * connector fails here. A mount site that renders no widget host is listed as an exception below,
 * with the reason; a stale exception fails too.
 */
const SRC_DIR = resolve(__dirname, '../..');

/** Mount sites that legitimately attach no plugin connector, by source path, with the reason. */
const EXCEPTIONS: Readonly<Record<string, string>> = {
  'lib/components/filters/filters-panel.component.ts':
    'renders the filters panel, which contains no widget body host',
};

/** Every non-test TypeScript source file of the package, as repo-relative paths. */
const sourceFiles = (dir: string): string[] =>
  // The paths are this package's own source tree, walked from a constant root; no input reaches it.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (!entry.name.endsWith('.ts') || entry.name.includes('.test.')) return [];
    return [path];
  });

/** The name a call expression calls, for a plain identifier or a member access. */
const calleeName = (call: ts.CallExpression): string | undefined => {
  if (ts.isIdentifier(call.expression)) return call.expression.text;
  if (ts.isPropertyAccessExpression(call.expression)) return call.expression.name.text;
  return undefined;
};

/** Whether a subtree contains a call of the named function. */
const calls = (node: ts.Node, name: string): boolean => {
  let found = false;
  const visit = (child: ts.Node): void => {
    if (found) return;
    if (ts.isCallExpression(child) && calleeName(child) === name) {
      found = true;
      return;
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
};

/** One place a source mounts a preact component through a `ComponentAdapter`. */
interface MountSite {
  readonly attachesPluginConnector: boolean;
}

/**
 * Every `new ComponentAdapter(...)` in a source, with whether its connector list attaches the
 * plugin connector.
 *
 * The source is parsed, not searched. Searching its text can be defeated by things a reviewer
 * would not notice: a commented-out connector still reads as attached, an unbalanced bracket
 * inside a string literal throws bracket counting off, and a space or a type argument before the
 * parenthesis hides the call. None of those exist in a syntax tree: a comment is no node, a
 * string literal is one node, and a call is the same node however it is spelled.
 *
 * @param source - The TypeScript source text to scan.
 * @returns One entry per mount site, in source order.
 */
const mountSitesIn = (source: string): MountSite[] => {
  const file = ts.createSourceFile('scan.ts', source, ts.ScriptTarget.Latest, true);
  const sites: MountSite[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'ComponentAdapter'
    ) {
      const connectors = node.arguments?.[1];
      sites.push({
        attachesPluginConnector:
          connectors !== undefined && calls(connectors, 'createPluginContextConnector'),
      });
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(file, visit);
  return sites;
};

describe('the mount-site scan', () => {
  it('finds a constructor call written with a space or with type arguments', () => {
    expect(
      mountSitesIn('new ComponentAdapter (Preact, [createPluginContextConnector(s)]);'),
    ).toHaveLength(1);
    expect(
      mountSitesIn('new ComponentAdapter<typeof P>(P, [createPluginContextConnector(s)]);'),
    ).toHaveLength(1);
  });

  // The callee is compared to one literal name and the connector list is read by index, so
  // neither an inherited member name nor an omitted argument can invent an attached mount site.
  it('records no mount site for a call whose name is an inherited member name', () => {
    expect(mountSitesIn('value.toString();')).toEqual([]);
    expect(mountSitesIn('value.valueOf();')).toEqual([]);
  });

  it('counts a ComponentAdapter built with no connectors argument as attaching none', () => {
    const [site] = mountSitesIn('new ComponentAdapter(PreactComponent);');

    expect(site?.attachesPluginConnector).toBe(false);
  });

  it('does not count a commented-out connector as attached', () => {
    const [site] = mountSitesIn(
      ['new ComponentAdapter(P, [', '  // createPluginContextConnector(s),', ']);'].join('\n'),
    );

    expect(site?.attachesPluginConnector).toBe(false);
  });

  it('reads the whole connector list past unbalanced brackets inside string literals', () => {
    const [site] = mountSitesIn(
      [
        'new ComponentAdapter(P, [',
        "  createLabelledConnector('dark)'),",
        "  createLabelledConnector('light)'),",
        '  createPluginContextConnector(s),',
        ']);',
      ].join('\n'),
    );

    expect(site?.attachesPluginConnector).toBe(true);
  });
});

describe('the Angular wrapper attaches the plugin connector wherever it mounts a preact component', () => {
  const mountSites = sourceFiles(SRC_DIR).flatMap((path) => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = readFileSync(path, 'utf8');
    return mountSitesIn(source).map((site) => ({
      ...site,
      file: relative(SRC_DIR, path).split('\\').join('/'),
    }));
  });

  it('finds the mount sites of the components that render a widget host', () => {
    const files = mountSites.map(({ file }) => file);

    expect(files).toContain('lib/components/widgets/chart-widget.component.ts');
    expect(files).toContain('lib/components/widgets/pivot-table-widget.component.ts');
    // The custom widget host is reached through the generic widget component.
    expect(files).toContain('lib/components/widgets/widget.component.ts');
    expect(files).toContain('lib/components/dashboard/dashboard.component.ts');
    expect(files).toContain('lib/components/widgets/widget-by-id.component.ts');
    // The dynamic renderer mounts a custom widget's own body.
    expect(files).toContain('lib/services/dynamic-renderer.service.ts');
  });

  it('attaches the plugin connector at every mount site but the listed exceptions', () => {
    const without = mountSites
      .filter(({ attachesPluginConnector }) => !attachesPluginConnector)
      .map(({ file }) => file);

    expect([...new Set(without)].sort()).toEqual(Object.keys(EXCEPTIONS).sort());
  });
});
