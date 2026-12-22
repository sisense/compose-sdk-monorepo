import type { Writer } from './interfaces.js';

export const NEWLINE = '\n';

/**
 * Writes a string to the stream, preceded by the indentation for the given level.
 *
 * @param stream - Stream receiving the generated code.
 * @param s - Code to write.
 * @param idnt - Indentation level; each level is two spaces, and `0` or less writes no indent.
 */
export function writeIndented(stream: NodeJS.WritableStream, s: string, idnt: number) {
  if (idnt > 0) {
    stream.write(indent(idnt));
  }

  stream.write(s);
}

/**
 * Escapes single quotes so the value can be emitted inside a single-quoted string literal.
 *
 * @param expression - Raw text from the data model.
 * @returns The text with every `'` replaced by `\'`.
 */
export function escapeSpecialChars(expression: string) {
  return expression.replace(/'/g, "\\'");
}

// export function ident(stream:WriteStream, ident:number) {

//     if (ident > 0) {
//         stream.write("\t".repeat(ident));
//     }
// }

/**
 * Builds a line break followed by the indentation for the given level.
 *
 * @param idnt - Indentation level of the new line.
 * @returns A newline plus two spaces per indentation level.
 */
export function rnt(idnt: number) {
  return NEWLINE + indent(idnt);
}

/**
 * Builds the indentation for the given level.
 *
 * @param ident - Indentation level.
 * @returns Two spaces per indentation level.
 */
export function indent(ident: number) {
  // use two whitespaces for indentation
  return '  '.repeat(ident);
}

/**
 * Base class for writers that emit the generated code for one data-model element.
 *
 * @typeParam T - Type of the data-model element being written.
 */
export abstract class ElementWriter<T> implements Writer {
  readonly element: T;

  readonly name: string;

  constructor(element: T, name: string) {
    this.element = element;
    this.name = name;
  }

  abstract write(stream: NodeJS.WritableStream, ident: number): void;
}
