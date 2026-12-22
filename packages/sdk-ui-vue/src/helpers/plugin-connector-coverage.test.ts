/** @vitest-environment jsdom */
/// <reference types="node" />
import { CustomPluginContextProvider } from '@sisense/sdk-ui-preact/internal';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { createApp, defineComponent, h } from 'vue';

import { createDefaultContextConnectors } from './setup-helper';

/**
 * Every widget family host with a body — the chart, pivot and custom hosts, and so every
 * component that renders one of them — resolves its body in the widget definition registry. The
 * registry is mounted by the plugin context provider, which this package attaches in one place:
 * the default context connectors every `setupHelper` call takes. A component that mounts a preact
 * component without them would render an unsupported widget box instead of the widget.
 *
 * Two checks, since one place attaches it for everyone: that the default connectors really carry
 * the plugin connector, and that every mount site in the package uses those defaults. The second
 * scans every mount site, not a fixed list, so a component added without them fails here. A mount
 * site that renders no widget host is listed as an exception below, with the reason; a stale
 * exception fails too.
 */
const SRC_DIR = resolve(__dirname, '..');

/** Mount sites that legitimately use no default connectors, by source path, with the reason. */
const EXCEPTIONS: Readonly<Record<string, string>> = {
  'components/context-menu.ts': 'renders a context menu, which contains no widget body host',
  'components/drilldown-breadcrumbs.ts':
    'renders drilldown breadcrumbs, which contain no widget body host',
};

/** Every non-test TypeScript source file of the package. */
const sourceFiles = (dir: string): string[] =>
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

/** How one way of mounting a preact component takes its context connectors. */
interface MountHelper {
  /** Index of the connectors parameter. */
  readonly parameterIndex: number;
  /**
   * What leaving the argument out means. `setupHelper` and `setupHelperWithChildren` default the
   * parameter to `createDefaultContextConnectors()`, so omitting it takes the defaults;
   * `ComponentAdapter` defaults its own to `[]`, so omitting it takes no connectors at all.
   */
  readonly omittedTakesDefaults: boolean;
}

/**
 * Every way this package mounts a preact component. A `Map`, not an object literal: a lookup by a
 * name read out of the source would otherwise find an inherited member such as `toString` and
 * record a mount site that does not exist.
 */
const MOUNT_HELPERS = new Map<string, MountHelper>([
  ['setupHelper', { parameterIndex: 2, omittedTakesDefaults: true }],
  ['setupHelperWithChildren', { parameterIndex: 3, omittedTakesDefaults: true }],
  ['ComponentAdapter', { parameterIndex: 1, omittedTakesDefaults: false }],
]);

/** One place a source mounts a preact component. */
interface MountSite {
  readonly usesDefaultConnectors: boolean;
}

/**
 * Every mount of a preact component in a source — a `setupHelper` call or a `ComponentAdapter`
 * construction — with whether it takes the default context connectors.
 *
 * The source is parsed, not searched. Searching its text can be defeated by things a reviewer
 * would not notice: a commented-out `createDefaultContextConnectors()` still reads as used, an
 * unbalanced bracket inside a string literal shifts the argument boundaries, and a space or a
 * type argument before the parenthesis hides the call. None of those exist in a syntax tree: a
 * comment is no node, a string literal is one node, a call is the same node however it is spelled,
 * and its arguments are already a list.
 *
 * @param source - The TypeScript source text to scan.
 * @returns One entry per mount site, in source order.
 */
const mountSitesIn = (source: string): MountSite[] => {
  const file = ts.createSourceFile('scan.ts', source, ts.ScriptTarget.Latest, true);
  const sites: MountSite[] = [];
  const visit = (node: ts.Node): void => {
    const name = ts.isNewExpression(node)
      ? ts.isIdentifier(node.expression)
        ? node.expression.text
        : undefined
      : ts.isCallExpression(node)
      ? calleeName(node)
      : undefined;
    const helper = name === undefined ? undefined : MOUNT_HELPERS.get(name);
    if (helper !== undefined) {
      const connectors = (node as ts.CallExpression | ts.NewExpression).arguments?.[
        helper.parameterIndex
      ];
      sites.push({
        usesDefaultConnectors:
          connectors === undefined
            ? helper.omittedTakesDefaults
            : calls(connectors, 'createDefaultContextConnectors'),
      });
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(file, visit);
  return sites;
};

describe('the mount-site scan', () => {
  it('finds a mount call written with a space or with type arguments', () => {
    expect(mountSitesIn('setup: (props) => setupHelper (XPreact, props);')).toHaveLength(1);
    expect(
      mountSitesIn('new ComponentAdapter<typeof P>(P, createDefaultContextConnectors());'),
    ).toHaveLength(1);
  });

  it('records no mount site for a call whose name is an inherited member name', () => {
    // A lookup of the callee name in an object literal would find `Object.prototype.toString` and
    // record a mount site that does not exist, which could satisfy a presence assertion after the
    // real mount was removed.
    expect(mountSitesIn('value.toString();')).toEqual([]);
    expect(mountSitesIn('value.valueOf();')).toEqual([]);
  });

  it('counts a ComponentAdapter built with no connectors argument as using none', () => {
    // `ComponentAdapter` defaults its own connectors parameter to `[]`, unlike `setupHelper`,
    // which defaults it to `createDefaultContextConnectors()`.
    const [site] = mountSitesIn('new ComponentAdapter(PreactComponent);');

    expect(site?.usesDefaultConnectors).toBe(false);
  });

  it('counts a setupHelper call with no connectors argument as using the defaults', () => {
    const [site] = mountSitesIn('setupHelper(XPreact, props);');

    expect(site?.usesDefaultConnectors).toBe(true);
  });

  it('does not count a commented-out default-connectors call as using the defaults', () => {
    const [site] = mountSitesIn(
      [
        'setupHelper(XPreact, props, [',
        '  // ...createDefaultContextConnectors(),',
        '  createAiContextConnector(),',
        ']);',
      ].join('\n'),
    );

    expect(site?.usesDefaultConnectors).toBe(false);
  });

  it('sees an explicit connector list past an unbalanced bracket inside a string', () => {
    const [site] = mountSitesIn("setupHelper(XPreact, { title: 'chart)' }, []);");

    expect(site?.usesDefaultConnectors).toBe(false);
  });
});

describe('the Vue wrapper attaches the plugin connector wherever it mounts a preact component', () => {
  it('carries the plugin context provider in the default context connectors', () => {
    // The connectors read Vue's injection context, so they are built inside a mounted component,
    // where `setupHelper` builds them.
    let providers: unknown[] = [];
    const Probe = defineComponent({
      setup: () => {
        providers = createDefaultContextConnectors().map(
          ({ providerComponent }) => providerComponent,
        );
        return () => h('div');
      },
    });
    const app = createApp(Probe);
    app.mount(document.createElement('div'));

    expect(providers).toContain(CustomPluginContextProvider);

    app.unmount();
  });

  const mountSites = sourceFiles(SRC_DIR).flatMap((path) => {
    const file = relative(SRC_DIR, path).split('\\').join('/');
    // The helper itself takes the connectors as a parameter, defaulting to the defaults.
    if (file === 'helpers/setup-helper.ts') return [];
    const source = readFileSync(path, 'utf8');
    return mountSitesIn(source).map((site) => ({ ...site, file }));
  });

  it('finds the mount sites of the components that render a widget host', () => {
    const files = mountSites.map(({ file }) => file);

    expect(files).toContain('components/widgets/chart-widget.ts');
    expect(files).toContain('components/widgets/pivot-table-widget.ts');
    // The custom widget host is reached through the generic widget component.
    expect(files).toContain('components/widgets/widget.ts');
    expect(files).toContain('components/dashboard/dashboard.ts');
    expect(files).toContain('components/widgets/widget-by-id.ts');
    // The component translator mounts a custom widget's own body.
    expect(files).toContain('helpers/component-translator.ts');
  });

  // Since the public `Chart` resolves its body in the registry too, every chart component of this
  // package mounts a registry reader, not only the widget hosts. The folder is read rather than
  // listed, so a chart component added later is covered without touching this test.
  it('finds the mount site of every chart component, each of which resolves a body in the registry', () => {
    const files = new Set(mountSites.map(({ file }) => file));
    const chartComponents = sourceFiles(join(SRC_DIR, 'components/charts'))
      .map((path) => relative(SRC_DIR, path).split('\\').join('/'))
      .filter((file) => !file.endsWith('/index.ts'));

    expect(chartComponents).toContain('components/charts/chart.ts');
    expect(chartComponents.filter((file) => !files.has(file))).toEqual([]);
  });

  it('uses the default context connectors at every mount site but the listed exceptions', () => {
    const without = mountSites
      .filter(({ usesDefaultConnectors }) => !usesDefaultConnectors)
      .map(({ file }) => file);

    expect([...new Set(without)].sort()).toEqual(Object.keys(EXCEPTIONS).sort());
  });
});
