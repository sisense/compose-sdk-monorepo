/**
 * Integration tests for the factory function processing registry system
 */
import type { Element } from '@sisense/sdk-data';
import { describe, expect, it, vi } from 'vitest';

import { defined } from '@/__test-helpers__/defined';

import { type FunctionContext } from '../../../types.js';
import {
  createAttributeFromName,
  createSchemaIndex,
  REQUIRE_EXPLICIT_DATE_LEVEL,
} from '../../utils/schema-index.js';
import { processCustomFormula } from './process-custom-formula.js';

// Mock the createAttributeFromName function
vi.mock('../../utils/schema-index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/schema-index.js')>();
  return {
    ...actual,
    createAttributeFromName: vi.fn().mockReturnValue({
      __serializable: 'DimensionalAttribute',
      type: 'numeric-attribute',
      name: 'mockProcessedAttribute',
    }),
  };
});

/** Schema with datetime column for xdiff (DDiff) tests. */
const schemaWithDateTime = createSchemaIndex([
  {
    name: 'Commerce',
    columns: [
      {
        name: 'Revenue',
        dataType: 'numeric',
        expression: '[Commerce.Revenue]',
        description: 'Commerce.Revenue',
      },
      {
        name: 'Cost',
        dataType: 'numeric',
        expression: '[Commerce.Cost]',
        description: 'Commerce.Cost',
      },
      {
        name: 'Date',
        dataType: 'datetime',
        expression: '[Commerce.Date]',
        description: 'Commerce.Date',
      },
    ],
  },
]);

describe('processCustomFormula', () => {
  const mockProcessingContext: FunctionContext = {
    dataSource: { id: 'test', title: 'Test', address: 'localhost' },
    schemaIndex: createSchemaIndex([
      {
        name: 'Commerce',
        columns: [
          {
            name: 'Revenue',
            dataType: 'numeric',
            expression: '[Commerce.Revenue]',
            description: 'Commerce.Revenue',
          },
          {
            name: 'Cost',
            dataType: 'numeric',
            expression: '[Commerce.Cost]',
            description: 'Commerce.Cost',
          },
        ],
      },
    ]),
    pathPrefix: 'test',
  };

  it('should process successful customFormula', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - [cost]',
      {
        revenue: { kind: 'measure' }, // Mock QueryElement
        cost: { kind: 'measure' }, // Mock QueryElement
      },
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);
    expect(out).toHaveLength(3);
  });

  it('should process customFormula with function calls and attribute strings', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - SUM([cost])',
      {
        revenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        cost: 'DM.Commerce.Cost',
      },
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Verify that context transformation occurred
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext.revenue).toBeDefined();
    expect(transformedContext.cost).toBeDefined();
    // The context should now contain processed SDK objects, not the raw strings/function calls
    expect(transformedContext.revenue).not.toEqual({
      function: 'measureFactory.sum',
      args: ['DM.Commerce.Revenue'],
    });
    expect(transformedContext.cost).not.toBe('DM.Commerce.Cost');
  });

  it('should process demo example: Profitability Ratio with nested function and attribute', () => {
    const processedArgs = [
      'Profitability Ratio',
      '([totalRevenue] - SUM([cost])) / [totalRevenue]',
      {
        totalRevenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        cost: 'DM.Commerce.Cost',
      },
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Verify that context transformation occurred - both function call and attribute string were processed
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext.totalRevenue).toBeDefined();
    expect(transformedContext.totalRevenue.__serializable).toBe('DimensionalBaseMeasure');
    expect(transformedContext.cost).toBeDefined();
    expect(transformedContext.cost.__serializable).toBe('DimensionalAttribute');
  });

  it('should throw for customFormula with missing references', () => {
    const processedArgs = [
      'Invalid Formula',
      '[revenue] + [missingRef]',
      { revenue: { kind: 'measure' } },
    ];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('missingRef');
  });

  it('should throw for customFormula with unused context', () => {
    const processedArgs = [
      'Simple Formula',
      '[revenue]',
      { revenue: { kind: 'measure' }, unusedCost: { kind: 'measure' } },
    ];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('Context keys [unusedCost] are defined but not used');
  });

  it('should throw for customFormula with empty context when formula has bracket references', () => {
    const processedArgs = ['Invalid Formula', '[revenue]', {}];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('Context cannot be empty');
  });

  it('should allow customFormula with empty context when formula has no bracket references', () => {
    const processedArgs = ['Remainder of 10 / 7', 'MOD(10, 7)', {}];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Verify that empty context is preserved
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext).toEqual({});
  });

  it('should throw for customFormula with empty formula', () => {
    const processedArgs = ['Empty Formula', '', { revenue: { kind: 'measure' } }];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('Formula cannot be empty');
  });

  it('should throw for customFormula with insufficient arguments', () => {
    const processedArgs = ['Title Only'];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('Expected 3, 4, or 5 arguments for customFormula');
  });

  it('should accept optional 4th argument (format)', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - [cost]',
      {
        revenue: { kind: 'measure' },
        cost: { kind: 'measure' },
      },
      '0.00%', // Optional format
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Format is metadata only - doesn't affect processing
    // Verify that context processing still works correctly
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext.revenue).toBeDefined();
    expect(transformedContext.cost).toBeDefined();
  });

  it('should accept optional 4th and 5th arguments (format and description)', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - [cost]',
      {
        revenue: { kind: 'measure' },
        cost: { kind: 'measure' },
      },
      '0.00%', // Optional format
      'This formula calculates profit ratio', // Optional description
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Format and description are metadata only - don't affect processing
    // Verify that context processing still works correctly
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext.revenue).toBeDefined();
    expect(transformedContext.cost).toBeDefined();
  });

  it('should reject more than 5 arguments', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - [cost]',
      {
        revenue: { kind: 'measure' },
        cost: { kind: 'measure' },
      },
      '0.00%', // format
      'Description', // description
      'Extra argument', // 6th argument - should be rejected
    ];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow('Expected 3, 4, or 5 arguments for customFormula');
  });

  it('should handle 3 arguments (backward compatibility)', () => {
    const processedArgs = [
      'Profit Ratio',
      '[revenue] - [cost]',
      {
        revenue: { kind: 'measure' },
        cost: { kind: 'measure' },
      },
    ];

    const out = processCustomFormula(processedArgs, mockProcessingContext);

    // Verify processing works correctly with 3 args
    const transformedContext = out[2] as Record<string, Element>;
    expect(transformedContext.revenue).toBeDefined();
    expect(transformedContext.cost).toBeDefined();
  });

  it('should include error prefix in processing messages', () => {
    const contextWithPrefix = {
      ...mockProcessingContext,
      pathPrefix: 'args[0] → ',
    };
    const processedArgs = ['Test Formula', '[missing]', { revenue: { kind: 'measure' } }];

    expect(() => {
      processCustomFormula(processedArgs, contextWithPrefix);
    }).toThrow('args[0] → args[1]: Reference [missing] not found');
  });

  it('should throw error for invalid context value type', () => {
    const processedArgs = [
      'Test Formula',
      '[invalidValue]',
      { invalidValue: 123 }, // Invalid type - should be function call or attribute string
    ];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow(
      "args[2].invalidValue: Invalid context value for key 'invalidValue'. Expected a function call or attribute reference (DM....), but got: number",
    );
  });

  it('should throw error for null context value', () => {
    const processedArgs = ['Test Formula', '[nullValue]', { nullValue: null }];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow(
      "args[2].nullValue: Invalid context value for key 'nullValue'. Expected a function call or attribute reference (DM....), but got: object",
    );
  });

  it('should throw error for undefined context value', () => {
    const processedArgs = ['Test Formula', '[undefinedValue]', { undefinedValue: undefined }];

    expect(() => {
      processCustomFormula(processedArgs, mockProcessingContext);
    }).toThrow(
      "args[2].undefinedValue: Invalid context value for key 'undefinedValue'. Expected a function call or attribute reference (DM....), but got: undefined",
    );
  });

  describe('xdiff date level inference', () => {
    it('should call createAttributeFromName with inferredDateLevel when ref has no level (DDiff)', () => {
      const createAttributeFromNameMock = vi.mocked(createAttributeFromName) as ReturnType<
        typeof vi.fn
      >;
      createAttributeFromNameMock.mockClear();
      const processedArgs = [
        'AVG DAYS',
        'Avg(DDiff([discharge],[admission]))',
        {
          discharge: 'DM.Commerce.Date',
          admission: 'DM.Commerce.Date.Days',
        },
      ];
      const contextWithDateTime: FunctionContext = {
        ...mockProcessingContext,
        schemaIndex: schemaWithDateTime,
      };

      processCustomFormula(processedArgs, contextWithDateTime);

      const calls = createAttributeFromNameMock.mock.calls;
      const dischargeCall = calls.find((c) => c[0] === 'DM.Commerce.Date');
      const admissionCall = calls.find((c) => c[0] === 'DM.Commerce.Date.Days');
      expect(dischargeCall).toBeDefined();
      expect(defined(dischargeCall, 'dischargeCall')[3]).toEqual({ inferredDateLevel: 'Days' });
      expect(admissionCall).toBeDefined();
      // admission has level in name (.Days); we still pass inferredDateLevel for refs in xdiff, createAttributeFromName uses name's level when present
      expect(defined(admissionCall, 'admissionCall')[3]).toEqual({ inferredDateLevel: 'Days' });
    });

    it('should throw when same ref is used in xdiff calls with conflicting date levels', () => {
      const processedArgs = [
        'Conflicting',
        'Avg(DDiff([x],[a])) + Avg(YDiff([x],[b]))',
        {
          x: 'DM.Commerce.Date',
          a: 'DM.Commerce.Date.Days',
          b: 'DM.Commerce.Date.Years',
        },
      ];
      const contextWithDateTime: FunctionContext = {
        ...mockProcessingContext,
        schemaIndex: schemaWithDateTime,
      };

      expect(() => {
        processCustomFormula(processedArgs, contextWithDateTime);
      }).toThrow(/Reference \[x\] is used in xdiff functions with conflicting date levels/);
    });
  });

  describe('bare datetime context without xdiff', () => {
    it('should call createAttributeFromName without requireExplicitDateLevel for non-xdiff formula', () => {
      const createAttributeFromNameMock = vi.mocked(createAttributeFromName);
      createAttributeFromNameMock.mockClear();
      const processedArgs = ['Date count', 'COUNT([date])', { date: 'DM.Commerce.Date' }];
      const contextWithDateTime: FunctionContext = {
        ...mockProcessingContext,
        schemaIndex: schemaWithDateTime,
      };

      processCustomFormula(processedArgs, contextWithDateTime);

      expect(createAttributeFromNameMock).toHaveBeenCalledWith(
        'DM.Commerce.Date',
        expect.any(Object),
        expect.any(Object),
        undefined,
      );
      expect(createAttributeFromNameMock).not.toHaveBeenCalledWith(
        'DM.Commerce.Date',
        expect.any(Object),
        expect.any(Object),
        REQUIRE_EXPLICIT_DATE_LEVEL,
      );
    });
  });
});
