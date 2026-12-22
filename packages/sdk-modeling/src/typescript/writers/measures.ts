/* eslint-disable @typescript-eslint/no-useless-constructor */
import type { BaseMeasure, MeasureTemplate } from '@sisense/sdk-data';
import { normalizeName } from '@sisense/sdk-data';

import { prepareDescription } from '../utils/prepare-description.js';
import { ElementWriter, escapeSpecialChars, NEWLINE, rnt, writeIndented } from './base.js';

/**
 * Base class for measure writers. A top-level measure is written as an exported constant ending
 * with a semicolon; a nested one as the bare definition.
 *
 * @typeParam T - Type of the measure being written.
 */
export abstract class MeasureWriter<T extends { readonly name: string }> extends ElementWriter<T> {
  readonly isNested: boolean;

  constructor(measure: T, isNested: boolean) {
    super(measure, normalizeName(measure.name));

    this.isNested = isNested;
  }

  abstract writeDef(stream: NodeJS.WritableStream, ident: number): void;

  write(stream: NodeJS.WritableStream, ident: number): void {
    if (!this.isNested) {
      stream.write(`export const ${this.name} = `);
    }

    this.writeDef(stream, ident);

    if (!this.isNested) {
      stream.write(`;${NEWLINE}`);
    }
  }
}

/**
 * Writes a base measure as a `<BaseMeasure>createMeasure(...)` call with its name, expression,
 * aggregation, and optional title, format and description.
 */
export class BaseMeasureWriter extends MeasureWriter<BaseMeasure> {
  constructor(measure: BaseMeasure, isNested: boolean) {
    super(measure, isNested);
  }

  writeDef(stream: NodeJS.WritableStream, idnt: number): void {
    const titleProperty =
      this.element.title && this.element.title !== this.element.name
        ? `${rnt(idnt + 1)}title: "${escapeSpecialChars(this.element.title)}", `
        : '';
    const { aggregation } = this.element;
    const formatProperty = this.element.getFormat()
      ? `,${rnt(idnt + 1)}format:"${this.element.getFormat()}"`
      : '';
    const descriptionProperty = this.element.description
      ? `,${rnt(idnt + 1)}description: ${prepareDescription(this.element.description)}`
      : '';

    writeIndented(
      stream,
      `<BaseMeasure>createMeasure({\
                ${rnt(idnt + 1)}name: "${escapeSpecialChars(this.element.name)}", ${titleProperty}\
                ${rnt(idnt + 1)}expression: "${this.element.attribute.expression}", \
                ${rnt(idnt + 1)}agg: "${aggregation}"${formatProperty}${descriptionProperty}})`,
      idnt,
    );
  }
}

// class SCalculatedMeasure extends SMeasure{
//     private measure:CalculatedMeasure;
//     constructor(measure:CalculatedMeasure, isNested:boolean) {
//         super(normalizeName(measure.name), isNested);
//         this.measure = measure;
//     }
//     writeDef(stream:WriteStream, ident:number) : void {
//         writeIndented(stream, `<CalculatedMeasure>createMeasure({name: "${this.name}", expression: "${this.measure.attribute.expression}", agg: "${this.measure.aggregation}" })`, ident);
//     }
// }

/**
 * Writes a measure template as a `<MeasureTemplate>createMeasure(...)` call with the `*`
 * aggregation placeholder.
 */
export class MeasureTemplateWriter extends MeasureWriter<MeasureTemplate> {
  constructor(measure: MeasureTemplate, isNested: boolean) {
    super(measure, isNested);
  }

  writeDef(stream: NodeJS.WritableStream, ident: number): void {
    const titleProperty =
      this.element.title && this.element.title !== this.element.name
        ? `${rnt(ident + 1)}title: "${escapeSpecialChars(this.element.title)}", `
        : '';
    const formatProperty = this.element.getFormat()
      ? `,${rnt(ident + 1)}format:"${this.element.getFormat()}"`
      : '';
    const descriptionProperty = this.element.description
      ? `,${rnt(ident + 1)}description: ${prepareDescription(this.element.description)}`
      : '';

    writeIndented(
      stream,
      `<MeasureTemplate>createMeasure({\
                ${rnt(ident + 1)}name: "${escapeSpecialChars(this.element.name)}", ${titleProperty}\
                ${rnt(ident + 1)}expression: "${this.element.attribute.expression}", \
                ${rnt(ident + 1)}agg: "*"${formatProperty}${descriptionProperty}})`,
      ident,
    );
  }
}
