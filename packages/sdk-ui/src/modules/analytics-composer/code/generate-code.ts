import { normalizeName } from '@sisense/sdk-data';

import { removeEmptyLineBeforeImport } from '../common/utils.js';
import type { CodePlaceholderMap, CodeTemplateKey, UiFramework } from '../types.js';
import { CODE_TEMPLATES } from './code-templates.js';

/**
 * Normalizes [[delimited]] names in composeCode for valid TypeScript output.
 * Transforms "DM.[[Commerce Sales]].[[Order Date]]" → "DM.CommerceSales.OrderDate".
 *
 * @param code - The code string containing [[delimited]] names.
 * @returns The code with normalized names (valid TypeScript identifiers).
 */
function normalizeComposeCodeForEmbed(code: string): string {
  return code.replace(/\[\[([^\]]+)\]\]/g, (_, name) => normalizeName(name));
}

/**
 * Populates templates recursively.
 *
 * @param templateKey - The key of the template to use.
 * @param uiFramework - The UI framework for the generated code.
 * @returns The populated template with placeholders.
 */
const populateTemplates = (templateKey: CodeTemplateKey, uiFramework: UiFramework): string => {
  const template = CODE_TEMPLATES[uiFramework][templateKey];
  return (
    template
      // replace template placeholders with actual templates recursively
      .replace(/{{(.*?)Tmpl}}/g, (match, key) =>
        populateTemplates(`${key}Tmpl` as CodeTemplateKey, uiFramework),
      )
  );
};

/**
 * Populates placeholders in the given template with the given data.
 * If a placeholder is not found in the data, a warning is logged.
 *
 * @param template - The template to populate.
 * @param data - The data to populate the template with.
 * @returns The populated template.
 */
export const populatePlaceholders = (template: string, data: Record<string, string>): string => {
  // replace other placeholders with actual values defined in data
  return template.replace(/{{(.*?)}}/g, (match, key) => {
    if (key in data) {
      return data[key];
    }
    console.warn(`Placeholder ${key} not found in data`);
    return match;
  });
};

/**
 * Generates code from a template with the given data and UI framework.
 *
 * @param templateKey - The key of the template to use.
 * @param placeholderMap - The data to populate the template with.
 * @param uiFramework - The UI framework for the generated code.
 * @returns The generated code.
 */
export const generateCode = (
  templateKey: CodeTemplateKey,
  placeholderMap: CodePlaceholderMap,
  uiFramework: UiFramework = 'react',
): string => {
  const template = populateTemplates(templateKey, uiFramework);
  const populated = populatePlaceholders(template, placeholderMap);
  // Normalize [[delimited]] names for valid TypeScript output
  return removeEmptyLineBeforeImport(normalizeComposeCodeForEmbed(populated));
};
