/** Emitter of one section of the generated data-model code. */
export interface Writer {
  write(stream: NodeJS.WritableStream, ident: number): void;
}
