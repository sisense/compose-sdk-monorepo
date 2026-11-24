// @ts-check
import { describe, expect, it } from 'vitest';

import {
  cleanSchema,
  reachableDefinitions,
  standaloneSchema,
  withoutExcludedMembers,
} from './schema-tools.mjs';

describe('cleanSchema', () => {
  it('drops generated defaults, which are prose as often as values', () => {
    const schema = { properties: { size: { type: 'number', default: 'half the width' } } };
    expect(schema.properties.size.default).toBeDefined();
    expect(cleanSchema(schema)).toEqual({ properties: { size: { type: 'number' } } });
  });

  it('drops a deprecated member, at any depth', () => {
    const schema = {
      properties: {
        line: {
          properties: {
            width: { type: 'number' },
            lineWidth: { type: 'number', deprecated: 'Use line.width instead' },
          },
        },
      },
    };
    expect(cleanSchema(schema)).toEqual({
      properties: { line: { properties: { width: { type: 'number' } } } },
    });
  });

  it('keeps a member whose name is a dropped keyword, and the requirement that names it', () => {
    // `default` and `$comment` are dropped as keywords of a schema. As the name of a style option
    // they are members like any other: dropping them would leave `required` naming a property the
    // schema no longer declares, which nothing can satisfy.
    const schema = {
      type: 'object',
      properties: {
        default: { type: 'string', default: 'prose' },
        $comment: { type: 'string' },
      },
      required: ['default', '$comment'],
    };
    expect(cleanSchema(schema)).toEqual({
      type: 'object',
      properties: { default: { type: 'string' }, $comment: { type: 'string' } },
      required: ['default', '$comment'],
    });
  });

  it('keeps a definition whose name is a dropped keyword', () => {
    const schema = { definitions: { default: { type: 'object', default: 'prose' } } };
    expect(cleanSchema(schema)).toEqual({ definitions: { default: { type: 'object' } } });
  });

  it('keeps everything else, including descriptions and enums', () => {
    const schema = { type: 'string', enum: ['a', 'b'], description: 'A letter' };
    expect(cleanSchema(schema)).toEqual(schema);
  });
});

describe('withoutExcludedMembers', () => {
  it('removes an excluded member and the requirement that names it', () => {
    const definitions = {
      TextStyle: {
        type: 'object',
        properties: { color: { type: 'string' }, header: { type: 'object' } },
        required: ['color', 'header'],
      },
    };
    expect(
      withoutExcludedMembers(definitions, new Map([['TextStyle', new Set(['header'])]])),
    ).toEqual({
      TextStyle: { type: 'object', properties: { color: { type: 'string' } }, required: ['color'] },
    });
  });

  it('leaves a definition without excluded members untouched', () => {
    const definitions = { Other: { type: 'object', properties: { header: {} } } };
    expect(
      withoutExcludedMembers(definitions, new Map([['TextStyle', new Set(['header'])]])),
    ).toEqual(definitions);
  });
});

describe('reachableDefinitions', () => {
  it('follows references, including indirect and URI-encoded ones', () => {
    const definitions = {
      Legend: { properties: { title: { $ref: '#/definitions/Title' } } },
      Title: { $ref: '#/definitions/Omit%3CTextStyle%2C%22color%22%3E' },
      'Omit<TextStyle,"color">': { type: 'object' },
      Unused: { type: 'object' },
    };
    expect([...reachableDefinitions({ $ref: '#/definitions/Legend' }, definitions)].sort()).toEqual(
      ['Legend', 'Omit<TextStyle,"color">', 'Title'],
    );
  });

  it('survives a definition that refers to itself', () => {
    const definitions = { Node: { properties: { child: { $ref: '#/definitions/Node' } } } };
    expect([...reachableDefinitions({ $ref: '#/definitions/Node' }, definitions)]).toEqual([
      'Node',
    ]);
  });
});

describe('standaloneSchema', () => {
  it('carries exactly the definitions the schema reaches', () => {
    const definitions = {
      LineStyle: { properties: { legend: { $ref: '#/definitions/Legend' } } },
      Legend: { type: 'object' },
      PieStyle: { type: 'object' },
    };
    expect(standaloneSchema('LineStyle', definitions)).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      properties: { legend: { $ref: '#/definitions/Legend' } },
      definitions: { Legend: { type: 'object' } },
    });
  });

  it('carries no definitions when the schema reaches none', () => {
    expect(standaloneSchema('Plain', { Plain: { type: 'object' } })).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
    });
  });
});
