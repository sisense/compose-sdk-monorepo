import semverSatisfies from 'semver/functions/satisfies';

import { asPlainData } from './as-plain-data.js';
import { findDataSlotProblems } from './data-slot-checks.js';
import type { Plugin, PluginValidationResult } from './types.js';

/**
 * Normalizes SDK version for range comparison: strips prerelease suffix so only x.y.z is used.
 * For example, "2.20.0-alpha.1" becomes "2.20.0", and "3.0.0-internal.2" becomes "3.0.0".
 *
 * @param sdkVersion - Raw SDK version (may include prerelease, e.g. "2.20.0-alpha.1").
 * @returns Version string suitable for comparison (x.y.z only).
 */
const normalizeSdkVersion = (sdkVersion: string): string => {
  const base = sdkVersion.split('-')[0].trim();
  return base || sdkVersion;
};

/**
 * Checks if the SDK version satisfies the required version range string.
 * Uses semver for full range support (`^`, `~`, `>=`, `||`, etc.).
 *
 * @param sdkVersion - Current SDK version.
 * @param requiredRange - Semver range string (e.g. `">1.2.3 <=2.3.1 || ^3.0.0"`).
 * @returns `true` if the SDK version satisfies the range.
 */
const isVersionCompatible = (sdkVersion: string, requiredRange: string): boolean => {
  const trimmed = requiredRange.trim();
  if (!trimmed) {
    return false;
  }
  return semverSatisfies(sdkVersion, trimmed);
};

/**
 * Validates an array of plugins according to the following rules:
 * 1. Plugin names must be unique (duplicates after the first are filtered out).
 * 2. Plugin requiredApiVersion must match the current SDK version.
 *
 * @param plugins - Array of plugins to validate.
 * @param sdkVersion - Current SDK version.
 * @returns Array of validation results.
 */
const validatePlugins = (
  plugins: readonly Plugin[],
  sdkVersion: string,
): PluginValidationResult[] => {
  const seenNames = new Set<string>();
  const results: PluginValidationResult[] = [];
  const normalizedSdkVersion = normalizeSdkVersion(sdkVersion);

  for (const plugin of plugins) {
    // Check for duplicate names
    if (seenNames.has(plugin.name)) {
      results.push({
        plugin,
        isValid: false,
        reason: `Plugin "${plugin.name}" is duplicated. Only the first occurrence will be loaded.`,
      });
      continue;
    }

    seenNames.add(plugin.name);

    // Check version compatibility (using normalized version)
    if (!isVersionCompatible(normalizedSdkVersion, plugin.requiredApiVersion)) {
      results.push({
        plugin,
        isValid: false,
        reason: `Plugin "${plugin.name}" requires API versions ${plugin.requiredApiVersion}, but current SDK version is ${sdkVersion}.`,
      });
      continue;
    }

    // Plugin is valid
    results.push({
      plugin,
      isValid: true,
    });
  }

  return results;
};

/**
 * Logs validation warnings to the console for invalid plugins.
 *
 * @param validationResults - Results from validatePlugins.
 */
const logPluginValidationWarnings = (validationResults: PluginValidationResult[]): void => {
  validationResults
    .filter((result) => !result.isValid)
    .forEach((result) => {
      console.warn(`[Plugin] ${result.reason}`);
    });
};

/**
 * Warns about data panel inputs that break the data slot rules (see `findDataSlotProblems`), one
 * warning per problem. The plugin stays valid and still registers, so a plugin written for a newer
 * SDK version still loads; for example, an unreadable `visibleWhen` leaves its slot always shown.
 *
 * @param plugins - Plugins that passed validation.
 */
const warnAboutDataSlotProblems = (plugins: readonly Plugin[]): void => {
  plugins.forEach((plugin) => {
    // Plugin manifests may come from untyped code: the checks scan only a list of input objects.
    findDataSlotProblems(plugin.customWidget?.dataPanel?.config?.inputs).forEach(
      ({ slotName, message }) => {
        console.warn(`[Plugin] "${plugin.name}": data slot "${String(slotName)}" ${message}`);
      },
    );
  });
};

/**
 * Makes a plugin's data panel configuration plain data, the boundary where a manifest written in
 * host code enters the SDK. A data panel configuration is declarative — inputs, limits,
 * `visibleWhen` conditions, settings — so nothing the SDK does could use a function, a `Date` or a
 * `Map` in it, while such a value breaks the `structuredClone` the widget metadata promises a
 * host. Each dropped leaf is warned about once, by its path; the plugin stays valid and registers
 * with the rest of its panel. A slot declared as a class instance is not a loss and not a warning:
 * it is recast into the plain object every serializer would give, in its place.
 *
 * Making the data plain here, and not in the metadata projection, keeps one place that answers for
 * it: everything downstream — the registry, the editor, `toFrozenPlainData` — reads a panel that is
 * already plain.
 *
 * @param plugin - A plugin that passed validation.
 * @returns The plugin, with a plain data panel configuration.
 */
const withPlainDataPanel = (plugin: Plugin): Plugin => {
  const { customWidget } = plugin;
  if (!customWidget?.dataPanel) {
    return plugin;
  }
  const { value, droppedPaths } = asPlainData(customWidget.dataPanel, 'dataPanel');
  // Identity, not an empty `droppedPaths`: recasting a class instance drops nothing and still
  // returns a different panel, and keeping the original here would throw that work away.
  if (value === customWidget.dataPanel) {
    return plugin;
  }
  droppedPaths.forEach((path) => {
    console.warn(
      `[Plugin] "${plugin.name}": the value at "${path}" is not plain data and was dropped. A data panel configuration must survive structuredClone.`,
    );
  });
  return { ...plugin, customWidget: { ...customWidget, dataPanel: value } };
};

/**
 * Validates and returns only valid plugins.
 *
 * A valid plugin's `customWidget.dataPanel` is kept only as what `JSON.stringify`,
 * `structuredClone` and `postMessage` all agree on: primitives and arrays as they are, any object
 * recast into the plain object each of them would give, and every other value — a function, a
 * `Date`, a `Map`, a `Set` — dropped with a console warning naming its path. So the plugin that
 * comes back may differ from the one that went in, with or without a warning.
 *
 * @param plugins - Array of plugins to validate.
 * @param sdkVersion - Current SDK version.
 * @returns Array of valid plugins.
 */
export const getValidPlugins = (plugins: readonly Plugin[], sdkVersion: string): Plugin[] => {
  if (!plugins || plugins.length === 0) {
    return [];
  }

  const validationResults = validatePlugins(plugins, sdkVersion);

  logPluginValidationWarnings(validationResults);

  const validPlugins = validationResults
    .filter((result) => result.isValid)
    .map((result) => result.plugin);

  // The checks read the panel a widget will actually get: a `visibleWhen` whose `equals` is not
  // plain data loses it here, and the condition that is left is what the checks must judge.
  const plainPlugins = validPlugins.map(withPlainDataPanel);

  warnAboutDataSlotProblems(plainPlugins);

  return plainPlugins;
};
