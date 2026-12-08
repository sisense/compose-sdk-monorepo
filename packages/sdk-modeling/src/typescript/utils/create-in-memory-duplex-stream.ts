import { Duplex } from 'stream';

/**
 * Duplex stream that buffers everything written to it in memory, so generated code can be
 * collected as a string before it is formatted or compiled.
 */
export interface InMemoryDuplexStream extends Duplex {
  getStringData: () => string;
}

/**
 * Creates a duplex stream that accumulates written chunks in an in-memory string.
 *
 * Reading from the stream consumes the buffered data; `getStringData()` returns what is still
 * buffered without consuming it.
 *
 * @returns A new in-memory duplex stream with an empty buffer.
 */
export function createInMemoryDuplexStream(): InMemoryDuplexStream {
  let stringData = '';

  const duplexStream = new Duplex({
    write(chunk: string, _, callback) {
      stringData += chunk;
      callback();
    },
    read(size) {
      // If there is no more data to read, push null
      if (stringData.length === 0) {
        this.push(null);
        return;
      }

      // Read data from the stringData
      const chunk = stringData.slice(0, size);
      stringData = stringData.slice(size);
      this.push(chunk);
    },
  }) as InMemoryDuplexStream;

  function getStringData(): string {
    return stringData;
  }

  duplexStream.getStringData = getStringData;
  return duplexStream;
}
