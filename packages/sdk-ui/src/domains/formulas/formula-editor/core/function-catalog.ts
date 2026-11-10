/* eslint-disable sonarjs/no-duplicate-string -- a transcribed data table: many functions genuinely take `( <numeric value> )`, and hoisting each repeated signature to a constant would hide what each entry says. */
import type { FunctionEntry, FunctionGroup } from '../types';

/**
 * The formula function catalogue — Fusion's own, not a curated subset.
 *
 * Transcribed from Fusion's own formula editor — its function grammar for the signatures and
 * grouping, its translations for the display names, descriptions and examples, plus which functions
 * a Live model supports and which ones each output type offers. **97 functions in 5 groups**.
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
      { params: '( <numeric field> )' },
      { params: '( <group by field>, <aggregation> )' },
    ],
    description: 'Calculates the mean average of the given values.',
  },
  {
    name: 'Contribution',
    displayName: 'Contribution',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Calculates the percentage of total.',
    example: 'Contribution( [Total Sales] )',
  },
  {
    name: 'CORREL',
    displayName: 'Correlation',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )' },
      { params: '( <group by field>, <aggregation A>, <aggregation B> )' },
    ],
    description: 'Returns the correlation coefficient of two numeric fields.',
    example: 'CORREL(Revenue, Cost)',
    live: false,
  },
  {
    name: 'Count',
    displayName: 'Count',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )' },
      { params: '( <group by field>, <aggregation> )' },
    ],
    description: 'Counts the number of unique values within the given values.',
  },
  {
    name: 'DupCount',
    displayName: 'Count All',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the actual item count of the given list of items, including duplicates.',
  },
  {
    name: 'COVARP',
    displayName: 'Covariance (Population)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )' },
      { params: '( <group by field>, <aggregation A>, <aggregation B> )' },
    ],
    description: 'Returns the population covariance of numeric field A and numeric field B.',
    example: 'COVARP(Products, SUM(Revenue), SUM(Cost))',
    live: false,
  },
  {
    name: 'COVAR',
    displayName: 'Covariance (Sample)',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field A>, <numeric field B> )' },
      { params: '( <group by field>, <aggregation A>, <aggregation B> )' },
    ],
    description: 'Returns the sample covariance of numeric field A and numeric field B.',
    example: 'COVAR(Revenue, Cost)',
    live: false,
  },
  {
    name: 'EXPONDIST',
    displayName: 'Exponential Distribution',
    group: 'statistical',
    signatures: [{ params: '( <numeric value>, <lambda>, <cumulative> )' }],
    description:
      'Returns the exponential distribution for a given value and a supplied lambda. Cumulative TRUE = distribution function, FALSE = density.',
    example: 'EXPONDIST( Count(Leads), 2, False )',
    live: false,
  },
  {
    name: 'INTERCEPT',
    displayName: 'Intercept',
    group: 'statistical',
    signatures: [{ params: '( <field>, <numeric value> )' }],
    description:
      'Returns the intercept of the linear regression line through a supplied series of x- and y-values.',
    example: 'INTERCEPT( Date.Quarter, Total Sales )',
    live: false,
  },
  {
    name: 'LARGEST',
    displayName: 'Largest',
    group: 'statistical',
    signatures: [{ params: '( <numeric field>, <A> )' }],
    description: 'Returns the k-th largest value in a field.',
    live: false,
  },
  {
    name: 'MAX',
    displayName: 'Maximum',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )' },
      { params: '( <date field> )' },
      { params: '( <group by field>, <aggregation> )' },
    ],
    description:
      'Returns the maximum value among the given values; on a date field, the latest date.',
  },
  {
    name: 'MEDIAN',
    displayName: 'Median',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Calculates the median of the given values.',
    live: false,
  },
  {
    name: 'MIN',
    displayName: 'Minimum',
    group: 'statistical',
    signatures: [
      {
        params: '( <numeric field> )',
        description: 'Returns the minimum value among the given values.',
      },
      {
        params: '( <date field> )',
        description: 'Returns the earliest date among the given dates.',
      },
      {
        params: '( <group by field>, <aggregation> )',
        description: 'Returns the minimal aggregation value from all aggregated group-by members.',
      },
    ],
    description:
      'Returns the minimum value among the given values; on a date field, the earliest date.',
  },
  {
    name: 'MODE',
    displayName: 'Mode',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the most frequently occurring value in a field.',
    live: false,
  },
  {
    name: 'NORMDIST',
    displayName: 'Normal Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <mean>, <standard_dev>, <cumulative> )' }],
    description:
      'Returns the standard normal distribution for a given value, mean and standard deviation.',
    example:
      'NORMDIST( SUM(Score), ( AVG(Score), All(Score) ), ( STDEV(Score), All(Score) ), False )',
    live: false,
  },
  {
    name: 'PERCENTILE',
    displayName: 'Percentile',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field>, <k> )' },
      { params: '( <group by field>, AGG( <field> ), <k> )' },
    ],
    description:
      'Returns the k-th percentile value from the given field. k is any number between 0 and 1 inclusive.',
    example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
    live: false,
  },
  {
    name: 'POISSONDIST',
    displayName: 'Poisson Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <mean>, <cumulative> )' }],
    description:
      'Returns the poisson distribution for a given value and a supplied distribution mean.',
    example: 'POISSONDIST( Total Score, ( Avg(Score), All(Score) ), False )',
    live: false,
  },
  {
    name: 'QUARTILE',
    displayName: 'Quartile',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field>, <k> )' },
      { params: '( <group by field>, AGG( <field> ), <k> )' },
    ],
    description:
      'Returns the k-th quartile for the given field. k = 0 min, 1 = 25th, 2 = median, 3 = 75th, 4 = max.',
    example: 'QUARTILE([Cost], 3)',
    live: false,
  },
  {
    name: 'RANK',
    displayName: 'Rank',
    group: 'statistical',
    signatures: [
      { params: '( <aggregation>, [ASC/DESC], [Rank Type] )' },
      { params: '( <aggregation>, [ASC/DESC], [Rank Type], [<group by field 1>, …] )' },
    ],
    description: 'Returns the rank of a value in a list of values.',
    note: '[ASC/DESC] optional, ascending by default. [Rank Type] optional, standard competition ranking (\u201c1224\u201d) by default; also \u201c1334\u201d, \u201c1223\u201d, \u201c1234\u201d.',
    example: 'RANK(Total Cost, "ASC", "1224")',
    live: false,
  },
  {
    name: 'SKEWP',
    displayName: 'Skew (Population)',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the skewness of the distribution of a given value in the population.',
    example: 'SKEWP(Revenue)',
    live: false,
  },
  {
    name: 'SKEW',
    displayName: 'Skew (Sample)',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the skewness of the distribution of a given value.',
    example: 'SKEW(Revenue)',
    live: false,
  },
  {
    name: 'SLOPE',
    displayName: 'Slope',
    group: 'statistical',
    signatures: [{ params: '( <field>, <numeric value> )' }],
    description:
      'Returns the slope of a linear regression line through the provided series of x and y values. Date and time types are not supported.',
    example: 'SLOPE([month_int], [Quantity])',
    live: false,
  },
  {
    name: 'STDEVP',
    displayName: 'Standard Deviation (Population)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the standard deviation of the given values (population).',
  },
  {
    name: 'STDEV',
    displayName: 'Standard Deviation (Sample)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the standard deviation of the given values (sample).',
  },
  {
    name: 'TDIST',
    displayName: 'T Distribution',
    group: 'statistical',
    signatures: [{ params: '( <aggregation>, <degrees_freedom>, <cumulative> )' }],
    description:
      "Returns the student's T-distribution for a given value and a number of degrees of freedom (must be at least 1).",
    example: 'TDIST( Total Score, 3, TRUE )',
    live: false,
  },
  {
    name: 'VARP',
    displayName: 'Variance (Population)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the variance of the given values (population).',
    live: false,
  },
  {
    name: 'VAR',
    displayName: 'Variance (Sample)',
    group: 'statistical',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the variance of the given values (sample).',
    live: false,
  },

  // --- text ---
  {
    name: 'Concat',
    displayName: 'Concat',
    group: 'text',
    signatures: [{ params: '( <Expression 1>, <Expression 2>, <Expression 3>, … )' }],
    description: 'Merges two or more separate expression fields into one unified expression.',
    example: "concat([First], ' ', [Last])",
    calculatedDimension: 'yes',
  },
  {
    name: 'Left',
    displayName: 'Left',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value length> )' }],
    description: 'Returns the leftmost length characters of an expression.',
    example: 'left([Text], 5)',
    calculatedDimension: 'yes',
  },
  {
    name: 'Right',
    displayName: 'Right',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value length> )' }],
    description: 'Returns the rightmost length characters of an expression.',
    example: 'right([Text], 3)',
    calculatedDimension: 'yes',
  },
  {
    name: 'Substring',
    displayName: 'Substring',
    group: 'text',
    signatures: [{ params: '( <Expression>, <numeric value index>, [<numeric value length>] )' }],
    description:
      'Returns the characters of an expression from the index position. Omit length for everything to the end. First character is position 1.',
    example: 'substring([Text], 3) → "sense"',
    calculatedDimension: 'yes',
  },
  {
    name: 'ToString',
    displayName: 'To String',
    group: 'text',
    signatures: [{ params: '( <field> )' }],
    description: 'Casts the input value to a string format. Text fields are returned unchanged.',
    example: 'ToString([Order Date])',
    calculatedDimension: 'yes',
  },

  // --- math ---
  {
    name: 'ABS',
    displayName: 'Abs',
    group: 'math',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Returns the absolute value of the given value.',
    example: 'ABS(Cost) → 2 for -2',
  },
  {
    name: 'ACOS',
    displayName: 'Acos',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose cosine is the given numeric expression.',
    example: 'ACOS( Total Revenue )',
  },
  {
    name: 'ASIN',
    displayName: 'Asin',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose sine is the given numeric expression.',
    example: 'ASIN( Total Revenue )',
  },
  {
    name: 'ATAN',
    displayName: 'Atan',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the angle, in radians, whose tangent is the given numeric expression.',
    example: 'ATAN( Total Revenue )',
  },
  {
    name: 'CEILING',
    displayName: 'Ceiling',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the number rounded up to the nearest multiple of 1.',
    example: 'CEILING( Cost ) → 84 for 83.2',
  },
  {
    name: 'COS',
    displayName: 'Cos',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric cosine of the given angle in radians.',
    example: 'COS( Average Angle )',
  },
  {
    name: 'COSH',
    displayName: 'Cosh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic cosine of the given value.',
    example: 'COSH( Total Revenue )',
    live: false,
  },
  {
    name: 'COT',
    displayName: 'Cot',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric cotangent of the given angle in radians.',
    example: 'COT( Average Angle )',
  },
  {
    name: 'EXP',
    displayName: 'Exponential',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the exponential value of the given value.',
    example: 'EXP( Sales )',
  },
  {
    name: 'FLOOR',
    displayName: 'Floor',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the number rounded down to the nearest multiple of 1.',
    example: 'FLOOR( Revenue ) → 88 for 88.6',
  },
  {
    name: 'LN',
    displayName: 'Ln',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the base-e logarithm of the given value.',
    example: 'LN( Cost )',
  },
  {
    name: 'LOG10',
    displayName: 'Log10',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the base-10 logarithm of the given value.',
    example: 'LOG10( Revenue )',
  },
  {
    name: 'MOD',
    displayName: 'Mod',
    group: 'math',
    signatures: [{ params: '( <numeric value>, divisor )' }],
    description: 'Returns the remainder after a number is divided by a divisor.',
    example: 'MOD( Cost, 100 )',
  },
  {
    name: 'Power',
    displayName: 'Power',
    group: 'math',
    signatures: [{ params: '( value, power )' }],
    description: 'Returns the given value raised to a supplied power.',
    example: 'POWER(Revenue, 2)',
  },
  {
    name: 'QUOTIENT',
    displayName: 'Quotient',
    group: 'math',
    signatures: [{ params: '( <numeric value>, divisor )' }],
    description: 'Returns the integer portion of a division.',
    example: 'QUOTIENT( Cost, 2 )',
  },
  {
    name: 'ROUND',
    displayName: 'Round',
    group: 'math',
    signatures: [{ params: '( <numeric value>, num_digits )' }],
    description: 'Returns the number rounded to a specified number of digits.',
    example: 'ROUND( Revenue, 2 )',
  },
  {
    name: 'SIN',
    displayName: 'Sin',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric sine of the given angle in radians.',
    example: 'SIN( Average Angle )',
  },
  {
    name: 'SINH',
    displayName: 'Sinh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic sine of the given value.',
    example: 'SINH( Total Revenue )',
    live: false,
  },
  {
    name: 'Sqrt',
    displayName: 'Square root',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the square root of the given value.',
    example: 'SQRT(Cost)',
  },
  {
    name: 'Sum',
    displayName: 'Sum',
    group: 'math',
    signatures: [
      { params: '( <numeric field> )' },
      { params: '( <group by field>, <aggregation> )' },
    ],
    description: 'Calculates the total of the given values.',
  },
  {
    name: 'TAN',
    displayName: 'Tan',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the trigonometric tangent of the given angle in radians.',
    example: 'TAN( Average Angle )',
  },
  {
    name: 'TANH',
    displayName: 'Tanh',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the hyperbolic tangent of the given value.',
    example: 'TANH( Total Revenue )',
    live: false,
  },

  // --- datetime ---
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
    description: 'Returns the difference between start time and end time in days.',
    example: 'DDiff([Discharge_Time], [Admission_Time])',
    calculatedDimension: 'yes',
  },
  {
    name: 'DiffPastMonth',
    displayName: 'DiffPastMonth (From Previous Month)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      "Difference between this month's data and the previous month's. The time dimension comes from the widget or dashboard resolution.",
    example: 'DiffPastMonth([Total Sales])',
  },
  {
    name: 'DiffPastPeriod',
    displayName: 'DiffPastPeriod (From Previous Period)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Difference between the current time period and a previous period: current value minus compared value.',
    example: 'DiffPastPeriod([Total Sales])',
  },
  {
    name: 'DiffPastQuarter',
    displayName: 'DiffPastQuarter (From Previous Quarter)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: "Difference between this quarter's data and the previous quarter's.",
    example: 'DiffPastQuarter([Total Sales])',
  },
  {
    name: 'DiffPastWeek',
    displayName: 'DiffPastWeek (From Previous Week)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: "Difference between this week's data and the previous week's.",
    example: 'DiffPastWeek([Total Sales])',
  },
  {
    name: 'DiffPastYear',
    displayName: 'DiffPastYear (From Previous Year)',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: "Difference between this year's data and the previous year's.",
    example: 'DiffPastYear([Total Sales])',
  },
  {
    name: 'Growth',
    displayName: 'Growth',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Calculates growth over time. 12 this month against 10 last month is 20 per cent.',
    example: '(12 − 10) / 10 = 0.2',
  },
  {
    name: 'GrowthPastMonth',
    displayName: 'GrowthPastMonth',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past month to the current month.',
    example: 'GrowthPastMonth([Total Sales])',
  },
  {
    name: 'GrowthPastQuarter',
    displayName: 'GrowthPastQuarter',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past quarter to the current quarter.',
    example: 'GrowthPastQuarter([Total Sales])',
  },
  {
    name: 'GrowthPastWeek',
    displayName: 'GrowthPastWeek',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past week to the current week.',
    example: 'GrowthPastWeek([Total Sales])',
  },
  {
    name: 'GrowthPastYear',
    displayName: 'GrowthPastYear',
    group: 'datetime',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Growth from the past year to the current year.',
    example: 'GrowthPastYear([Total Sales])',
  },
  {
    name: 'GrowthRate',
    displayName: 'Growth Rate',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Calculates growth rate over time. 12 against 10 is 120 per cent.',
    example: '12 / 10 = 1.2',
  },
  {
    name: 'HDiff',
    displayName: 'Hour Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in hours.',
    example: 'HDiff([Discharge_Time], [Admission_Time])',
    calculatedDimension: 'yes',
  },
  {
    name: 'MnDiff',
    displayName: 'Minute Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in minutes.',
  },
  {
    name: 'MDiff',
    displayName: 'Month Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in months.',
    example: 'MDiff([Discharge_Time], [Admission_Time])',
    calculatedDimension: 'yes',
  },
  {
    name: 'MTDAvg',
    displayName: 'Month to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the month to the current member. Returns 0 when the resolution is years.',
    live: false,
  },
  {
    name: 'MTDSum',
    displayName: 'Month to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the month to the current member. Returns 0 when the resolution is years.',
    live: false,
  },
  {
    name: 'Next',
    displayName: 'Next',
    group: 'datetime',
    signatures: [{ params: '( <Time Field>, [<N>] )' }],
    description: 'Returns the member in the time field N periods after the current member.',
    example: '(<Numeric Value>, Next(<Month Field>, 2))',
    scopeOnly: true,
  },
  {
    name: 'Now',
    displayName: 'Now',
    group: 'datetime',
    signatures: [{ params: '( <Day from Date field> )' }],
    description: 'Returns the value for the current time period — day, month, quarter or year.',
    example: '([Total Sales], Now([Days in Datefield]))',
    scopeOnly: true,
  },
  {
    name: 'PastDay',
    displayName: 'Past Day',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }, { params: '( <date value> )' }],
    description:
      'Calculates the value for the previous day, or returns the date value for the previous day.',
    example: 'PastDay([Total Sales])',
  },
  {
    name: 'PastMonth',
    displayName: 'Past Month',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }, { params: '( <date value> )' }],
    description: 'Value for the same period in the previous month.',
    example: 'PastMonth(MAX([Order Date]))',
  },
  {
    name: 'PastQuarter',
    displayName: 'Past Quarter',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }, { params: '( <date value> )' }],
    description: 'Value for the same period in the previous quarter.',
    example: 'PastQuarter(MAX([Order Date]))',
  },
  {
    name: 'PastWeek',
    displayName: 'Past Week',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }, { params: '( <date value> )' }],
    description: 'Value for the same period in the previous week.',
    example: 'PastWeek([Total Sales])',
  },
  {
    name: 'PastYear',
    displayName: 'Past Year',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }, { params: '( <date value> )' }],
    description: 'Value for the same period in the previous year.',
    example: 'PastYear(MAX([Order Date]))',
  },
  {
    name: 'Prev',
    displayName: 'Prev',
    group: 'datetime',
    signatures: [{ params: '( <Time Field>, [<N>] )' }],
    description: 'Returns the member in the time field N periods back from the current member.',
    example: '(<Numeric Value>, Prev(<Month Field>, 2))',
    scopeOnly: true,
  },
  {
    name: 'QDiff',
    displayName: 'Quarter Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in quarters.',
  },
  {
    name: 'QTDAvg',
    displayName: 'Quarter to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the quarter. Returns 0 when the resolution is years.',
    live: false,
  },
  {
    name: 'QTDSum',
    displayName: 'Quarter to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the quarter. Returns 0 when the resolution is years.',
    live: false,
  },
  {
    name: 'SDiff',
    displayName: 'Second Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in seconds.',
  },
  {
    name: 'WTDAvg',
    displayName: 'Week to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running average from the beginning of the week. Returns 0 for years, quarters or months.',
    live: false,
  },
  {
    name: 'WTDSum',
    displayName: 'Week to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description:
      'Running total from the beginning of the week. Returns 0 for years, quarters or months.',
    live: false,
  },
  {
    name: 'YDiff',
    displayName: 'Year Difference',
    group: 'datetime',
    signatures: [{ params: '( <End Time>, <Start Time> )' }],
    description: 'Returns the difference between start time and end time in years.',
    example: 'YDiff([Discharge_Time], [Admission_Time])',
    calculatedDimension: 'yes',
  },
  {
    name: 'YTDAvg',
    displayName: 'Year to Date Average',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Running average from the beginning of the year to the current member.',
    live: false,
  },
  {
    name: 'YTDSum',
    displayName: 'Year to Date Sum',
    group: 'datetime',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Running total from the beginning of the year to the current member.',
    live: false,
  },

  // --- other ---
  {
    name: 'All',
    displayName: 'All',
    group: 'other',
    signatures: [{ params: '( <Any Field> )' }],
    description: 'Ignores the scope set on the dimension.',
  },
  {
    name: 'CASE',
    displayName: 'CASE',
    group: 'other',
    signatures: [
      {
        params:
          '(WHEN <condition> THEN <result_expression> [ … ] [ ELSE <result_expression> ] END)',
      },
    ],
    description:
      'Returns the result expression of the first condition evaluated as true; the else expression when none is true.',
    example: 'CASE WHEN Sum(Sales) < 100 THEN 1 … END',
    calculatedDimension: 'yes',
  },
  {
    name: 'IF',
    displayName: 'If',
    group: 'other',
    signatures: [{ params: '( <condition>, <numeric expression 1>, <numeric expression 2> )' }],
    description:
      'Returns expression 1 when the condition is true and expression 2 when it is false. Nested statements are supported.',
    example: 'IF( Count(Sales) > 100, Sum(Sales) * 1.1, Sum(Sales) )',
    calculatedDimension: 'yes',
  },
  {
    name: 'ISNULL',
    displayName: 'IsNull',
    group: 'other',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns true when the expression contains no data. Usable as a condition.',
  },
  {
    name: 'ORDERING',
    displayName: 'Ordering',
    group: 'other',
    signatures: [{ params: '( <Expression 1>, [<Expression 2>, …] )' }],
    description:
      'Returns the numeric order position of the rows had they been sorted by the given expressions. All expressions must be aggregated.',
    example: 'ORDERING( [TOTAL sales], -1*[COUNT salesman], MIN(<Office name>) )',
    live: false,
  },
  {
    name: 'RDOUBLE',
    displayName: 'Rdouble',
    group: 'other',
    signatures: [
      { params: '( [<Ordering>,] <R expression>, <numeric value 1>, [… <numeric value N>] )' },
      { params: '( <recycle>, … )' },
    ],
    description:
      'Returns a numeric result for a given R expression and a list of numeric values, passed to the running Rserve.',
    example: 'RDOUBLE("kmeans(m,3)$cluster", [Total Cost], [Total Revenue])',
    live: false,
  },
  {
    name: 'RINT',
    displayName: 'Rint',
    group: 'other',
    signatures: [
      { params: '( [<Ordering>,] <R expression>, <numeric value 1>, [… <numeric value N>] )' },
      { params: '( <recycle>, … )' },
    ],
    description:
      'Returns an integer result for a given R expression and a list of numeric values, passed to the running Rserve.',
    example: 'RINT("kmeans(m,3)$cluster", [Total Cost], [Total Revenue])',
    live: false,
  },
  {
    name: 'RSUM',
    displayName: 'Running Sum',
    group: 'other',
    signatures: [
      { params: '( <numeric value> )' },
      { params: '( <numeric value>, <continuous> )' },
    ],
    description:
      "Running total of the measure by the defined dimension, following the widget's current sort order.",
    live: false,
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
 * Reads a signature's parameters off the notation Fusion writes them in — `<…>` required, `[…]`
 * optional — so the signature hint can track the argument the caret is in without a second,
 * hand-maintained list that could disagree with the one on screen.
 *
 * @param params - One signature's parameter notation, such as `( <Time Field>, [<N>] )`.
 * @returns The parameters in order, each named without its brackets and marked when optional.
 */
export function parseParams(params: string): FunctionParam[] {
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

  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({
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
 * calculated-dimension-only. A **calculated dimension** keeps only Text plus the functions carrying
 * an explicit override — twelve in all — and only from the groups that have any.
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
    return catalog.filter((f) => f.group === 'text' || f.calculatedDimension !== undefined);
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
