/**
 * Turns a free-text description into a template-literal expression for generated code,
 * escaping backslashes and backticks. A `${` in the text is not escaped, so the generated
 * template literal interpolates what follows it.
 *
 * @param description - Description text from the data model.
 * @returns The description wrapped in backticks, ready to emit as a property value.
 */
export function prepareDescription(description: string): string {
  return '`' + description.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '`';
}
