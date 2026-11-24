/**
 * The values a CSS property takes in the stylesheet rules an element matches, in stylesheet order.
 * jsdom's computed style drops a `var()` value, which every themed token is, so a test reads the
 * rules instead.
 *
 * @param element - The element.
 * @param property - The CSS property, such as `color`.
 * @returns The values; empty when no matching rule sets the property.
 */
export function ruleValues(element: Element, property: string): string[] {
  const matches = (selector: string) => {
    try {
      return element.matches(selector);
    } catch {
      // A selector jsdom cannot match, such as one with a pseudo-element.
      return false;
    }
  };
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter(
      (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && matches(rule.selectorText),
    )
    .map((rule) => rule.style.getPropertyValue(property))
    .filter(Boolean);
}
