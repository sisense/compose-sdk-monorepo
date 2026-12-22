/**
 * Tests for custom formula bracket validation
 */
import { describe, expect, it, vi } from 'vitest';

import type { NormalizedTable } from '../../../../types.js';
import { createSchemaIndex } from '../../utils/schema-index.js';
import { getXDiffFormulaFunctions } from '../formula-function-schemas.js';
import {
  extractFunctionArgs,
  extractParenFunctionCalls,
  findUnaggregatedReferences,
  parseXDiffCalls,
  validateCustomFormula,
  validateFormulaReferences,
} from './validate-custom-formula.js';

describe('formula-validation', () => {
  describe('validateFormulaReferences', () => {
    const mockContext = {
      totalRevenue: 'mockMeasure',
      cost: 'mockAttribute',
      categoryFilter: 'mockFilter',
    };

    it('should fail when unused context keys exist (default behavior)', () => {
      const formula = '([totalRevenue] - SUM([cost])) / [totalRevenue]';
      const result = validateFormulaReferences(formula, mockContext);

      expect(result.isValid).toBe(false); // Now fails due to unused context
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('Context keys [categoryFilter] are defined but not used');
      expect(result.references).toEqual(['totalRevenue', 'cost']);
      expect(result.unusedContextKeys).toEqual(['categoryFilter']);
      expect(result.warnings).toEqual([]);
    });

    it('should extract the same de-duplicated references on repeated calls', () => {
      const formula = '[totalRevenue] - [cost] + [totalRevenue] + [categoryFilter]';

      const first = validateFormulaReferences(formula, mockContext);
      const second = validateFormulaReferences(formula, mockContext);

      expect(first.references).toEqual(['totalRevenue', 'cost', 'categoryFilter']);
      expect(second.references).toEqual(first.references);
    });

    it('should detect missing references', () => {
      const formula = '[totalRevenue] + [missingRef] + [cost]';
      const result = validateFormulaReferences(formula, mockContext);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(2); // Missing reference + unused context
      expect(result.errors[0]).toContain('missingRef');
      expect(result.errors[0]).toContain(
        'Available keys: [totalRevenue], [cost], [categoryFilter]',
      );
      expect(result.errors[1]).toContain('Context keys [categoryFilter] are defined but not used');
      expect(result.references).toEqual(['totalRevenue', 'missingRef', 'cost']);
    });

    it('should detect multiple missing references', () => {
      const formula = '[missing1] + [totalRevenue] + [missing2]';
      const result = validateFormulaReferences(formula, mockContext);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(2); // Missing references + unused context
      expect(result.errors[0]).toContain('missing1], [missing2');
      expect(result.errors[0]).toContain('Available keys');
      expect(result.errors[1]).toContain(
        'Context keys [cost], [categoryFilter] are defined but not used',
      );
    });

    it('should handle empty formula', () => {
      const result = validateFormulaReferences('', mockContext);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('Formula cannot be empty');
    });

    it('should allow empty formula when configured', () => {
      const result = validateFormulaReferences('', mockContext, { allowEmptyFormula: true });

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should allow formulas with no references even when context is provided', () => {
      const formula = 'SUM(Revenue) + 100';
      const result = validateFormulaReferences(formula, mockContext);

      // When no bracket references exist, empty context is allowed and unused context is not checked
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
      expect(result.warnings).toHaveLength(1); // Warning about no references
      expect(result.warnings[0]).toContain('No bracket references found');
      expect(result.references).toEqual([]);
    });

    it('should use warning mode instead of errors when configured', () => {
      const formula = '[totalRevenue] + 100';
      const result = validateFormulaReferences(formula, mockContext, {
        errorOnUnusedContext: false, // Use warning mode
        warnUnusedContext: true,
      });

      expect(result.isValid).toBe(true); // Valid when using warnings
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain(
        'Context keys [cost], [categoryFilter] are defined but not used',
      );
      expect(result.errors).toEqual([]);
    });

    it('should disable all unused context checking when configured', () => {
      const formula = '[totalRevenue] + 100';
      const result = validateFormulaReferences(formula, mockContext, {
        errorOnUnusedContext: false,
        warnUnusedContext: false,
      });

      expect(result.isValid).toBe(true);
      expect(result.warnings).toEqual([]);
      expect(result.errors).toEqual([]);
    });

    it('should use custom error prefix', () => {
      const formula = '';
      const result = validateFormulaReferences(formula, mockContext, {
        errorPrefix: 'Custom Prefix',
      });

      expect(result.errors[0]).toContain('Custom Prefix');
    });

    it('should reject empty context when formula has bracket references', () => {
      const formula = '[totalRevenue]';
      const result = validateFormulaReferences(formula, {});

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('Context cannot be empty');
      expect(result.errors[0]).toContain('custom formulas require context definitions');
    });

    it('should allow empty context when formula has no bracket references', () => {
      const formula = 'MOD(10, 7)';
      const result = validateFormulaReferences(formula, {});

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
      expect(result.references).toEqual([]);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain('No bracket references found');
    });

    it('should validate complex nested formula with all context used', () => {
      const complexContext = {
        revenue: 'measure1',
        cost: 'measure2',
      };

      const formula = 'RANK(([revenue] - [cost]) / [revenue], "DESC")';
      const result = validateFormulaReferences(formula, complexContext);

      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['revenue', 'cost']);
      expect(result.unusedContextKeys).toEqual([]);
      expect(result.errors).toEqual([]);
    });

    it('should fail with complex formula that has unused context', () => {
      const complexContext = {
        revenue: 'measure1',
        cost: 'measure2',
        profitMargin: 'measure3', // unused
      };

      const formula = 'RANK(([revenue] - [cost]) / [revenue], "DESC")';
      const result = validateFormulaReferences(formula, complexContext);

      expect(result.isValid).toBe(false);
      expect(result.references).toEqual(['revenue', 'cost']);
      expect(result.unusedContextKeys).toEqual(['profitMargin']);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('Context keys [profitMargin] are defined but not used');
    });

    it('should accept context keys with brackets (consistent with measureFactory.customFormula)', () => {
      const contextWithBrackets = {
        '[revenue]': { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        '[cost]': { function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] },
      };

      const formula = '[revenue] - [cost]';
      const result = validateFormulaReferences(formula, contextWithBrackets, {
        errorOnUnusedContext: false,
        warnUnusedContext: false,
      });

      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['revenue', 'cost']);
      expect(result.errors).toEqual([]);
    });

    it('should match identifiers starting with numbers (e.g. Fusion IDs like 124E5-B6F)', () => {
      const context = {
        '[F328F-D01]': { function: 'measureFactory.customFormula', args: [] },
        '[124E5-B6F]': { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
      };

      const formula = '[F328F-D01]/[124E5-B6F]';
      const result = validateFormulaReferences(formula, context, {
        errorOnUnusedContext: false,
        warnUnusedContext: false,
      });

      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['F328F-D01', '124E5-B6F']);
      expect(result.errors).toEqual([]);
    });

    describe('operator syntax validation', () => {
      it('should fail for COUNT(DISTINCT [date])', () => {
        const formula = 'COUNT(DISTINCT [date])';
        const context = { date: 'DM.Commerce.Date' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('Invalid syntax');
        expect(result.errors[0]).toContain("'DISTINCT'");
        expect(result.errors[0]).toContain(
          'operator cannot be used before bracket reference without parentheses',
        );
      });

      it('should fail for ALL [revenue]', () => {
        const formula = 'ALL [revenue]';
        const context = {
          revenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('Invalid syntax');
        expect(result.errors[0]).toContain("'ALL'");
      });

      it('should fail for SUM(ALL [field])', () => {
        const formula = 'SUM(ALL [field])';
        const context = { field: 'DM.Commerce.Field' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('Invalid syntax');
        expect(result.errors[0]).toContain("'ALL'");
      });

      it('should fail for case-insensitive operators (lowercase)', () => {
        const formula = 'count(distinct [date])';
        const context = { date: 'DM.Commerce.Date' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain("'distinct'");
      });

      it('should fail for case-insensitive operators (mixed case)', () => {
        const formula = 'Distinct [field]';
        const context = {
          field: { function: 'measureFactory.sum', args: ['DM.Commerce.Field'] },
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain("'Distinct'");
      });

      it('should pass for COUNT([date]) - no operator', () => {
        const formula = 'COUNT([date])';
        const context = { date: 'DM.Commerce.Date' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
      });

      it('should pass for ALL([revenue]) - operator has parentheses', () => {
        const formula = 'ALL([revenue])';
        // Use a measure so the formula satisfies the aggregative requirement (ALL is not aggregative)
        const context = {
          revenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
      });

      it('should pass for CASE WHEN expressions (shared formula / Sisense syntax)', () => {
        const formula =
          'COUNT([FFC04-BC7]) / COUNT(CASE WHEN [1FF18-6D2] = 1 THEN [416DE-C53] END)';
        const context = {
          'FFC04-BC7': 'DM.Posts.acceptedanswerid',
          '1FF18-6D2': 'DM.Posts.posttypeid',
          '416DE-C53': 'DM.Posts.id',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
        expect(result.errors.filter((e) => e.includes('WHEN'))).toHaveLength(0);
      });

      it('should pass for COUNT(CASE WHEN ... THEN 1 END) style formulas', () => {
        const formula =
          'COUNT(CASE WHEN [03784-688] = 2 THEN 1 END) * COUNT(CASE WHEN [03784-688] = 3 THEN 1 END) / POWER(SUM([009E4-F42]), 2)';
        const context = {
          '03784-688': 'DM.Votes.votetypeid',
          '009E4-F42': 'DM.Posts.score',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
      });

      it('should pass for CASE WHEN with AND in condition', () => {
        const formula = 'COUNT(CASE WHEN [107A4-FD1] = 0 AND [BA6B5-77B] = 1 THEN 1 END)';
        const context = {
          '107A4-FD1': 'DM.Posts.answercount',
          'BA6B5-77B': 'DM.Posts.posttypeid',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
      });

      it('should pass for CASE WHEN with OR in condition (regression: OR allowlisted)', () => {
        const formula = 'COUNT(CASE WHEN [A] = 1 OR [B] = 2 THEN 1 END)';
        const context = {
          A: 'DM.Some.AttrA',
          B: 'DM.Some.AttrB',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
        expect(result.errors.filter((e) => e.includes('WHEN'))).toHaveLength(0);
      });

      it('should pass for simple CASE [expr] WHEN value THEN result (regression: CASE before bracket)', () => {
        const formula = 'SUM(CASE [X] WHEN 1 THEN 10 WHEN 2 THEN 20 ELSE 0 END)';
        const context = { X: 'DM.Some.Code' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('Invalid syntax'))).toHaveLength(0);
      });
    });

    describe('aggregate function requirement validation', () => {
      it('should fail for [roomNumber] + [bedCount] - no function calls', () => {
        const formula = '[roomNumber] + [bedCount]';
        const context = { roomNumber: 'DM.Rooms.Room_number', bedCount: 'DM.Rooms.Bed_count' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail for [revenue] - [cost] - no function calls', () => {
        const formula = '[revenue] - [cost]';
        const context = { revenue: 'DM.Commerce.Revenue', cost: 'DM.Commerce.Cost' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail for [field] - single bracket reference without function call', () => {
        const formula = '[field]';
        const context = { field: 'DM.Commerce.Field' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail when any ref is raw attribute and no aggregative call - mix of measure and raw', () => {
        const formula = '([totalRevenue] - [cost]) / [totalRevenue]';
        const context = {
          totalRevenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
          cost: 'DM.Commerce.Cost',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
        expect(result.errors[0]).toContain('[cost]');
        expect(result.errors[0]).toContain('raw attributes');
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should pass for SUM([revenue]) - has function call', () => {
        const formula = 'SUM([revenue])';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregate function calls'))).toHaveLength(0);
      });

      it('should fail for SUM([revenue]) + [cost] - [cost] is outside the aggregation', () => {
        const formula = 'SUM([revenue]) + [cost]';
        const context = { revenue: 'DM.Commerce.Revenue', cost: 'DM.Commerce.Cost' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('[cost] point to raw attributes');
        expect(result.errors[0]).not.toContain('[revenue]');
      });

      it('should fail for [revenue] - SUM([qty] * [cost]) - un-aggregated raw ref mixed with an aggregation', () => {
        const formula = '[revenue] - SUM([qty] * [cost])';
        const context = {
          revenue: 'DM.Commerce.Revenue',
          qty: 'DM.Commerce.Quantity',
          cost: 'DM.Commerce.Cost',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('[revenue] point to raw attributes');
      });

      it('should fail when a raw ref is aggregated in one place but not another', () => {
        const formula = '(SUM([revenue]) - [revenue]) / SUM([revenue])';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors[0]).toContain('[revenue] point to raw attributes');
      });

      it('should pass for SUM([revenue]) - SUM([qty] * [cost]) - every raw ref aggregated', () => {
        const formula = 'SUM([revenue]) - SUM([qty] * [cost])';
        const context = {
          revenue: 'DM.Commerce.Revenue',
          qty: 'DM.Commerce.Quantity',
          cost: 'DM.Commerce.Cost',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
      });

      it('should pass for [totalRevenue] - SUM([cost]) - un-aggregated ref is a nested measure', () => {
        const formula = '[totalRevenue] - SUM([cost])';
        const context = {
          totalRevenue: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
          cost: 'DM.Commerce.Cost',
        };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
      });

      it('should pass for CONTRIBUTION(SUM([revenue])) - aggregation nested in a scalar function', () => {
        const formula = 'CONTRIBUTION(SUM([revenue]))';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
      });

      it('should pass for ANYVALUE([x]) - schema-registered aggregative function', () => {
        const result = validateFormulaReferences('SUM([y]) + ANYVALUE([x])', {
          x: 'DM.Commerce.X',
          y: 'DM.Commerce.Y',
        });

        expect(result.isValid).toBe(true);
      });

      it('should flag an un-aggregated time-diff call - the engine requires an aggregation around it', () => {
        expect([...findUnaggregatedReferences('DDIFF([a], [b])')]).toEqual(['a', 'b']);
        expect([...findUnaggregatedReferences('SUM([y]) / DDIFF([a], [b])')]).toEqual(['a', 'b']);
        expect([...findUnaggregatedReferences('AVG(DDIFF([a], [b]))')]).toEqual([]);
      });

      it('should pass for RANK partition attributes - raw groupBy args are valid', () => {
        const result = validateFormulaReferences('RANK(SUM([rev]), "ASC", "1224", [category])', {
          rev: 'DM.Commerce.Revenue',
          category: 'DM.Category.Category',
        });

        expect(result.isValid).toBe(true);
      });

      it('should still flag a raw RANK measure argument', () => {
        expect([...findUnaggregatedReferences('RANK([rev], "ASC", "1224", [category])')]).toEqual([
          'rev',
        ]);
      });

      it('should flag a RANK partition ref that is also used raw elsewhere', () => {
        expect([
          ...findUnaggregatedReferences('RANK(SUM([rev]), "ASC", "1224", [cat]) + [cat]'),
        ]).toEqual(['cat']);
      });

      it('should pass measured-value filters - ALL, PREV and tuple filter arguments are dimensions', () => {
        const rev = 'DM.Commerce.Revenue';
        const cases = [
          { formula: '(SUM([rev]), ALL([cat]))', context: { rev, cat: 'DM.Category.Category' } },
          { formula: '(SUM([rev]), PREV([yr], 1))', context: { rev, yr: 'DM.Commerce.Date' } },
          { formula: '(SUM([rev]), [cat])', context: { rev, cat: 'DM.Category.Category' } },
        ];
        for (const { formula, context } of cases) {
          expect(validateFormulaReferences(formula, context).errors).toEqual([]);
        }
      });

      it('should still flag a raw measure inside a measured-value tuple', () => {
        expect([...findUnaggregatedReferences('([rev], [cat])')]).toEqual(['rev']);
      });

      it('should not count NOAGGFUNCTION as an aggregation', () => {
        const result = validateFormulaReferences('NOAGGFUNCTION([x])', { x: 'DM.Commerce.X' });

        expect(result.isValid).toBe(false);
        expect(result.errors[0]).toContain('[x] point to raw attributes');
      });

      it('should not blame other functions when the formula already aggregates', () => {
        const result = validateFormulaReferences('SUM([y]) / ABS([a])', {
          y: 'DM.Commerce.Y',
          a: 'DM.Commerce.A',
        });

        expect(result.errors[0]).not.toContain('ABS is not an aggregative function');
        expect(result.errors[0]).toContain('[a] point to raw attributes');
      });

      // Shapes taken from real dashboard formulas: measured values must keep passing, and raw refs
      // outside an aggregation must keep failing (the engine returns no rows for them)
      it.each([
        ['([m], [d])', []],
        ['([m], ALL([d]))', []],
        ['([m], ALL([d]), [e])', []],
        ['([m]) / ([m], ALL([d]), [e]) * 100', []],
        ['([m], Next([d], 2))', []],
        ['([m], Prev([d], 2))', []],
        ['([m], Now([d]))', []],
        ['(PastYear([m]), [d])', []],
        ['RANK([m], "ASC", "1224", [d], [e])', []],
        ['[x] - SUM([y])', ['x']],
        ['[x] / [y]', ['x', 'y']],
        ['IF([x] > 100, 1, 0)', ['x']],
        ['DDIFF([x], [y])', ['x', 'y']],
      ])(
        'should validate dashboard formula shape %s (raw refs flagged: %j)',
        (formula, expectedRawRefs) => {
          const all = {
            m: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
            d: 'DM.Category.Category',
            e: 'DM.Commerce.Gender',
            x: 'DM.Commerce.Revenue',
            y: 'DM.Commerce.Cost',
          };
          const used = new Set([...formula.matchAll(/\[(\w+)\]/g)].map((match) => match[1]));
          const context = Object.fromEntries(Object.entries(all).filter(([key]) => used.has(key)));
          const result = validateFormulaReferences(formula, context);
          const rawError = result.errors.find((error) => error.includes('point to raw attributes'));
          const flaggedRefs = [
            ...((rawError ?? '').split('Bracket reference(s)')[1]?.matchAll(/\[(\w+)\]/g) ?? []),
          ].map((match) => match[1]);

          expect(flaggedRefs.sort()).toEqual(expectedRawRefs);
          expect(result.isValid).toBe(expectedRawRefs.length === 0);
          // A raw-ref failure must be the only error, and a passing shape must have none
          expect(result.errors).toHaveLength(expectedRawRefs.length === 0 ? 0 : 1);
        },
      );

      it('should ignore bracket text inside quoted strings when checking aggregation', () => {
        expect([...findUnaggregatedReferences("SUM([revenue]) + '[cost]'")]).toEqual([]);
      });

      it('should pass for SUM([revenue]) / COUNT([date]) - has function calls', () => {
        const formula = 'SUM([revenue]) / COUNT([date])';
        const context = { revenue: 'DM.Commerce.Revenue', date: 'DM.Commerce.Date' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregate function calls'))).toHaveLength(0);
      });

      it('should pass for VAR([cost]) - statistical aggregative function on raw attribute', () => {
        const formula = 'VAR([cost])';
        const context = { cost: 'DM.commerce.cost' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
      });

      it('should pass for STDEV([cost]) - statistical aggregative function on raw attribute', () => {
        const formula = 'STDEV([cost])';
        const context = { cost: 'DM.commerce.cost' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
      });

      it('should pass for VARP([cost]) and STDEVP([brandId]) in separate formulas', () => {
        const formulas = [
          { formula: 'VARP([cost])', context: { cost: 'DM.commerce.cost' } },
          { formula: 'STDEVP([brandId])', context: { brandId: 'DM.commerce.Brand ID' } },
        ];

        for (const { formula, context } of formulas) {
          const result = validateFormulaReferences(formula, context);
          expect(result.isValid).toBe(true);
          expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
        }
      });

      // Only known Sisense aggregative functions (SUM, AVG, etc.) satisfy the rule; unknown
      // function names do not count as aggregative.
      it('should fail for CustomFunc([revenue]) - unknown function is not aggregative', () => {
        const formula = 'CustomFunc([revenue])';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail for CustomFunc1(CustomFunc2([revenue])) - nested unknown functions', () => {
        const formula = 'CustomFunc1(CustomFunc2([revenue]))';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail for ABS([revenue]) - non-aggregative function with raw attribute ref', () => {
        const formula = 'ABS([revenue])';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('ABS is not an aggregative function');
        expect(result.errors[0]).toContain('[revenue]');
        expect(result.errors[0]).toContain('raw attributes');
      });

      it('should fail for IF([x] > 0, 1, 0) - non-aggregative function with raw attribute ref', () => {
        const formula = 'IF([x] > 0, 1, 0)';
        const context = { x: 'DM.Some.Attr' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should fail for ROUND([cost], 2) - non-aggregative function with raw attribute ref', () => {
        const formula = 'ROUND([cost], 2)';
        const context = { cost: 'DM.Commerce.Cost' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('aggregative function');
      });

      it('should pass for ABS(SUM([revenue])) - aggregative call wraps raw attribute ref', () => {
        const formula = 'ABS(SUM([revenue]))';
        const context = { revenue: 'DM.Commerce.Revenue' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregate function calls'))).toHaveLength(0);
      });

      it('should pass for MOD(10, 7) - no bracket references, function call not required', () => {
        const formula = 'MOD(10, 7)';
        const result = validateFormulaReferences(formula, {});

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregate function calls'))).toHaveLength(0);
      });

      it('should pass for Percentile([x], 0.9) - statistical aggregation over a raw attribute', () => {
        const formula = 'Percentile([x], 0.9)';
        const context = { x: 'DM.Commerce.mrs_count' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
      });

      it('should pass for Quartile([x], 1) - statistical aggregation over a raw attribute', () => {
        const formula = 'Quartile([x], 1)';
        const context = { x: 'DM.Commerce.mrs_count' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
      });

      it('should pass for Mode([x]) - statistical aggregation over a raw attribute', () => {
        const formula = 'Mode([x])';
        const context = { x: 'DM.Commerce.mrs_count' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('aggregative function'))).toHaveLength(0);
      });

      it('should still fail for LARGEST([x], 2) - unsupported statistical function', () => {
        const formula = 'LARGEST([x], 2)';
        const context = { x: 'DM.Commerce.mrs_count' };
        const result = validateFormulaReferences(formula, context);

        expect(result.isValid).toBe(false);
        expect(
          result.errors.some((e) => e.includes('LARGEST') && e.includes('not supported')),
        ).toBe(true);
      });
    });
  });

  describe('validateFormulaReferencesOrThrow', () => {
    const mockContext = {
      totalRevenue: 'mockMeasure',
      cost: 'mockAttribute',
    };

    it('should not throw for valid formula', () => {
      const formula = 'SUM([totalRevenue]) + SUM([cost])';
      expect(() => {
        validateCustomFormula(formula, mockContext);
      }).not.toThrow();
    });

    it('should throw for invalid formula', () => {
      const formula = '[totalRevenue] + [missingRef]';
      expect(() => {
        validateCustomFormula(formula, mockContext);
      }).toThrow('missingRef');
    });

    it('should throw for empty formula', () => {
      expect(() => {
        validateCustomFormula('', mockContext);
      }).toThrow('Formula cannot be empty');
    });

    it('should throw for unused context keys (default behavior)', () => {
      const formula = '[totalRevenue] + 100'; // cost is unused
      expect(() => {
        validateCustomFormula(formula, mockContext);
      }).toThrow('Context keys [cost] are defined but not used in formula');
    });

    it('should log warnings when error mode disabled', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const formula = '[totalRevenue] + 100'; // cost is unused
      validateCustomFormula(formula, mockContext, {
        errorOnUnusedContext: false,
        warnUnusedContext: true,
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Formula validation warnings:',
        expect.stringContaining('not used in formula'),
      );

      consoleSpy.mockRestore();
    });

    it('should include custom error prefix in thrown errors', () => {
      const formula = '[missingRef]';
      expect(() => {
        validateCustomFormula(formula, mockContext, {
          errorPrefix: 'Custom Test Error',
        });
      }).toThrow('Custom Test Error');
    });

    it('should throw for empty context when formula has bracket references', () => {
      const formula = '[totalRevenue]';
      expect(() => {
        validateCustomFormula(formula, {});
      }).toThrow('Context cannot be empty');
    });

    it('should not throw for empty context when formula has no bracket references', () => {
      const formula = 'MOD(10, 7)';
      expect(() => {
        validateCustomFormula(formula, {});
      }).not.toThrow();
    });
  });

  describe('edge cases', () => {
    it('should handle formulas with special characters', () => {
      const formula = '[ref-with-dash] + [ref.with.dots] + [ref_with_underscore]';
      const context = {
        'ref-with-dash': 'value1',
        'ref.with.dots': 'value2',
        ref_with_underscore: 'value3',
      };

      const result = validateFormulaReferences(formula, context);
      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['ref-with-dash', 'ref.with.dots', 'ref_with_underscore']);
    });

    it('should handle whitespace around brackets', () => {
      const formula = '  [totalRevenue]  +  [cost]  ';
      const context = { totalRevenue: 'value1', cost: 'value2' };

      // Whitespace around brackets is fine
      const result = validateFormulaReferences(formula, context);
      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['totalRevenue', 'cost']);
    });

    it('should reject whitespace inside brackets', () => {
      const formula = '[ totalRevenue ] + [cost]';
      const context = { totalRevenue: 'value1', cost: 'value2' };

      // Whitespace inside brackets should not be recognized as valid references
      // Our regex correctly ignores [ totalRevenue ] and only recognizes [cost]
      const result = validateFormulaReferences(formula, context);

      expect(result.isValid).toBe(false); // Invalid due to unused 'totalRevenue' context
      expect(result.references).toEqual(['cost']); // [ totalRevenue ] is ignored
      expect(result.errors).toHaveLength(1); // Error about unused 'totalRevenue' in context
      expect(result.errors[0]).toContain('Context keys [totalRevenue] are defined but not used');
    });

    it('should handle very long formulas', () => {
      const longFormula = Array(50).fill('[totalRevenue]').join(' + ');
      const context = { totalRevenue: 'value1' };

      const result = validateFormulaReferences(longFormula, context);
      expect(result.isValid).toBe(true);
      expect(result.references).toEqual(['totalRevenue']);
    });

    describe('formula function arity and unsupported', () => {
      it('should reject SUM with three comma-separated arguments (BE#600561 style)', () => {
        const formula = 'SUM([date], [country], MAX([cost]))';
        const context = {
          date: 'DM.commerce.Date.Days',
          country: 'DM.commerce.Country ID',
          cost: 'DM.commerce.cost',
        };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.includes('SUM') && e.includes('1 or 2'))).toBe(true);
      });

      it('should accept SUM with one nested MAX argument', () => {
        const formula = 'SUM(MAX([cost]))';
        const context = { cost: 'DM.commerce.cost' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(true);
      });

      it('should accept SUM with two arguments', () => {
        const formula = 'SUM([a], MAX([b]))';
        const context = { a: 'DM.T.C1', b: 'DM.T.C2' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(true);
      });

      it('should reject unsupported LARGEST before aggregative messaging', () => {
        const formula = 'LARGEST([x], 1)';
        const context = { x: 'DM.T.Col' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(
          result.errors.some((e) => e.includes('LARGEST') && e.includes('not supported')),
        ).toBe(true);
      });

      it('should reject unsupported CORREL', () => {
        const formula = 'CORREL([a], [b])';
        const context = { a: 'DM.T.C1', b: 'DM.T.C2' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.includes('CORREL') && e.includes('not supported'))).toBe(
          true,
        );
      });

      it('should reject QUARTILE with too few arguments', () => {
        const formula = 'QUARTILE([x])';
        const context = { x: 'DM.T.C' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.includes('QUARTILE') && e.includes('2 or 3'))).toBe(
          true,
        );
      });

      it('should reject CONCAT with one argument', () => {
        const formula = 'CONCAT([a])';
        const context = { a: 'DM.T.C' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.includes('CONCAT') && e.includes('at least 2'))).toBe(
          true,
        );
      });

      it('should not treat CORREL inside a quoted string as a function call', () => {
        const formula = "SUM([a]) + 'CORREL([b])'";
        const context = { a: 'DM.T.C1', b: 'DM.T.C2' };
        const result = validateFormulaReferences(formula, context, {
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.errors.some((e) => e.includes('CORREL') && e.includes('not supported'))).toBe(
          false,
        );
      });

      it('extractParenFunctionCalls should count nested calls separately', () => {
        const calls = extractParenFunctionCalls('SUM([a], MAX([b]))');
        const byName = Object.fromEntries(calls.map((c) => [c.name, c.argCount]));
        expect(byName.SUM).toBe(2);
        expect(byName.MAX).toBe(1);
      });
    });

    describe('parseXDiffCalls', () => {
      const timeDiffNames = getXDiffFormulaFunctions();

      it('should return empty array for empty formula', () => {
        expect(parseXDiffCalls('', timeDiffNames)).toEqual([]);
      });

      it('should return empty array when no xdiff pattern matches', () => {
        expect(parseXDiffCalls('SUM([a]) + AVG([b])', timeDiffNames)).toEqual([]);
      });

      it('should extract single DDIFF call', () => {
        const result = parseXDiffCalls('DDIFF([Leave Time], [Enter Time])', timeDiffNames);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          functionName: 'DDIFF',
          ref1: 'Leave Time',
          ref2: 'Enter Time',
        });
      });

      it('should extract multiple xdiff calls (case-insensitive)', () => {
        const result = parseXDiffCalls(
          'Avg(ddiff([end], [start])) + SUM(ydiff([a], [b]))',
          timeDiffNames,
        );
        expect(result).toHaveLength(2);
        expect(result[0].functionName).toBe('DDIFF');
        expect(result[0].ref1).toBe('end');
        expect(result[0].ref2).toBe('start');
        expect(result[1].functionName).toBe('YDIFF');
        expect(result[1].ref1).toBe('a');
        expect(result[1].ref2).toBe('b');
      });
    });

    describe('xdiff validation', () => {
      const tablesWithDateTime: NormalizedTable[] = [
        {
          name: 'Commerce',
          columns: [
            {
              name: 'Date',
              dataType: 'datetime',
              expression: '[Commerce.Date]',
              description: 'Date',
            },
            {
              name: 'Category',
              dataType: 'text',
              expression: '[Commerce.Category]',
              description: 'Category',
            },
          ],
        },
      ];
      const schemaIndex = createSchemaIndex(tablesWithDateTime);

      it('should error when xdiff arg points to measure', () => {
        const formula = 'Avg(DDIFF([end], [start]))';
        const context = {
          end: 'DM.Commerce.Date.Days',
          start: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.includes('points to a measure'))).toBe(true);
        expect(result.errors.some((e) => e.includes('DDIFF'))).toBe(true);
      });

      it('should error when schemaIndex present and ref is non-datetime column', () => {
        const formula = 'Avg(DDIFF([cat], [date]))';
        const context = {
          cat: 'DM.Commerce.Category',
          date: 'DM.Commerce.Date.Days',
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(
          result.errors.some((e) => e.includes('non-datetime') || e.includes('Category')),
        ).toBe(true);
      });

      it('should error when date level does not match xdiff function', () => {
        const formula = 'Avg(DDIFF([a], [b]))';
        const context = {
          a: 'DM.Commerce.Date.Years',
          b: 'DM.Commerce.Date.Days',
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(
          result.errors.some(
            (e) =>
              e.includes('expects date level') &&
              e.includes('Days') &&
              (e.includes('Years') || e.includes("'Years'")),
          ),
        ).toBe(true);
      });

      it('should pass when both refs are datetime with correct level', () => {
        const formula = 'Avg(DDIFF([end], [start]))';
        const context = {
          end: 'DM.Commerce.Date.Days',
          start: 'DM.Commerce.Date.Days',
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(true);
        expect(result.errors.filter((e) => e.includes('DDIFF'))).toHaveLength(0);
      });

      it('should pass when ref has no level (inference left to translation)', () => {
        const formula = 'Avg(DDIFF([end], [start]))';
        const context = {
          end: 'DM.Commerce.Date',
          start: 'DM.Commerce.Date',
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(true);
      });

      it('should push parse error when table not found (schemaIndex present)', () => {
        const formula = 'Avg(DDIFF([a], [b]))';
        const context = {
          a: 'DM.NonExistentTable.Col.Days',
          b: 'DM.Commerce.Date.Days',
        };
        const result = validateFormulaReferences(formula, context, {
          schemaIndex,
          errorOnUnusedContext: false,
          warnUnusedContext: false,
        });
        expect(result.isValid).toBe(false);
        expect(
          result.errors.some((e) => e.includes('not found') || e.includes('NonExistentTable')),
        ).toBe(true);
      });
    });

    describe('PERCENTILE / QUARTILE parameter range validation', () => {
      const noCtxOpts = { errorOnUnusedContext: false, warnUnusedContext: false };

      describe('extractFunctionArgs', () => {
        it('should extract args from a single PERCENTILE call', () => {
          expect(extractFunctionArgs('PERCENTILE([x], 0.9)', 'PERCENTILE')).toEqual([
            ['[x]', '0.9'],
          ]);
        });

        it('should be case-insensitive', () => {
          expect(extractFunctionArgs('percentile([x], 0.5)', 'PERCENTILE')).toEqual([
            ['[x]', '0.5'],
          ]);
        });

        it('should return empty array when function not present', () => {
          expect(extractFunctionArgs('SUM([x])', 'PERCENTILE')).toEqual([]);
        });

        it('should extract multiple calls', () => {
          const args = extractFunctionArgs(
            'PERCENTILE([x], 0.1) + PERCENTILE([y], 0.9)',
            'PERCENTILE',
          );
          expect(args).toHaveLength(2);
          expect(args[0][1]).toBe('0.1');
          expect(args[1][1]).toBe('0.9');
        });

        it('should ignore PERCENTILE call inside a quoted string', () => {
          expect(extractFunctionArgs("SUM([a]) + 'PERCENTILE([x], 2)'", 'PERCENTILE')).toEqual([]);
        });
      });

      describe('PERCENTILE range', () => {
        it('should pass for percentile = 0', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], 0)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(true);
        });

        it('should pass for percentile = 1', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], 1)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(true);
        });

        it('should pass for percentile = 0.75', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], 0.75)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(true);
        });

        it('should error for percentile = 1.5 (above 1)', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], 1.5)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(false);
          expect(result.errors.some((e) => e.includes('PERCENTILE') && e.includes('[0, 1]'))).toBe(
            true,
          );
        });

        it('should error for percentile = -0.1 (below 0)', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], -0.1)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(false);
          expect(result.errors.some((e) => e.includes('PERCENTILE') && e.includes('[0, 1]'))).toBe(
            true,
          );
        });

        it('should skip non-literal second arg (bracket ref)', () => {
          const result = validateFormulaReferences(
            'PERCENTILE([x], [p])',
            { x: 'mockMeasure', p: 'mockMeasure' },
            noCtxOpts,
          );
          // [p] is NaN as a number — skip the range check
          expect(result.errors.some((e) => e.includes('[0, 1]'))).toBe(false);
        });

        it('should not validate PERCENTILE range inside a quoted string', () => {
          const result = validateFormulaReferences(
            "SUM([a]) + 'PERCENTILE([x], 2)'",
            { a: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.errors.some((e) => e.includes('PERCENTILE') && e.includes('[0, 1]'))).toBe(
            false,
          );
        });
      });

      describe('QUARTILE range', () => {
        it('should pass for quartile = 0', () => {
          const result = validateFormulaReferences(
            'QUARTILE([x], 0)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(true);
        });

        it('should pass for quartile = 4', () => {
          const result = validateFormulaReferences(
            'QUARTILE([x], 4)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(true);
        });

        it('should error for quartile = 5 (above 4)', () => {
          const result = validateFormulaReferences(
            'QUARTILE([x], 5)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(false);
          expect(result.errors.some((e) => e.includes('QUARTILE') && e.includes('[0, 4]'))).toBe(
            true,
          );
        });

        it('should error for quartile = -1 (below 0)', () => {
          const result = validateFormulaReferences(
            'QUARTILE([x], -1)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(false);
          expect(result.errors.some((e) => e.includes('QUARTILE') && e.includes('[0, 4]'))).toBe(
            true,
          );
        });

        it('should error for non-integer quartile = 1.5', () => {
          const result = validateFormulaReferences(
            'QUARTILE([x], 1.5)',
            { x: 'mockMeasure' },
            noCtxOpts,
          );
          expect(result.isValid).toBe(false);
          expect(result.errors.some((e) => e.includes('QUARTILE') && e.includes('[0, 4]'))).toBe(
            true,
          );
        });
      });
    });
  });
});
