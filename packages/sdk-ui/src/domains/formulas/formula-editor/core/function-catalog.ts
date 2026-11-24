/* eslint-disable sonarjs/no-duplicate-string -- a transcribed data table: many functions genuinely take `( <numeric value> )`, and hoisting each repeated signature to a constant would hide what each entry says. */
import type { FormulaColumn, FormulaColumnType, FunctionEntry, FunctionGroup } from '../types';

/**
 * The formula function catalogue — Fusion's own, not a curated subset.
 *
 * Transcribed from Fusion's own formula editor — its function grammar for the signatures and
 * grouping, its translations for the display names and descriptions, plus which functions
 * a Live model supports and which ones each output type offers. **118 functions in 5 groups**.
 *
 * The examples are not Fusion's: each one is a formula on Sisense's sample models (Sample ECommerce,
 * and Sample Healthcare for the date differences) that the server parses.
 *
 * Two oddities are the source's, kept deliberately so this stays a transcription rather than an
 * opinion: `Sum` sits in Math while `Average` sits in Statistical, and `Count` counts UNIQUE values
 * while `Count All` counts rows — the names say the opposite of what they do.
 */
export const defaultFunctionCatalog: FunctionEntry[] = [
  // --- statistical ---
  {
    name: 'Avg',
    displayName: 'Average',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )', example: 'Avg([Revenue])' },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the average of the aggregation values over the members of the group-by field.',
        example: 'Avg([Brand], SUM([Revenue]))',
      },
    ],
    description: 'Calculates the mean average of the given values.',
    example: 'Avg([Revenue])',
  },
  {
    name: 'Contribution',
    displayName: 'Contribution',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Calculates the percentage of total.',
    example: 'Contribution(SUM([Revenue]))',
  },
  {
    name: 'CORREL',
    displayName: 'Correlation',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )', example: 'CORREL([Revenue], [Cost])' },
      {
        params: '( <group by field>, <aggregation A>, <aggregation B> )',
        description:
          'Returns the correlation coefficient of two aggregations over the members of the group-by field.',
        example: 'CORREL([Brand], AVG([Revenue]), AVG([Cost]))',
      },
    ],
    description: 'Returns the correlation coefficient of two numeric fields.',
    example: 'CORREL([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'Count',
    displayName: 'Count',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )', example: 'Count([Brand])' },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the number of unique aggregation values over the members of the group-by field.',
        example: 'Count([Brand], SUM([Quantity]))',
      },
    ],
    description: 'Counts the number of unique values within the given values.',
    example: 'Count([Brand])',
  },
  {
    name: 'DupCount',
    displayName: 'Count All',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the actual item count of the given list of items, including duplicates.',
    example: 'DupCount([Quantity])',
  },
  {
    name: 'COVARP',
    displayName: 'Covariance (Population)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )', example: 'COVARP([Revenue], [Cost])' },
      {
        params: '( <group by field>, <aggregation A>, <aggregation B> )',
        description:
          'Returns the population covariance of two aggregations over the members of the group-by field.',
        example: 'COVARP([Brand], SUM([Revenue]), SUM([Cost]))',
      },
    ],
    description: 'Returns the population covariance of numeric field A and numeric field B.',
    example: 'COVARP([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'COVAR',
    displayName: 'Covariance (Sample)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )', example: 'COVAR([Revenue], [Cost])' },
      {
        params: '( <group by field>, <aggregation A>, <aggregation B> )',
        description:
          'Returns the sample covariance of two aggregations over the members of the group-by field.',
        example: 'COVAR([Brand], SUM([Revenue]), SUM([Cost]))',
      },
    ],
    description: 'Returns the sample covariance of numeric field A and numeric field B.',
    example: 'COVAR([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'EXPONDIST',
    displayName: 'Exponential Distribution',
    group: 'statistical',
    signatures: [{ params: '( <numeric value>, <lambda>, <cumulative> )' }],
    description:
      'Returns the exponential distribution for a given value and a supplied lambda. Cumulative TRUE = distribution function, FALSE = density.',
    example: 'EXPONDIST(AVG([Quantity]), 2, FALSE)',
    live: false,
  },
  {
    name: 'INTERCEPT',
    displayName: 'Intercept',
    group: 'statistical',
    signatures: [{ params: '( <field>, <numeric value> )' }],
    description:
      'Returns the intercept of the linear regression line through a series of x- and y-values. Both arguments are numeric fields, not aggregations; date fields are not supported.',
    example: 'INTERCEPT([Quantity], [Revenue])',
    live: false,
  },
  {
    name: 'LARGEST',
    displayName: 'Largest',
    group: 'statistical',
    signatures: [{ params: '( <numeric field>, <k> )' }],
    description: 'Returns the k-th largest value in a field.',
    example: 'LARGEST([Revenue], 2)',
    live: false,
  },
  {
    name: 'MAX',
    displayName: 'Maximum',
    group: 'statistical',
    signatures: [
      {
        params: '( <numeric field> )',
        description: 'Returns the maximum value among the given values.',
        example: 'MAX([Revenue])',
      },
      {
        params: '( <date field> )',
        description: 'Returns the latest date among the given dates.',
        example: 'MAX([Date])',
      },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the largest aggregation value over the members of the group-by field.',
        example: 'MAX([Brand], SUM([Revenue]))',
      },
    ],
    description:
      'Returns the maximum value among the given values; on a date field, the latest date.',
    example: 'MAX([Revenue])',
  },
  {
    name: 'MEDIAN',
    displayName: 'Median',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Calculates the median of the given values.',
    example: 'MEDIAN([Revenue])',
    live: 'newTranslation',
  },
  {
    name: 'MIN',
    displayName: 'Minimum',
    group: 'statistical',
    signatures: [
      {
        params: '( <numeric field> )',
        description: 'Returns the minimum value among the given values.',
        example: 'MIN([Revenue])',
      },
      {
        params: '( <date field> )',
        description: 'Returns the earliest date among the given dates.',
        example: 'MIN([Date])',
      },
      {
        params: '( <group by field>, <aggregation> )',
        description: 'Returns the minimal aggregation value from all aggregated group-by members.',
        example: 'MIN([Brand], SUM([Revenue]))',
      },
    ],
    description:
      'Returns the minimum value among the given values; on a date field, the earliest date.',
    example: 'MIN([Date])',
  },
  {
    name: 'MODE',
    displayName: 'Mode',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the most frequently occurring value in a field.',
    example: 'MODE([Quantity])',
    live: 'newTranslation',
  },
  {
    name: 'NORMDIST',
    displayName: 'Normal Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <mean>, <standard_dev>, <cumulative> )' }],
    description:
      'Returns the normal distribution for a given value, mean and standard deviation. Cumulative TRUE = cumulative distribution function, FALSE = probability density function.',
    example:
      'NORMDIST(SUM([Revenue]), (AVG([Revenue]), ALL([Revenue])), (STDEV([Revenue]), ALL([Revenue])), FALSE)',
    live: false,
  },
  {
    name: 'PERCENTILE',
    displayName: 'Percentile',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field>, <k> )', example: 'PERCENTILE([Cost], 0.8)' },
      {
        params: '( <group by field>, AGG( <field> ), <k> )',
        description:
          'Returns the k-th percentile of the aggregation values over the members of the group-by field. k is any number between 0 and 1 inclusive.',
        example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
      },
    ],
    description:
      'Returns the k-th percentile value from the given field. k is any number between 0 and 1 inclusive.',
    example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
    live: 'newTranslation',
  },
  {
    name: 'POISSONDIST',
    displayName: 'Poisson Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <mean>, <cumulative> )' }],
    description:
      'Returns the Poisson distribution for a given value and a supplied distribution mean. Cumulative TRUE = cumulative distribution function, FALSE = probability mass function.',
    example: 'POISSONDIST(SUM([Quantity]), (AVG([Quantity]), ALL([Quantity])), FALSE)',
    live: false,
  },
  {
    name: 'QUARTILE',
    displayName: 'Quartile',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field>, <k> )', example: 'QUARTILE([Cost], 3)' },
      {
        params: '( <group by field>, AGG( <field> ), <k> )',
        description:
          'Returns the k-th quartile of the aggregation values over the members of the group-by field.',
        example: 'QUARTILE([Brand], SUM([Cost]), 3)',
      },
    ],
    description:
      'Returns the k-th quartile for the given field. k = 0 min, 1 = 25th, 2 = median, 3 = 75th, 4 = max.',
    example: 'QUARTILE([Cost], 3)',
    live: 'newTranslation',
  },
  {
    name: 'RANK',
    displayName: 'Rank',
    group: 'statistical',
    signatures: [
      {
        params: '( <aggregation>, [ASC/DESC], [Rank Type] )',
        example: 'RANK(SUM([Cost]), "ASC", "1224")',
      },
      {
        params: '( <aggregation>, [ASC/DESC], [Rank Type], [<group by field 1>, …] )',
        description: 'Returns the rank of a value within each member of the group-by fields.',
        example: 'RANK(SUM([Cost]), "DESC", "1224", [Category])',
      },
    ],
    description: 'Returns the rank of a value in a list of values.',
    note: '[ASC/DESC] optional, ascending by default. [Rank Type] optional, standard competition ranking (“1224”) by default; also “1334”, “1223”, “1234”. Group-by fields must also be dimensions of the widget.',
    example: 'RANK(SUM([Cost]), "ASC", "1224")',
    live: 'newTranslation',
  },
  {
    name: 'SKEWP',
    displayName: 'Skew (Population)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )', example: 'SKEWP([Revenue])' },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the skewness of the distribution of the aggregation values over the members of the group-by field, in the population.',
        example: 'SKEWP([Brand], SUM([Revenue]))',
      },
    ],
    description:
      'Returns the skewness of the distribution of a given value in the population. With a group-by field, of the aggregation over its members.',
    example: 'SKEWP([Revenue])',
    live: false,
  },
  {
    name: 'SKEW',
    displayName: 'Skew (Sample)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )', example: 'SKEW([Revenue])' },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the skewness of the distribution of the aggregation values over the members of the group-by field.',
        example: 'SKEW([Brand], SUM([Revenue]))',
      },
    ],
    description:
      'Returns the skewness of the distribution of a given value (sample). With a group-by field, of the aggregation over its members.',
    example: 'SKEW([Revenue])',
    live: false,
  },
  {
    name: 'SLOPE',
    displayName: 'Slope',
    group: 'statistical',
    signatures: [{ params: '( <field>, <numeric value> )' }],
    description:
      'Returns the slope of the linear regression line through a series of x- and y-values. Both arguments are numeric fields, not aggregations; date fields are not supported.',
    example: 'SLOPE([Quantity], [Revenue])',
    live: false,
  },
  {
    name: 'STDEVP',
    displayName: 'Standard Deviation (Population)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the standard deviation of the given values (population).',
    example: 'STDEVP([Revenue])',
  },
  {
    name: 'STDEV',
    displayName: 'Standard Deviation (Sample)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the standard deviation of the given values (sample).',
    example: 'STDEV([Revenue])',
  },
  {
    name: 'TDIST',
    displayName: 'T Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <degrees_freedom>, <cumulative> )' }],
    description:
      "Returns the student's T-distribution for a given value and a number of degrees of freedom (at least 1). Cumulative TRUE = cumulative distribution function, FALSE = probability density function.",
    example: 'TDIST(SUM([Revenue]), 3, TRUE)',
    live: false,
  },
  {
    name: 'VARP',
    displayName: 'Variance (Population)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the variance of the given values (population).',
    example: 'VARP([Revenue])',
    live: 'newTranslation',
  },
  {
    name: 'VAR',
    displayName: 'Variance (Sample)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the variance of the given values (sample).',
    example: 'VAR([Revenue])',
    live: 'newTranslation',
  },
  // --- text ---
  {
    name: 'Concat',
    displayName: 'Concat',
    group: 'text',
    signatures: [{ params: '( <Expression 1>, <Expression 2>, <Expression 3>, … )' }],
    description: 'Merges two or more separate expression fields into one unified expression.',
    example: "Concat([Brand], ' - ', [Category])",
    calculatedDimension: 'yes',
  },
  {
    name: 'Contains',
    displayName: 'Contains',
    group: 'text',
    signatures: [{ params: '( <expression>, <text> )' }],
    description:
      'Returns true when the expression contains the text. Use it only as a condition in IF or CASE WHEN.',
    example: "IF(Contains([Category], 'Audio'), 'Audio', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'EndsWith',
    displayName: 'Ends With',
    group: 'text',
    signatures: [{ params: '( <expression>, <text> )' }],
    description:
      'Returns true when the expression ends with the text. Use it only as a condition in IF or CASE WHEN.',
    example: "IF(EndsWith([Country], 'land'), 'Ends in land', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'Left',
    displayName: 'Left',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value length> )' }],
    description: 'Returns the leftmost length characters of an expression.',
    example: 'Left([Brand], 3)',
    calculatedDimension: 'yes',
  },
  {
    name: 'Length',
    displayName: 'Length',
    group: 'text',
    signatures: [{ params: '( <expression> )' }],
    description: 'Returns the number of characters in an expression.',
    example: 'Length([Brand])',
    calculatedDimension: 'yes',
  },
  {
    name: 'Like',
    displayName: 'Like',
    group: 'text',
    signatures: [{ params: '( <expression>, <text> )' }],
    description:
      'Returns true when the expression matches the pattern in the text. Use % for any number of characters and _ for one character. Use it only as a condition in IF or CASE WHEN.',
    example: "IF(Like([Category], 'Home%Subwoofers'), 'Home subwoofers', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'ReplaceAll',
    displayName: 'ReplaceAll',
    group: 'text',
    signatures: [{ params: '( <expression>, <old string>, <new string> )' }],
    description:
      'Returns the expression with every occurrence of the old string replaced by the new string.',
    example: "ReplaceAll([Category], ' ', '_')",
    calculatedDimension: 'yes',
  },
  {
    name: 'Right',
    displayName: 'Right',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value length> )' }],
    description: 'Returns the rightmost length characters of an expression.',
    example: 'Right([Country], 3)',
    calculatedDimension: 'yes',
  },
  {
    name: 'StartsWith',
    displayName: 'Starts With',
    group: 'text',
    signatures: [{ params: '( <expression>, <text> )' }],
    description:
      'Returns true when the expression starts with the text. Use it only as a condition in IF or CASE WHEN.',
    example: "IF(StartsWith([Brand], 'A'), 'A brands', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'Substring',
    displayName: 'Substring',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value index>, [<numeric value length>] )' }],
    description:
      'Returns the characters of an expression from the index position. Omit length for everything to the end. First character is position 1.',
    example: 'Substring([Brand], 1, 5)',
    calculatedDimension: 'yes',
  },
  {
    name: 'ToString',
    displayName: 'To String',
    group: 'text',
    signatures: [{ params: '( <field> )' }],
    description: 'Casts the input value to a string format. Text fields are returned unchanged.',
    example: 'ToString([Quantity])',
    calculatedDimension: 'yes',
  },
  // --- math ---
  {
    name: 'ABS',
    displayName: 'Abs',
    group: 'math',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the absolute value of the given value.',
    example: 'ABS(SUM([Revenue]) - SUM([Cost]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: { example: 'ABS([Revenue] - [Cost])' },
  },
  {
    name: 'ACOS',
    displayName: 'Acos',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose cosine is the given numeric expression.',
    example: 'ACOS(SUM([Cost]) / (SUM([Cost]) + SUM([Revenue])))',
  },
  {
    name: 'ASIN',
    displayName: 'Asin',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose sine is the given numeric expression.',
    example: 'ASIN(SUM([Cost]) / (SUM([Cost]) + SUM([Revenue])))',
  },
  {
    name: 'ATAN',
    displayName: 'Atan',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose tangent is the given numeric expression.',
    example: 'ATAN(SUM([Cost]) / SUM([Revenue]))',
  },
  {
    name: 'CEILING',
    displayName: 'Ceiling',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the number rounded up to the nearest whole number: 84 for 83.2.',
    example: 'CEILING(AVG([Revenue]))',
  },
  {
    name: 'COS',
    displayName: 'Cos',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric cosine of the given angle in radians.',
    example: 'COS(AVG([Quantity]))',
  },
  {
    name: 'COSH',
    displayName: 'Cosh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic cosine of the given value.',
    example: 'COSH(AVG([Quantity]))',
    live: false,
  },
  {
    name: 'COT',
    displayName: 'Cot',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric cotangent of the given angle in radians.',
    example: 'COT(AVG([Quantity]))',
  },
  {
    name: 'EXP',
    displayName: 'Exponential',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the exponential value of the given value.',
    example: 'EXP(AVG([Quantity]))',
  },
  {
    name: 'FLOOR',
    displayName: 'Floor',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the number rounded down to the nearest whole number: 88 for 88.6.',
    example: 'FLOOR(AVG([Revenue]))',
  },
  {
    name: 'LN',
    displayName: 'Ln',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the base-e logarithm of the given value.',
    example: 'LN(SUM([Cost]))',
  },
  {
    name: 'LOG10',
    displayName: 'Log10',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the base-10 logarithm of the given value.',
    example: 'LOG10(SUM([Revenue]))',
  },
  {
    name: 'MOD',
    displayName: 'Mod',
    group: 'math',
    signatures: [{ params: '( <numeric value>, <divisor> )' }],
    description: 'Returns the remainder after a number is divided by a divisor.',
    example: 'MOD(SUM([Quantity]), 10)',
  },
  {
    name: 'Power',
    displayName: 'Power',
    group: 'math',
    signatures: [{ params: '( <numeric value>, <power> )' }],
    description: 'Returns the given value raised to a supplied power.',
    example: 'Power(SUM([Revenue]), 2)',
  },
  {
    name: 'QUOTIENT',
    displayName: 'Quotient',
    group: 'math',
    signatures: [{ params: '( <numeric value>, <divisor> )' }],
    description: 'Returns the integer portion of a division.',
    example: 'QUOTIENT(SUM([Quantity]), 12)',
  },
  {
    name: 'ROUND',
    displayName: 'Round',
    group: 'math',
    signatures: [{ params: '( <numeric value>, <num digits> )' }],
    description: 'Returns the number rounded to a specified number of digits.',
    example: 'ROUND(AVG([Revenue]), 2)',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: { example: 'ROUND([Revenue], 2)' },
  },
  {
    name: 'SIN',
    displayName: 'Sin',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric sine of the given angle in radians.',
    example: 'SIN(AVG([Quantity]))',
  },
  {
    name: 'SINH',
    displayName: 'Sinh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic sine of the given value.',
    example: 'SINH(AVG([Quantity]))',
    live: false,
  },
  {
    name: 'Sqrt',
    displayName: 'Square root',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the square root of the given value.',
    example: 'Sqrt(SUM([Cost]))',
  },
  {
    name: 'Sum',
    displayName: 'Sum',
    group: 'math',
    signatures: [
      { params: '( <numeric field> )', example: 'Sum([Revenue])' },
      {
        params: '( <group by field>, <aggregation> )',
        description:
          'Returns the total of the aggregation values over the members of the group-by field.',
        example: 'Sum([Brand], MAX([Revenue]))',
      },
    ],
    description: 'Calculates the total of the given values.',
    example: 'Sum([Revenue])',
  },
  {
    name: 'TAN',
    displayName: 'Tan',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric tangent of the given angle in radians.',
    example: 'TAN(AVG([Quantity]))',
  },
  {
    name: 'TANH',
    displayName: 'Tanh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic tangent of the given value.',
    example: 'TANH(AVG([Quantity]))',
    live: false,
  },
  // --- datetime ---
  {
    name: 'AddDays',
    displayName: 'Add Days',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N days.',
    example: 'AddDays([Admission_Time], 30)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddHours',
    displayName: 'Add Hours',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N hours.',
    example: 'AddHours([Admission_Time], 12)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddMinutes',
    displayName: 'Add Minutes',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N minutes.',
    example: 'AddMinutes([Admission_Time], 90)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddMonths',
    displayName: 'Add Months',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N months.',
    example: 'AddMonths([Admission_Time], 6)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddQuarters',
    displayName: 'Add Quarters',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N quarters.',
    example: 'AddQuarters([Admission_Time], 1)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddSeconds',
    displayName: 'Add Seconds',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N seconds.',
    example: 'AddSeconds([Admission_Time], 30)',
    calculatedDimension: 'only',
  },
  {
    name: 'AddYears',
    displayName: 'Add Years',
    group: 'datetime',
    signatures: [{ params: '( <date field>, <numeric value N> )' }],
    description: 'Returns the given datetime plus N years.',
    example: 'AddYears([Admission_Time], 1)',
    calculatedDimension: 'only',
  },
  {
    name: 'CurrentDate',
    displayName: 'Current Date',
    group: 'datetime',
    signatures: [{ params: '()' }],
    description: "Returns today's date with the time set to 00:00:00. Takes no arguments.",
    example: 'DDiff(CurrentDate(), [Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'DDiff',
    displayName: 'Day Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in days. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(DDiff([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      description: 'Returns end time minus start time in days.',
      example: 'DDiff([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'DiffPastMonth',
    displayName: 'DiffPastMonth (From Previous Month)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      "Difference between this month's data and the previous month's. The time dimension comes from the widget or dashboard resolution.",
    example: 'DiffPastMonth(SUM([Revenue]))',
  },
  {
    name: 'DiffPastPeriod',
    displayName: 'DiffPastPeriod (From Previous Period)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Difference between the current time period and a previous period: current value minus compared value.',
    example: 'DiffPastPeriod(SUM([Revenue]))',
  },
  {
    name: 'DiffPastQuarter',
    displayName: 'DiffPastQuarter (From Previous Quarter)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      "Difference between this quarter's data and the previous quarter's. The time dimension comes from the widget or dashboard resolution.",
    example: 'DiffPastQuarter(SUM([Revenue]))',
  },
  {
    name: 'DiffPastWeek',
    displayName: 'DiffPastWeek (From Previous Week)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      "Difference between this week's data and the previous week's. The time dimension comes from the widget or dashboard resolution.",
    example: 'DiffPastWeek(SUM([Revenue]))',
  },
  {
    name: 'DiffPastYear',
    displayName: 'DiffPastYear (From Previous Year)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      "Difference between this year's data and the previous year's. The time dimension comes from the widget or dashboard resolution.",
    example: 'DiffPastYear(SUM([Revenue]))',
  },
  {
    name: 'GetDay',
    displayName: 'Get Day',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the day of the given datetime, as an integer.',
    example: 'GetDay([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetHour',
    displayName: 'Get Hour',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the hour of the given datetime, as an integer.',
    example: 'GetHour([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetMinute',
    displayName: 'Get Minute',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the minute of the given datetime, as an integer.',
    example: 'GetMinute([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetMonth',
    displayName: 'Get Month',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the month of the given datetime, as an integer.',
    example: 'GetMonth([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetQuarter',
    displayName: 'Get Quarter',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the quarter of the given datetime, as an integer.',
    example: 'GetQuarter([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetSecond',
    displayName: 'Get Second',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the second of the given datetime, as an integer.',
    example: 'GetSecond([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GetYear',
    displayName: 'Get Year',
    group: 'datetime',
    signatures: [{ params: '( <date field> )' }],
    description: 'Returns the year of the given datetime, as an integer.',
    example: 'GetYear([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'Growth',
    displayName: 'Growth',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Calculates growth over time: (current − previous) / previous. 12 this month against 10 last month gives 0.2. The time dimension comes from the widget or dashboard resolution.',
    example: 'Growth(SUM([Revenue]))',
  },
  {
    name: 'GrowthPastMonth',
    displayName: 'GrowthPastMonth',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past month to the current month.',
    example: 'GrowthPastMonth(SUM([Revenue]))',
  },
  {
    name: 'GrowthPastQuarter',
    displayName: 'GrowthPastQuarter',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past quarter to the current quarter.',
    example: 'GrowthPastQuarter(SUM([Revenue]))',
  },
  {
    name: 'GrowthPastWeek',
    displayName: 'GrowthPastWeek',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past week to the current week.',
    example: 'GrowthPastWeek(SUM([Revenue]))',
  },
  {
    name: 'GrowthPastYear',
    displayName: 'GrowthPastYear',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past year to the current year.',
    example: 'GrowthPastYear(SUM([Revenue]))',
  },
  {
    name: 'GrowthRate',
    displayName: 'Growth Rate',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Calculates the growth rate over time: current / previous. 12 this month against 10 last month gives 1.2. The time dimension comes from the widget or dashboard resolution.',
    example: 'GrowthRate(SUM([Revenue]))',
  },
  {
    name: 'HDiff',
    displayName: 'Hour Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in hours. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(HDiff([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      description: 'Returns end time minus start time in hours.',
      example: 'HDiff([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'MnDiff',
    displayName: 'Minute Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in minutes. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(MnDiff([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'MDiff',
    displayName: 'Month Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in months. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(MDiff([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      description: 'Returns end time minus start time in months.',
      example: 'MDiff([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'MTDAvg',
    displayName: 'Month to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the month to the current member. Returns 0 when the resolution is years.',
    example: 'MTDAvg(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'MTDSum',
    displayName: 'Month to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the month to the current member. Returns 0 when the resolution is years.',
    example: 'MTDSum(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'Next',
    displayName: 'Next',
    group: 'datetime',
    signatures: [{ params: '( <Time Field>, [<N>] )' }],
    description: 'Returns the member in the time field N periods after the current member.',
    example: '(SUM([Revenue]), Next([Months in Date], 2))',
    scopeOnly: true,
  },
  {
    name: 'Now',
    displayName: 'Now',
    group: 'datetime',
    signatures: [{ params: '( <Day from Date field> )' }],
    description: 'Returns the value for the current time period — day, month, quarter or year.',
    example: '(SUM([Revenue]), Now([Days in Date]))',
    scopeOnly: true,
  },
  {
    name: 'PastDay',
    displayName: 'Past Day',
    group: 'datetime',
    signatures: [
      {
        params: '( <numeric value> )',
        description: 'Value for the previous day.',
        example: 'PastDay(SUM([Revenue]))',
      },
      {
        params: '( <date value> )',
        description: 'Returns the date one day back.',
        example: 'PastDay(MAX([Date]))',
      },
    ],
    description: 'Value for the previous day; with a date value, the date one day back.',
    example: 'PastDay(SUM([Revenue]))',
  },
  {
    name: 'PastMonth',
    displayName: 'Past Month',
    group: 'datetime',
    signatures: [
      {
        params: '( <numeric value> )',
        description: 'Value for the same period in the previous month.',
        example: 'PastMonth(SUM([Revenue]))',
      },
      {
        params: '( <date value> )',
        description: 'Returns the date one month back.',
        example: 'PastMonth(MAX([Date]))',
      },
    ],
    description:
      'Value for the same period in the previous month; with a date value, the date one month back.',
    example: 'PastMonth(SUM([Revenue]))',
  },
  {
    name: 'PastQuarter',
    displayName: 'Past Quarter',
    group: 'datetime',
    signatures: [
      {
        params: '( <numeric value> )',
        description: 'Value for the same period in the previous quarter.',
        example: 'PastQuarter(SUM([Revenue]))',
      },
      {
        params: '( <date value> )',
        description: 'Returns the date one quarter back.',
        example: 'PastQuarter(MAX([Date]))',
      },
    ],
    description:
      'Value for the same period in the previous quarter; with a date value, the date one quarter back.',
    example: 'PastQuarter(SUM([Revenue]))',
  },
  {
    name: 'PastWeek',
    displayName: 'Past Week',
    group: 'datetime',
    signatures: [
      {
        params: '( <numeric value> )',
        description: 'Value for the same period in the previous week.',
        example: 'PastWeek(SUM([Revenue]))',
      },
      {
        params: '( <date value> )',
        description: 'Returns the date one week back.',
        example: 'PastWeek(MAX([Date]))',
      },
    ],
    description:
      'Value for the same period in the previous week; with a date value, the date one week back.',
    example: 'PastWeek(SUM([Revenue]))',
  },
  {
    name: 'PastYear',
    displayName: 'Past Year',
    group: 'datetime',
    signatures: [
      {
        params: '( <numeric value> )',
        description: 'Value for the same period in the previous year.',
        example: 'PastYear(SUM([Revenue]))',
      },
      {
        params: '( <date value> )',
        description: 'Returns the date one year back.',
        example: 'PastYear(MAX([Date]))',
      },
    ],
    description:
      'Value for the same period in the previous year; with a date value, the date one year back.',
    example: 'PastYear(SUM([Revenue]))',
  },
  {
    name: 'Prev',
    displayName: 'Prev',
    group: 'datetime',
    signatures: [{ params: '( <Time Field>, [<N>] )' }],
    description: 'Returns the member in the time field N periods back from the current member.',
    example: '(SUM([Revenue]), Prev([Months in Date], 2))',
    scopeOnly: true,
  },
  {
    name: 'QDiff',
    displayName: 'Quarter Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in quarters. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(QDiff([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'QTDAvg',
    displayName: 'Quarter to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the quarter. Returns 0 when the resolution is years.',
    example: 'QTDAvg(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'QTDSum',
    displayName: 'Quarter to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the quarter. Returns 0 when the resolution is years.',
    example: 'QTDSum(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'SDiff',
    displayName: 'Second Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in seconds. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(SDiff([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'ToDateTime',
    displayName: 'To Date Time',
    group: 'datetime',
    signatures: [{ params: '( <expression> )' }],
    description:
      'Converts a text value to a datetime. Accepted formats: YYYY-MM-DD HH:mm:ss and YYYY-MM-DD HH:mm:ss:ms; without a time, the time is 00:00:00.',
    example: "ToDateTime(Concat(ToString(GetYear([Admission_Time])), '-01-01'))",
    calculatedDimension: 'only',
  },
  {
    name: 'WTDAvg',
    displayName: 'Week to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the week. Returns 0 for years, quarters or months.',
    example: 'WTDAvg(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'WTDSum',
    displayName: 'Week to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the week. Returns 0 for years, quarters or months.',
    example: 'WTDSum(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'YDiff',
    displayName: 'Year Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description:
      'Returns end time minus start time in years. In a measure, wrap it in an aggregation, such as AVG.',
    example: 'AVG(YDiff([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      description: 'Returns end time minus start time in years.',
      example: 'YDiff([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'YTDAvg',
    displayName: 'Year to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Running average from the beginning of the year to the current member.',
    example: 'YTDAvg(SUM([Revenue]))',
    live: 'newTranslation',
  },
  {
    name: 'YTDSum',
    displayName: 'Year to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Running total from the beginning of the year to the current member.',
    example: 'YTDSum(SUM([Revenue]))',
    live: 'newTranslation',
  },
  // --- other ---
  {
    name: 'All',
    displayName: 'All',
    group: 'other',
    signatures: [{ params: '( <Any Field> )' }],
    description: 'Ignores the scope set on the dimension.',
    note: 'The example reads revenue across all categories, whatever the Category filter holds.',
    example: '(SUM([Revenue]), All([Category]))',
  },
  {
    name: 'CASE',
    displayName: 'CASE',
    group: 'other',
    // A keyword, not a call, in a measure as in a calculated dimension: the conditions follow it
    // bare (`CASE(WHEN … END)` does not parse), so a click inserts `CASE `.
    signatures: [
      {
        params: ' WHEN <condition> THEN <result_expression> [ … ] [ ELSE <result_expression> ] END',
      },
    ],
    description:
      'Returns the result expression of the first condition evaluated as true; the else expression when none is true.',
    example: 'CASE WHEN SUM([Revenue]) < 1000 THEN 1 WHEN SUM([Revenue]) < 10000 THEN 2 ELSE 3 END',
    insertAsIs: true,
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example:
        "CASE WHEN [Quantity] < 2 THEN 'Single' WHEN [Quantity] < 5 THEN 'Few' ELSE 'Many' END",
    },
  },
  {
    name: 'IF',
    displayName: 'If',
    group: 'other',
    signatures: [{ params: '( <condition>, <numeric expression 1>, <numeric expression 2> )' }],
    description:
      'Returns expression 1 when the condition is true and expression 2 when it is false. Nested statements are supported.',
    example: 'IF(SUM([Quantity]) > 100, SUM([Revenue]) * 1.1, SUM([Revenue]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '( <condition>, <expression 1>, <expression 2> )' }],
      description:
        'Returns expression 1 when the condition is true and expression 2 when it is false. Nested statements are supported.',
      example: "IF([Revenue] > 1000, 'High', 'Low')",
    },
  },
  {
    name: 'ISNULL',
    displayName: 'IsNull',
    group: 'other',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns true when the expression contains no data. Usable as a condition.',
    example: 'IF(ISNULL(SUM([Cost])), 0, SUM([Cost]))',
  },
  {
    name: 'ORDERING',
    displayName: 'Ordering',
    group: 'other',
    signatures: [{ params: '( <Expression 1>, [<Expression 2>, …] )' }],
    description:
      'Returns the numeric order position of the rows had they been sorted by the given expressions. All expressions must be aggregated.',
    example: 'ORDERING(SUM([Revenue]), -1 * SUM([Cost]), MIN([Brand]))',
    live: false,
  },
  {
    name: 'RDOUBLE',
    displayName: 'Rdouble',
    group: 'other',
    signatures: [
      { params: '( [<Ordering>,] <R expression>, <numeric value 1>, [… <numeric value N>] )' },
      {
        params: '( <recycle>, … )',
        description:
          'With recycle FALSE the results are not cached: for R code with randomness. TRUE, the default, caches them for unchanged code and data.',
        example:
          'RDOUBLE(FALSE, "m <- log(matrix(unlist(args), ncol=2)); kmeans(m,3)$cluster", SUM([Cost]), SUM([Revenue]))',
      },
    ],
    description:
      'Returns a numeric result of an R expression run on Rserve, over a list of numeric values; reference them in the expression as args[[1]], args[[2]] and so on. The optional ordering sets the order of the rows sent to R.',
    example:
      'RDOUBLE("m <- log(matrix(unlist(args), ncol=2)); kmeans(m,3)$cluster", SUM([Cost]), SUM([Revenue]))',
    live: false,
  },
  {
    name: 'RINT',
    displayName: 'Rint',
    group: 'other',
    signatures: [
      { params: '( [<Ordering>,] <R expression>, <numeric value 1>, [… <numeric value N>] )' },
      {
        params: '( <recycle>, … )',
        description:
          'With recycle FALSE the results are not cached: for R code with randomness. TRUE, the default, caches them for unchanged code and data.',
        example:
          'RINT(FALSE, "m <- log(matrix(unlist(args), ncol=2)); kmeans(m,3)$cluster", SUM([Cost]), SUM([Revenue]))',
      },
    ],
    description:
      'Returns an integer result of an R expression run on Rserve, over a list of numeric values; reference them in the expression as args[[1]], args[[2]] and so on. The optional ordering sets the order of the rows sent to R.',
    example:
      'RINT("m <- log(matrix(unlist(args), ncol=2)); kmeans(m,3)$cluster", SUM([Cost]), SUM([Revenue]))',
    live: false,
  },
  {
    name: 'RSUM',
    displayName: 'Running Sum',
    group: 'other',
    signatures: [
      { params: '( <numeric value> )', example: 'RSUM(SUM([Revenue]))' },
      {
        params: '( <numeric value>, <continuous> )',
        description:
          'With continuous TRUE the sum runs on across the members of the other dimensions, when the widget has two or more; FALSE by default.',
        example: 'RSUM(SUM([Revenue]), TRUE)',
      },
    ],
    description:
      "Running total of the measure by the defined dimension, following the widget's current sort order.",
    example: 'RSUM(SUM([Revenue]))',
    live: 'newTranslation',
  },
];

/**
 * The five groups in the order Fusion's own source lists them.
 */
export const FUNCTION_GROUP_ORDER: FunctionGroup[] = [
  'statistical',
  'text',
  'math',
  'datetime',
  'other',
];

export const FUNCTION_GROUP_LABEL: Readonly<Record<FunctionGroup, string>> = {
  statistical: 'Statistical',
  text: 'Text',
  math: 'Math',
  datetime: 'Date & Time',
  other: 'Other',
};

/**
 * One parameter of a signature, read off the notation.
 */
export interface FunctionParam {
  name: string;
  optional?: boolean;
}

/**
 * A signature's parameters as the notation writes them, split at the commas between them: `[<N>]`
 * and `[<group by field 1>, …]` stay one part each.
 *
 * @param params - One signature's parameter notation, such as `( <Time Field>, [<N>] )`.
 * @returns The parts in order, trimmed, brackets kept.
 */
export function splitParams(params: string): string[] {
  const inner = params.trim().replace(/^\(/, '').replace(/\)$/, '').trim();
  if (!inner) return [];
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '<' || ch === '[' || ch === '(') depth += 1;
    else if (ch === '>' || ch === ']' || ch === ')') depth -= 1;
    else if (ch === ',' && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * Reads a signature's parameters off the notation Fusion writes them in — `<…>` required, `[…]`
 * optional — so the signature hint can track the argument the caret is in without a second,
 * hand-maintained list that could disagree with the one on screen.
 *
 * @param params - One signature's parameter notation, such as `( <Time Field>, [<N>] )`.
 * @returns The parameters in order, each named without its brackets and marked when optional.
 */
export function parseParams(params: string): FunctionParam[] {
  return splitParams(params).map((part) => ({
    // A part is optional when the WHOLE of it is bracketed: `[<N>]` and `[ASC/DESC]` are, while
    // `<Expression>, [<length>]` has already been split by then.
    optional: part.startsWith('['),
    name: part
      .replace(/^[[<]+/, '')
      .replace(/[\]>]+$/, '')
      .trim(),
  }));
}

/**
 * The arguments of the call whose `(` sits at `open`, as written, up to its `)` or the end of the
 * text: commas inside a `[…]` token, a string or a nested call do not split them.
 *
 * @param text - The formula.
 * @param open - Offset of the call's `(`.
 * @returns Each argument's text, untrimmed (an empty call has one empty argument), and whether the
 *   call's `)` is written.
 */
export function callSpan(text: string, open: number): { args: string[]; closed: boolean } {
  const args: string[] = [];
  let depth = 0;
  let start = open + 1;
  for (let i = open + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '[' || ch === '"' || ch === "'") {
      const close = text.indexOf(ch === '[' ? ']' : ch, i + 1);
      i = close < 0 ? text.length : close;
    } else if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      if (depth === 0) {
        args.push(text.slice(start, i));
        return { args, closed: true };
      }
      depth -= 1;
    } else if (ch === ',' && depth === 0) {
      args.push(text.slice(start, i));
      start = i + 1;
    }
  }
  args.push(text.slice(start));
  return { args, closed: false };
}

/**
 * The arguments of the call whose `(` sits at `open` — {@link callSpan}'s, without whether it closes.
 *
 * @param text - The formula.
 * @param open - Offset of the call's `(`.
 * @returns Each argument's text, untrimmed; an empty call has one empty argument.
 */
export function callArguments(text: string, open: number): string[] {
  return callSpan(text, open).args;
}

/**
 * How many arguments a form takes at most: a `…` part takes any number.
 *
 * @param params - The form's parameters, in the catalogue's notation.
 * @returns The count, or `Infinity`.
 */
const mostArguments = (params: string): number => {
  const parts = splitParams(params);
  return parts.some((part) => part.includes('…')) ? Infinity : parts.length;
};

/**
 * The form a call fits: the first that takes as many arguments as the call has, and among those one
 * whose first argument is of the first argument's kind — `MIN([Date]` is the earliest date, not the
 * smallest number, and `MIN([Brand]` the smallest of a group. A call with more arguments than any
 * form takes fits the form that takes the most.
 *
 * @param entry - The function called.
 * @param argCount - How many arguments the call has, the one being typed included.
 * @param firstArgType - The type of the column the first argument is, when it is a column.
 * @returns The form's index in `entry.signatures`.
 */
export function pickForm(
  entry: FunctionEntry,
  argCount: number,
  firstArgType?: FormulaColumnType,
): number {
  const forms = entry.signatures.map((signature, index) => ({
    index,
    most: mostArguments(signature.params),
    first: splitParams(signature.params)[0] ?? '',
  }));
  const fitting = forms.filter((form) => form.most >= argCount);
  if (fitting.length === 0) {
    return (
      forms.reduce((best, form) => (form.most > best.most ? form : best), forms[0])?.index ?? 0
    );
  }
  const kind =
    firstArgType === 'datetime' ? /date|time/i : firstArgType === 'text' ? /group by/i : null;
  const matched = kind ? fitting.find((form) => kind.test(form.first)) : undefined;
  return (matched ?? fitting[0]).index;
}

/**
 * The form a written call is in, as {@link pickForm} reads it: by how many arguments it passes,
 * and by the column its first argument is. `NOW()` passes none.
 *
 * @param entry - The function called.
 * @param args - The call's arguments as written, from {@link callArguments}.
 * @param columns - The formula's columns: they say what a `[token]` argument holds.
 * @returns The form's index in `entry.signatures`.
 */
export function callForm(
  entry: FunctionEntry,
  args: readonly string[],
  columns: readonly FormulaColumn[],
): number {
  const passed = args.length === 1 && !args[0].trim() ? [] : args;
  const firstColumn = /^\s*\[([^\]]+)\]\s*$/.exec(passed[0] ?? '')?.[1];
  const firstType = columns.find((column) => column.name === firstColumn)?.type;
  return pickForm(entry, passed.length, firstType);
}

/**
 * The catalogue's own example, or one synthesised from the notation when it carries none.
 *
 * @param entry - The catalogue entry.
 * @returns The entry's example, or a call with sample arguments chosen from its parameter names.
 */
export function exampleText(entry: FunctionEntry): string {
  if (entry.example) return entry.example;
  const args = parseParams(entry.signatures[0]?.params ?? '').map((p) => {
    if (/measure|field|value|column|expression|aggregation/i.test(p.name)) return '[Total Revenue]';
    if (/^k$|percent|quantile/i.test(p.name)) return '0.9';
    if (/^n$|digits|length|power|divisor/i.test(p.name)) return '3';
    return p.name;
  });
  return `${entry.name}(${args.join(', ')})`;
}

/**
 * Where an example calls a function itself: the call of its own name, not one inside a longer name —
 * `Sum(` in `YTDSum(` is not Sum's.
 *
 * @param example - The example formula.
 * @param name - The function's keyword.
 * @returns The index of the call, or -1 when the example makes none.
 */
function callIndex(example: string, name: string): number {
  const text = example.toLowerCase();
  const call = `${name.toLowerCase()}(`;
  for (let at = text.indexOf(call); at >= 0; at = text.indexOf(call, at + 1)) {
    if (!/[a-z0-9_]/.test(text.charAt(at - 1))) return at;
  }
  return -1;
}

/**
 * The example a form's card shows: the form's own, or the function's on the form it calls — the
 * first that takes as many arguments as the example passes. Another form without one of its own
 * shows none.
 *
 * @param entry - The catalogue entry.
 * @param form - The form's index in `entry.signatures`.
 * @returns The example, or `undefined`.
 */
export function formExample(entry: FunctionEntry, form: number): string | undefined {
  const own = entry.signatures[form]?.example;
  if (own) return own;
  const example = exampleText(entry);
  const at = callIndex(example, entry.name);
  const args = at < 0 ? [] : callArguments(example, at + entry.name.length);
  const passed = args.length === 1 && !args[0].trim() ? 0 : args.length;
  const calls = Math.max(
    0,
    entry.signatures.findIndex((signature) => mostArguments(signature.params) >= passed),
  );
  return form === calls ? example : undefined;
}

/**
 * Whether an argument is written as a value: a number, a quoted string, or `TRUE` / `FALSE`.
 *
 * @param text - The argument, trimmed.
 * @returns Whether it is a literal.
 */
function isLiteral(text: string): boolean {
  if (/^"[^"]*"$|^'[^']*'$/.test(text) || /^(?:true|false)$/i.test(text)) return true;
  return text !== '' && Number.isFinite(Number(text));
}

/**
 * The values a form's example passes, argument by argument — `2` for `ROUND(AVG([Revenue]), 2)`'s
 * `<num digits>` — so a card can show a sample value where the form asks for one. An argument the
 * example passes as anything else (a field, a call), or does not pass, has none.
 *
 * @param entry - The catalogue entry.
 * @param form - The form's index in `entry.signatures`.
 * @returns Each argument's value as written, or `undefined`; empty when the form has no example.
 */
export function exampleValues(entry: FunctionEntry, form: number): (string | undefined)[] {
  const example = formExample(entry, form);
  const at = example === undefined ? -1 : callIndex(example, entry.name);
  if (example === undefined || at < 0) return [];
  return callArguments(example, at + entry.name.length).map((arg) => {
    const value = arg.trim();
    return isLiteral(value) ? value : undefined;
  });
}

/**
 * The signature line as the hover shows it: the keyword, then its parameters.
 *
 * @param entry - The catalogue entry to describe.
 * @param index - Which of the entry's signatures to show; defaults to the first.
 * @returns The keyword followed by that signature's parameters, or by `()` when the entry has no
 * signature at that index.
 */
export function formatSignature(entry: FunctionEntry, index = 0): string {
  return `${entry.name}${entry.signatures[index]?.params ?? '()'}`;
}

/**
 * Narrows the catalogue to what the current output type can use.
 *
 * A **measure** formula drops the whole Text group and anything the source marks as
 * calculated-dimension-only. A **calculated dimension** keeps only Text plus the functions marked for
 * it — 35 in all — each with its calculated-dimension wording where it has one.
 *
 * @param catalog - The function catalogue to narrow.
 * @param outputType - What the formula produces.
 * @returns The entries that output type can use, in catalogue order.
 */
export function filterCatalogForOutputType(
  catalog: FunctionEntry[],
  outputType: 'measure' | 'calculatedDimension',
): FunctionEntry[] {
  if (outputType === 'calculatedDimension') {
    return catalog
      .filter((f) => f.group === 'text' || f.calculatedDimension !== undefined)
      .map(({ calculatedDimensionOverride, ...entry }) => ({
        ...entry,
        ...calculatedDimensionOverride,
      }));
  }
  return catalog.filter((f) => f.group !== 'text' && f.calculatedDimension !== 'only');
}

/**
 * Searches the catalogue over the three things a user might type: the group, the display name, and
 * the keyword — so typing `avg` finds the row that reads *Average*, and `DupCount`, `Sqrt`, `MnDiff`
 * are reachable at all.
 *
 * @param catalog - The entries to search.
 * @param query - What the user typed; trimmed and matched case-insensitively.
 * @returns The matching entries in catalogue order, or the whole catalogue for a blank query.
 */
export function searchCatalog(catalog: FunctionEntry[], query: string): FunctionEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog;
  return catalog.filter(
    (entry) =>
      entry.name.toLowerCase().includes(q) ||
      entry.displayName.toLowerCase().includes(q) ||
      FUNCTION_GROUP_LABEL[entry.group].toLowerCase().includes(q),
  );
}
