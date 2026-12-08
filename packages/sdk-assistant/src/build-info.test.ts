import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { buildInfo } from './build-info';
import { parseMinimumLine } from './fusion-compatibility/fusion-compatibility';

const packageRoot = resolve(__dirname, '..');

type Manifest = {
  version?: unknown;
  dependencies?: Record<string, unknown>;
  sisense?: { minFusionVersion?: unknown };
};

const readManifest = (): Manifest => {
  const manifest: Manifest = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
  return manifest;
};

const readBuildInfo = () => {
  const manifest = readManifest();
  return {
    version: manifest.version,
    internalVersion: manifest.dependencies?.['@sisense/sdk-assistant-internal'],
    minFusionVersion: manifest.sisense?.minFusionVersion,
  };
};

/** The rows of the README's compatibility table, as `[facade, internal, minimum]` cells. */
const readCompatibilityRows = (): string[][] => {
  const readme = readFileSync(resolve(packageRoot, 'README.md'), 'utf8');
  const section = readme.split('## Compatibility with Fusion')[1]?.split('\n## ')[0] ?? '';
  return section
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2) // the header and the separator
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim().replace(/`/g, '')),
    );
};

describe('the minimum Fusion version', () => {
  it('is declared in package.json as a year.quarter.release line', () => {
    const { minFusionVersion } = readBuildInfo();
    expect(typeof minFusionVersion).toBe('string');
    expect(parseMinimumLine(String(minFusionVersion))).toBeDefined();
  });

  it('is the one the build inlines, with the versions of both packages', () => {
    expect(buildInfo).toEqual(readBuildInfo());
  });

  it('matches the README compatibility row of the pinned implementation version', () => {
    const { internalVersion, minFusionVersion } = readBuildInfo();
    const rows = readCompatibilityRows().filter(([, internal]) => internal === internalVersion);

    expect(rows).toHaveLength(1);
    expect(rows[0][2]).toBe(minFusionVersion);
  });
});
