import { asPlainData } from './as-plain-data';

describe('asPlainData', () => {
  it('returns a value that is already plain as it is, with nothing dropped', () => {
    const value = { a: 1, b: ['x', null], c: { d: true, e: undefined } };

    const result = asPlainData(value, 'root');

    // The same object: a plain value costs nothing, so a caller can keep what it had.
    expect(result.value).toBe(value);
    expect(result.droppedPaths).toEqual([]);
  });

  it('drops a non-finite number, which JSON.stringify writes as `null`', () => {
    const result = asPlainData({ keep: 1, max: Infinity, min: -Infinity, bad: NaN }, 'root');

    expect(result.value).toStrictEqual({ keep: 1 });
    expect(result.droppedPaths).toEqual(['root.max', 'root.min', 'root.bad']);
  });

  it('keeps an `undefined` field, which the metadata projection drops before an entry exists', () => {
    const value = { a: 1, b: undefined };

    const result = asPlainData(value, 'root');

    expect(result.value).toBe(value);
    expect(result.droppedPaths).toEqual([]);
  });

  it('drops an `undefined` array element, which JSON.stringify writes as `null` in place', () => {
    const result = asPlainData({ in: [undefined, 'a', undefined] }, 'root');

    // Removed, not replaced: the element after it moves up one position, as for any other drop.
    expect(result.value).toStrictEqual({ in: ['a'] });
    expect(result.droppedPaths).toEqual(['root.in[0]', 'root.in[2]']);
  });

  it('drops a non-plain leaf and reports its path, keeping its siblings', () => {
    const result = asPlainData({ keep: 1, drop: () => null }, 'root');

    expect(result.value).toEqual({ keep: 1 });
    expect(result.droppedPaths).toEqual(['root.drop']);
  });

  it.each([
    ['a function', () => null],
    // A `Date` is an ISO string to `JSON.stringify` and a `Date` to `structuredClone`: the three
    // serializers disagree, so it cannot be kept.
    ['a Date', new Date(0)],
    ['a Map', new Map()],
    ['a Set', new Set()],
    ['a RegExp', /x/],
    ['a typed array', new Uint8Array([1])],
    ['a symbol', Symbol('s')],
  ])('drops %s', (_name, leaf) => {
    expect(asPlainData({ leaf }, 'root')).toEqual({ value: {}, droppedPaths: ['root.leaf'] });
  });

  it('recasts a class instance into a plain object, dropping nothing', () => {
    class Input {
      constructor(public name: string, public type: string) {}
    }
    const value = { inputs: [new Input('category', 'dimension'), { name: 'value' }] };

    const result = asPlainData(value, 'panel');

    expect(result.droppedPaths).toEqual([]);
    expect(result.value).toEqual({
      inputs: [{ name: 'category', type: 'dimension' }, { name: 'value' }],
    });
    // The declared slot keeps its place and its neighbour: every serializer would give exactly
    // this, so nothing is lost and no index shifts.
    expect(Object.getPrototypeOf(result.value.inputs[0])).toBe(Object.prototype);
    // Nothing was dropped, yet the value had to be recast, so the original cannot come back.
    expect(result.value).not.toBe(value);
  });

  it('recasts an object with a null prototype, which every serializer gives back plain', () => {
    const slot = Object.create(null) as Record<string, unknown>;
    slot.name = 'category';

    const result = asPlainData({ inputs: [slot] }, 'panel');

    expect(result.droppedPaths).toEqual([]);
    expect(Object.getPrototypeOf(result.value.inputs[0])).toBe(Object.prototype);
  });

  it('drops a value a class instance holds, by its path', () => {
    class Input {
      constructor(public name: string, public format: () => string) {}
    }

    const result = asPlainData({ inputs: [new Input('value', () => 'x')] }, 'panel');

    expect(result.value).toEqual({ inputs: [{ name: 'value' }] });
    expect(result.droppedPaths).toEqual(['panel.inputs[0].format']);
  });

  it('removes a dropped array element rather than leaving a hole', () => {
    const result = asPlainData({ list: [1, () => null, 3] }, 'root');

    expect(result.value).toEqual({ list: [1, 3] });
    expect(result.droppedPaths).toEqual(['root.list[1]']);
  });

  it('closes a hole in a sparse array, which the three serializers disagree on', () => {
    // eslint-disable-next-line no-sparse-arrays
    const result = asPlainData({ inputs: [, { name: 'value' }] }, 'panel');

    expect(result.value).toEqual({ inputs: [{ name: 'value' }] });
    expect((result.value as { inputs: unknown[] }).inputs).toHaveLength(1);
    expect(result.droppedPaths).toEqual([]);
  });

  it('reaches a leaf at any depth and names its whole path', () => {
    const result = asPlainData({ config: { inputs: [{ name: 'v', format: () => '' }] } }, 'panel');

    expect(result.value).toEqual({ config: { inputs: [{ name: 'v' }] } });
    expect(result.droppedPaths).toEqual(['panel.config.inputs[0].format']);
  });

  it('drops an enumerable symbol-keyed property, which structuredClone does not carry', () => {
    const key = Symbol('hidden');

    const result = asPlainData({ [key]: 1, kept: 2 }, 'root');

    expect(result.value).toEqual({ kept: 2 });
    expect(result.droppedPaths).toEqual(['root[Symbol(hidden)]']);
  });

  it('drops a reference back to a container it is already inside, rather than overflowing', () => {
    const panel: Record<string, unknown> = { config: { inputs: [{ name: 'value' }] } };
    panel.self = panel;

    const result = asPlainData(panel, 'dataPanel');

    expect(result.value).toEqual({ config: { inputs: [{ name: 'value' }] } });
    expect(result.droppedPaths).toEqual(['dataPanel.self']);
  });

  it('drops a cycle reached through an array element', () => {
    const inputs: unknown[] = [{ name: 'value' }];
    const config: Record<string, unknown> = { inputs };
    inputs.push(config);

    const result = asPlainData({ config }, 'dataPanel');

    expect(result.value).toEqual({ config: { inputs: [{ name: 'value' }] } });
    expect(result.droppedPaths).toEqual(['dataPanel.config.inputs[1]']);
  });

  it('walks a container referenced twice without a cycle both times', () => {
    const shared = { name: 'value' };

    const result = asPlainData({ a: shared, b: shared }, 'root');

    expect(result.value).toEqual({ a: { name: 'value' }, b: { name: 'value' } });
    expect(result.droppedPaths).toEqual([]);
  });

  it('drops a value that is not plain data itself, reporting its own path', () => {
    const result = asPlainData(() => null, 'dataPanel');

    expect(result.value).toBeUndefined();
    expect(result.droppedPaths).toEqual(['dataPanel']);
  });

  it('makes a value that structuredClone refuses survive it', () => {
    const { value } = asPlainData({ when: new Date(0), inputs: [{ render: () => null }] }, 'root');

    expect(value).toEqual(structuredClone(value));
  });

  it('gives a value every serializer agrees on back as the same object', () => {
    const value = { config: { inputs: [{ name: 'value', maxItems: 2 }] } };

    // Identity, not just equality: a caller keeps what it had, and nothing downstream has to
    // re-read the panel it already holds.
    expect(asPlainData(value, 'root').value).toBe(value);
  });
});
