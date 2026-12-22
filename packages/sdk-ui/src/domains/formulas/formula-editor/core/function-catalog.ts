/* eslint-disable sonarjs/no-duplicate-string -- a transcribed data table: many functions genuinely take `(aggregation)`, and hoisting each repeated signature to a constant would hide what each entry says. */
import type {
  FormulaColumn,
  FormulaColumnType,
  FunctionDefinition,
  FunctionEntry,
  FunctionGroup,
} from '../types';
import { fieldEnd, readFormulaToken } from './formula-highlight';

/**
 * The formula function catalogue — Fusion's own, not a curated subset.
 *
 * Transcribed from Fusion's own formula editor — its function grammar for the forms and grouping,
 * plus which functions a Live model supports and which ones each output type offers. **121
 * functions in 5 groups**. The names, descriptions and argument names a person reads are not here:
 * they are in the translation files under `formulaEditor.functions`, keyed by the keyword, and
 * `resolveCatalog` reads them in the user's language.
 *
 * Not Fusion's: the keywords are written in capitals, each form's arguments are named for what
 * goes there and written as a call writes them (see `FunctionSignature.params`), and each example
 * is a whole formula with its fields in brackets, as the editor reads it. A text function of a
 * calculated dimension takes an `expression`, as Fusion names it: a field, a text or another call.
 *
 * Two oddities are the source's, kept deliberately so this stays a transcription rather than an
 * opinion: `SUM` sits in Math while `AVG` sits in Statistical, and *Count* (`COUNT`) counts UNIQUE
 * values while *Count All* (`DUPCOUNT`) counts rows — the names say the opposite of what they do.
 */
export const defaultFunctionCatalog: FunctionDefinition[] = [
  // --- statistical ---
  {
    name: 'AVG',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])', example: 'AVG([Revenue])' },
      {
        params: '([group by field], aggregation)',
        example: 'AVG([Product], SUM([Revenue]))',
      },
    ],
    example: 'AVG([Revenue])',
  },
  {
    name: 'CONTRIBUTION',
    group: 'statistical',
    signatures: [{ params: '(aggregation)' }],
    example: 'CONTRIBUTION(SUM([Revenue]))',
  },
  {
    name: 'CORREL',
    group: 'statistical',
    signatures: [
      { params: '([numeric field A], [numeric field B])', example: 'CORREL([Revenue], [Cost])' },
      {
        params: '([group by field], aggregation A, aggregation B)',
        example: 'CORREL([Product], SUM([Revenue]), SUM([Cost]))',
      },
    ],
    example: 'CORREL([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'COUNT',
    group: 'statistical',
    signatures: [
      { params: '([field])', example: 'COUNT([Customer ID])' },
      {
        params: '([group by field], aggregation)',
        example: 'COUNT([Product], SUM([Revenue]))',
      },
    ],
    example: 'COUNT([Customer ID])',
  },
  {
    name: 'DUPCOUNT',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'DUPCOUNT([Order ID])',
  },
  {
    name: 'COVARP',
    group: 'statistical',
    signatures: [
      { params: '([numeric field A], [numeric field B])', example: 'COVARP([Revenue], [Cost])' },
      {
        params: '([group by field], aggregation A, aggregation B)',
        example: 'COVARP([Product], SUM([Revenue]), SUM([Cost]))',
      },
    ],
    example: 'COVARP([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'COVAR',
    group: 'statistical',
    signatures: [
      { params: '([numeric field A], [numeric field B])', example: 'COVAR([Revenue], [Cost])' },
      {
        params: '([group by field], aggregation A, aggregation B)',
        example: 'COVAR([Product], SUM([Revenue]), SUM([Cost]))',
      },
    ],
    example: 'COVAR([Revenue], [Cost])',
    live: false,
  },
  {
    name: 'EXPONDIST',
    group: 'statistical',
    signatures: [{ params: '(aggregation, lambda, cumulative)' }],
    example: 'EXPONDIST(COUNT([Leads]), 2, FALSE)',
    live: false,
  },
  {
    name: 'INTERCEPT',
    group: 'statistical',
    signatures: [{ params: '([numeric field x], [numeric field y])' }],
    example: 'INTERCEPT([Quantity], [Revenue])',
    live: false,
  },
  {
    name: 'LARGEST',
    group: 'statistical',
    signatures: [{ params: '([numeric field], k)' }],
    example: 'LARGEST([Revenue], 2)',
    live: false,
  },
  {
    name: 'MAX',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])', example: 'MAX([Revenue])' },
      {
        params: '([date field])',
        example: 'MAX([Order Date])',
      },
      {
        params: '([group by field], aggregation)',
        example: 'MAX([Product], SUM([Revenue]))',
      },
    ],
    example: 'MAX([Revenue])',
  },
  {
    name: 'MEDIAN',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'MEDIAN([Revenue])',
    live: 'newTranslation',
  },
  {
    name: 'MIN',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])', example: 'MIN([Revenue])' },
      {
        params: '([date field])',
        example: 'MIN([Order Date])',
      },
      {
        params: '([group by field], aggregation)',
        example: 'MIN([Product], SUM([Revenue]))',
      },
    ],
    example: 'MIN([Revenue])',
  },
  {
    name: 'MODE',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'MODE([Quantity])',
    live: 'newTranslation',
  },
  {
    name: 'NORMDIST',
    group: 'statistical',
    signatures: [{ params: '(aggregation, mean, standard deviation, cumulative)' }],
    example:
      'NORMDIST(SUM([Score]), (AVG([Score]), ALL([Score])), (STDEV([Score]), ALL([Score])), FALSE)',
    live: false,
  },
  {
    name: 'PERCENTILE',
    group: 'statistical',
    signatures: [
      { params: '([numeric field], k)', example: 'PERCENTILE([Cost], 0.8)' },
      {
        params: '([group by field], aggregation, k)',
        example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
      },
    ],
    example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
    live: 'newTranslation',
  },
  {
    name: 'POISSONDIST',
    group: 'statistical',
    signatures: [{ params: '(aggregation, mean, cumulative)' }],
    example: 'POISSONDIST(SUM([Score]), (AVG([Score]), ALL([Score])), FALSE)',
    live: false,
  },
  {
    name: 'QUARTILE',
    group: 'statistical',
    signatures: [
      { params: '([numeric field], k)', example: 'QUARTILE([Cost], 3)' },
      {
        params: '([group by field], aggregation, k)',
        example: 'QUARTILE([Brand], SUM([Cost]), 3)',
      },
    ],
    example: 'QUARTILE([Cost], 3)',
    live: 'newTranslation',
  },
  {
    name: 'RANK',
    group: 'statistical',
    signatures: [
      {
        params: '(aggregation, "ASC/DESC", "rank type")',
        example: 'RANK(SUM([Cost]), "ASC", "1224")',
      },
      {
        params: '(aggregation, "ASC/DESC", "rank type", [group by field 1], [group by field 2], …)',
        example: 'RANK(SUM([Cost]), "ASC", "1224", [Product], [Years])',
      },
    ],
    example: 'RANK(SUM([Cost]), "ASC", "1224")',
    live: 'newTranslation',
  },
  {
    name: 'SKEWP',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])', example: 'SKEWP([Revenue])' },
      {
        params: '([group by field], aggregation)',
        example: 'SKEWP([Brand], SUM([Revenue]))',
      },
    ],
    example: 'SKEWP([Revenue])',
    live: false,
  },
  {
    name: 'SKEW',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])', example: 'SKEW([Revenue])' },
      {
        params: '([group by field], aggregation)',
        example: 'SKEW([Brand], SUM([Revenue]))',
      },
    ],
    example: 'SKEW([Revenue])',
    live: false,
  },
  {
    name: 'SLOPE',
    group: 'statistical',
    signatures: [{ params: '([numeric field x], [numeric field y])' }],
    example: 'SLOPE([Quantity], [Revenue])',
    live: false,
  },
  {
    name: 'STDEVP',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'STDEVP([Revenue])',
  },
  {
    name: 'STDEV',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'STDEV([Revenue])',
  },
  {
    name: 'TDIST',
    group: 'statistical',
    signatures: [{ params: '(aggregation, degrees of freedom, cumulative)' }],
    example: 'TDIST(SUM([Score]), 3, TRUE)',
    live: false,
  },
  {
    name: 'VARP',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'VARP([Revenue])',
    live: 'newTranslation',
  },
  {
    name: 'VAR',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    example: 'VAR([Revenue])',
    live: 'newTranslation',
  },
  // --- text ---
  {
    name: 'CONCAT',
    group: 'text',
    signatures: [{ params: '(expression 1, expression 2, …)' }],
    example: "CONCAT([First], ' ', [Last])",
    calculatedDimension: 'yes',
  },
  {
    name: 'CONTAINS',
    group: 'text',
    signatures: [{ params: '(expression, "text")' }],
    example: "IF(CONTAINS([Product], 'Wireless'), 'Wireless', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'ENDSWITH',
    group: 'text',
    signatures: [{ params: '(expression, "text")' }],
    example: "IF(ENDSWITH([Email], '@example.com'), 'Internal', 'External')",
    calculatedDimension: 'yes',
  },
  {
    name: 'LEFT',
    group: 'text',
    signatures: [{ params: '(expression, length)' }],
    example: 'LEFT([Product], 5)',
    calculatedDimension: 'yes',
  },
  {
    name: 'LENGTH',
    group: 'text',
    signatures: [{ params: '(expression)' }],
    example: 'LENGTH([Customer Name])',
    calculatedDimension: 'yes',
  },
  {
    name: 'LIKE',
    group: 'text',
    signatures: [{ params: '(expression, "text")' }],
    example: "IF(LIKE([SKU], 'PROD-%-EU'), 'EU Product', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'REPLACEALL',
    group: 'text',
    signatures: [{ params: '(expression, "old string", "new string")' }],
    example: "REPLACEALL([Text], 'a', 'o')",
    calculatedDimension: 'yes',
  },
  {
    name: 'RIGHT',
    group: 'text',
    signatures: [{ params: '(expression, length)' }],
    example: 'RIGHT([Product], 3)',
    calculatedDimension: 'yes',
  },
  {
    name: 'STARTSWITH',
    group: 'text',
    signatures: [{ params: '(expression, "text")' }],
    example: "IF(STARTSWITH([Name], 'Dr.'), 'Doctor', 'Other')",
    calculatedDimension: 'yes',
  },
  {
    name: 'SUBSTRING',
    group: 'text',
    signatures: [
      { params: '(expression, start position)', example: 'SUBSTRING([Product], 3)' },
      {
        params: '(expression, start position, length)',
        example: 'SUBSTRING([Product], 3, 5)',
      },
    ],
    example: 'SUBSTRING([Product], 3)',
    calculatedDimension: 'yes',
  },
  {
    name: 'TOSTRING',
    group: 'text',
    signatures: [{ params: '([field])' }],
    example: 'TOSTRING([Order Date])',
    calculatedDimension: 'yes',
  },
  // --- math ---
  {
    name: 'ABS',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'ABS(SUM([Profit]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '([numeric field])' }],
      example: 'ABS([Cost])',
    },
  },
  {
    name: 'ACOS',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'ACOS(SUM([Cost]) / SUM([Revenue]))',
  },
  {
    name: 'ASIN',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'ASIN(SUM([Cost]) / SUM([Revenue]))',
  },
  {
    name: 'ATAN',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'ATAN(SUM([Revenue]))',
  },
  {
    name: 'CEILING',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'CEILING(SUM([Cost]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '([numeric field])' }],
      example: 'CEILING([Cost])',
    },
  },
  {
    name: 'COS',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'COS(AVG([Angle]))',
  },
  {
    name: 'COSH',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'COSH(AVG([Angle]))',
    live: false,
  },
  {
    name: 'COT',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'COT(AVG([Angle]))',
  },
  {
    name: 'EXP',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'EXP(SUM([Sales]))',
  },
  {
    name: 'FLOOR',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'FLOOR(SUM([Revenue]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '([numeric field])' }],
      example: 'FLOOR([Revenue])',
    },
  },
  {
    name: 'LN',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'LN(SUM([Cost]))',
  },
  {
    name: 'LOG10',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'LOG10(SUM([Revenue]))',
  },
  {
    name: 'MOD',
    group: 'math',
    signatures: [{ params: '(aggregation, divisor)' }],
    example: 'MOD(SUM([Cost]), 100)',
  },
  {
    name: 'POWER',
    group: 'math',
    signatures: [{ params: '(aggregation, power)' }],
    example: 'POWER(SUM([Revenue]), 2)',
  },
  {
    name: 'QUOTIENT',
    group: 'math',
    signatures: [{ params: '(aggregation, divisor)' }],
    example: 'QUOTIENT(SUM([Cost]), 2)',
  },
  {
    name: 'ROUND',
    group: 'math',
    signatures: [{ params: '(aggregation, decimal places)' }],
    example: 'ROUND(SUM([Revenue]), 2)',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '([numeric field], decimal places)' }],
      example: 'ROUND([Revenue], 2)',
    },
  },
  {
    name: 'SIN',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'SIN(AVG([Angle]))',
  },
  {
    name: 'SINH',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'SINH(AVG([Angle]))',
    live: false,
  },
  {
    name: 'SQRT',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'SQRT(SUM([Cost]))',
  },
  {
    name: 'SUM',
    group: 'math',
    signatures: [
      { params: '([numeric field])', example: 'SUM([Revenue])' },
      {
        params: '([group by field], aggregation)',
        example: 'SUM([Product], AVG([Revenue]))',
      },
    ],
    example: 'SUM([Revenue])',
  },
  {
    name: 'TAN',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'TAN(AVG([Angle]))',
  },
  {
    name: 'TANH',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
    example: 'TANH(AVG([Angle]))',
    live: false,
  },
  // --- datetime ---
  {
    name: 'ADDDAYS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of days)' }],
    example: 'ADDDAYS([Admission_Time], 30)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDHOURS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of hours)' }],
    example: 'ADDHOURS([Admission_Time], 12)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDMINUTES',
    group: 'datetime',
    signatures: [{ params: '([date field], number of minutes)' }],
    example: 'ADDMINUTES([Admission_Time], 90)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDMONTHS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of months)' }],
    example: 'ADDMONTHS([Admission_Time], 6)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDQUARTERS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of quarters)' }],
    example: 'ADDQUARTERS([Admission_Time], 1)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDSECONDS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of seconds)' }],
    example: 'ADDSECONDS([Admission_Time], 30)',
    calculatedDimension: 'only',
  },
  {
    name: 'ADDYEARS',
    group: 'datetime',
    signatures: [{ params: '([date field], number of years)' }],
    example: 'ADDYEARS([Admission_Time], 1)',
    calculatedDimension: 'only',
  },
  {
    name: 'CURRENTDATE',
    group: 'datetime',
    signatures: [{ params: '()' }],
    example: 'DDIFF(CURRENTDATE(), [Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'DDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(DDIFF([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example: 'DDIFF([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'DIFFPASTMONTH',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'DIFFPASTMONTH(SUM([Sales]))',
  },
  {
    name: 'DIFFPASTPERIOD',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'DIFFPASTPERIOD(SUM([Sales]))',
  },
  {
    name: 'DIFFPASTQUARTER',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'DIFFPASTQUARTER(SUM([Sales]))',
  },
  {
    name: 'DIFFPASTWEEK',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'DIFFPASTWEEK(SUM([Sales]))',
  },
  {
    name: 'DIFFPASTYEAR',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'DIFFPASTYEAR(SUM([Sales]))',
  },
  {
    name: 'GETDAY',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETDAY([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETHOUR',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETHOUR([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETMINUTE',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETMINUTE([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETMONTH',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETMONTH([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETQUARTER',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETQUARTER([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETSECOND',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETSECOND([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GETYEAR',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: 'GETYEAR([Admission_Time])',
    calculatedDimension: 'only',
  },
  {
    name: 'GROWTH',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTH(SUM([Sales]))',
  },
  {
    name: 'GROWTHPASTMONTH',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTHPASTMONTH(SUM([Sales]))',
  },
  {
    name: 'GROWTHPASTQUARTER',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTHPASTQUARTER(SUM([Sales]))',
  },
  {
    name: 'GROWTHPASTWEEK',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTHPASTWEEK(SUM([Sales]))',
  },
  {
    name: 'GROWTHPASTYEAR',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTHPASTYEAR(SUM([Sales]))',
  },
  {
    name: 'GROWTHRATE',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'GROWTHRATE(SUM([Sales]))',
  },
  {
    name: 'HDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(HDIFF([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example: 'HDIFF([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'MNDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(MNDIFF([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'MDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(MDIFF([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example: 'MDIFF([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'MTDAVG',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'MTDAVG(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'MTDSUM',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'MTDSUM(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'NEXT',
    group: 'datetime',
    signatures: [{ params: '([date field], number of periods)' }],
    example: '(SUM([Sales]), NEXT([Months in Order Date], 2))',
    scopeOnly: true,
  },
  {
    name: 'NOW',
    group: 'datetime',
    signatures: [{ params: '([date field])' }],
    example: '(SUM([Sales]), NOW([Days in Order Date]))',
    scopeOnly: true,
  },
  {
    name: 'PASTDAY',
    group: 'datetime',
    signatures: [
      { params: '(aggregation)', example: 'PASTDAY(SUM([Sales]))' },
      {
        params: '(MAX([date field]))',
        example: 'PASTDAY(MAX([Order Date]))',
      },
    ],
    example: 'PASTDAY(SUM([Sales]))',
  },
  {
    name: 'PASTMONTH',
    group: 'datetime',
    signatures: [
      { params: '(aggregation)', example: 'PASTMONTH(SUM([Sales]))' },
      {
        params: '(MAX([date field]))',
        example: 'PASTMONTH(MAX([Order Date]))',
      },
    ],
    example: 'PASTMONTH(SUM([Sales]))',
  },
  {
    name: 'PASTQUARTER',
    group: 'datetime',
    signatures: [
      { params: '(aggregation)', example: 'PASTQUARTER(SUM([Sales]))' },
      {
        params: '(MAX([date field]))',
        example: 'PASTQUARTER(MAX([Order Date]))',
      },
    ],
    example: 'PASTQUARTER(SUM([Sales]))',
  },
  {
    name: 'PASTWEEK',
    group: 'datetime',
    signatures: [
      { params: '(aggregation)', example: 'PASTWEEK(SUM([Sales]))' },
      {
        params: '(MAX([date field]))',
        example: 'PASTWEEK(MAX([Order Date]))',
      },
    ],
    example: 'PASTWEEK(SUM([Sales]))',
  },
  {
    name: 'PASTYEAR',
    group: 'datetime',
    signatures: [
      { params: '(aggregation)', example: 'PASTYEAR(SUM([Sales]))' },
      {
        params: '(MAX([date field]))',
        example: 'PASTYEAR(MAX([Order Date]))',
      },
    ],
    example: 'PASTYEAR(SUM([Sales]))',
  },
  {
    name: 'PREV',
    group: 'datetime',
    signatures: [{ params: '([date field], number of periods)' }],
    example: '(SUM([Sales]), PREV([Months in Order Date], 2))',
    scopeOnly: true,
  },
  {
    name: 'QDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(QDIFF([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'QTDAVG',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'QTDAVG(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'QTDSUM',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'QTDSUM(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'SDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(SDIFF([Discharge_Time], [Admission_Time]))',
  },
  {
    name: 'TODATETIME',
    group: 'datetime',
    signatures: [{ params: '(expression)' }],
    example: 'TODATETIME([Date Text])',
    calculatedDimension: 'only',
  },
  {
    name: 'WTDAVG',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'WTDAVG(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'WTDSUM',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'WTDSUM(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'YDIFF',
    group: 'datetime',
    signatures: [{ params: '([end date], [start date])' }],
    example: 'AVG(YDIFF([Discharge_Time], [Admission_Time]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example: 'YDIFF([Discharge_Time], [Admission_Time])',
    },
  },
  {
    name: 'YTDAVG',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'YTDAVG(SUM([Sales]))',
    live: 'newTranslation',
  },
  {
    name: 'YTDSUM',
    group: 'datetime',
    signatures: [{ params: '(aggregation)' }],
    example: 'YTDSUM(SUM([Sales]))',
    live: 'newTranslation',
  },
  // --- other ---
  {
    name: 'ALL',
    group: 'other',
    signatures: [{ params: '([field])' }],
    example: '(SUM([Sales]), ALL([Country]))',
    scopeOnly: true,
  },
  {
    name: 'CASE',
    group: 'other',
    // A keyword, not a call, in a measure as in a calculated dimension: the conditions follow it
    // bare (`CASE(WHEN … END)` does not parse), so a click inserts `CASE `.
    signatures: [{ params: ' WHEN condition THEN result WHEN … ELSE result END' }],
    example: 'CASE WHEN SUM([Sales]) < 100 THEN 1 WHEN SUM([Sales]) < 500 THEN 2 ELSE 3 END',
    insertAsIs: true,
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      example: "CASE WHEN [Age] < 18 THEN 'Child' WHEN [Age] < 65 THEN 'Adult' ELSE 'Senior' END",
    },
  },
  {
    name: 'IF',
    group: 'other',
    signatures: [{ params: '(condition, value if true, value if false)' }],
    example: 'IF(COUNT([Sales]) > 100, SUM([Sales]) * 1.1, SUM([Sales]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: { example: "IF([Revenue] > 1000, 'High', 'Low')" },
  },
  {
    name: 'ISNULL',
    group: 'other',
    signatures: [{ params: '(aggregation)' }],
    example: 'IF(ISNULL(SUM([Sales])), 0, SUM([Sales]))',
    calculatedDimension: 'yes',
    calculatedDimensionOverride: {
      signatures: [{ params: '(expression)' }],
      example: "CASE WHEN ISNULL([Customer Email]) THEN 'Unknown' ELSE 'Known' END",
    },
  },
  {
    name: 'ISNOTNULL',
    group: 'other',
    signatures: [{ params: '(expression)' }],
    example: "CASE WHEN ISNOTNULL([Customer Email]) THEN 'Known' ELSE 'Unknown' END",
    calculatedDimension: 'only',
  },
  {
    name: 'BETWEEN',
    group: 'other',
    signatures: [{ params: '(expression, low, high)' }],
    example: "CASE WHEN BETWEEN([Cost], 1000, 5000) THEN 'mid-cost' ELSE 'other' END",
    calculatedDimension: 'only',
  },
  {
    name: 'COALESCE',
    group: 'other',
    signatures: [{ params: '(expression 1, expression 2, …)' }],
    example: 'COALESCE([Revenue], [Backup Revenue], 0)',
    calculatedDimension: 'only',
  },
  {
    name: 'ORDERING',
    group: 'other',
    signatures: [{ params: '(aggregation, …)' }],
    example: 'ORDERING(-1 * SUM([Revenue]), MIN([Product]))',
    live: false,
  },
  {
    name: 'RDOUBLE',
    group: 'other',
    signatures: [
      {
        params: '(ordering, "R expression", aggregation 1, aggregation 2, …)',
        example: 'RDOUBLE(ORDERING(SUM([Revenue])), "cumsum(args[[1]])", SUM([Revenue]))',
      },
      {
        params: '(recycle, "R expression", aggregation 1, aggregation 2, …)',
        example: 'RDOUBLE(FALSE, "cumsum(args[[1]])", SUM([Revenue]))',
      },
    ],
    example: 'RDOUBLE(ORDERING(SUM([Revenue])), "cumsum(args[[1]])", SUM([Revenue]))',
    live: false,
  },
  {
    name: 'RINT',
    group: 'other',
    signatures: [
      {
        params: '(ordering, "R expression", aggregation 1, aggregation 2, …)',
        example:
          'RINT(ORDERING(SUM([Revenue])), "kmeans(cbind(args[[1]], args[[2]]), 3)$cluster", SUM([Cost]), SUM([Revenue]))',
      },
      {
        params: '(recycle, "R expression", aggregation 1, aggregation 2, …)',
        example:
          'RINT(FALSE, "kmeans(cbind(args[[1]], args[[2]]), 3)$cluster", SUM([Cost]), SUM([Revenue]))',
      },
    ],
    example:
      'RINT(ORDERING(SUM([Revenue])), "kmeans(cbind(args[[1]], args[[2]]), 3)$cluster", SUM([Cost]), SUM([Revenue]))',
    live: false,
  },
  {
    name: 'RSUM',
    group: 'other',
    signatures: [
      { params: '(aggregation)', example: 'RSUM(SUM([Sales]))' },
      {
        params: '(aggregation, continuous)',
        example: 'RSUM(SUM([Sales]), TRUE)',
      },
    ],
    example: 'RSUM(SUM([Sales]))',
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

/**
 * A form's parameters as the catalogue writes them (see `FunctionSignature.params`), split at the
 * commas between them: a comma inside a field's brackets or a call's parentheses splits nothing.
 *
 * @param params - One form's parameters, such as `([date field], N)` or `(MAX([date field]))`.
 * @returns The parts in order, trimmed.
 */
export function splitParams(params: string): string[] {
  const inner = params.trim().replace(/^\(/, '').replace(/\)$/, '').trim();
  if (!inner) return [];
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    else if (ch === ',' && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * The parameters that take `TRUE` or `FALSE`, by name: a distribution's `cumulative`, the R
 * functions' `recycle`, the running sum's `continuous`.
 */
const BOOLEAN_PARAMS: ReadonlySet<string> = new Set(['cumulative', 'recycle', 'continuous']);

/**
 * Whether an argument of a call takes `TRUE` or `FALSE` in one of the function's forms: `RDOUBLE`
 * opens with `recycle` in one form and with `ordering` in the other.
 *
 * @param entry - The function called.
 * @param index - The argument's position, from 0.
 * @returns Whether a form names a boolean parameter there.
 */
export const takesBoolean = (entry: FunctionEntry, index: number): boolean =>
  entry.signatures.some((signature) =>
    BOOLEAN_PARAMS.has(splitParams(signature.params)[index] ?? ''),
  );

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
    if (ch === '"' || ch === "'") {
      // A string ends where the editor reads it to: a backslash escapes the next character.
      i = readFormulaToken(text, i).end - 1;
    } else if (ch === '[') {
      const end = fieldEnd(text, i);
      i = end < 0 ? text.length : end - 1;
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
  const first = (passed[0] ?? '').trim();
  const firstColumn =
    first.startsWith('[') && fieldEnd(first, 0) === first.length ? first.slice(1, -1) : undefined;
  const firstType = columns.find((column) => column.name === firstColumn)?.type;
  return pickForm(entry, passed.length, firstType);
}

/**
 * Where an example calls a function itself: the call of its own name, not one inside a longer name —
 * `SUM(` in `YTDSUM(` is not SUM's.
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
  const { example } = entry;
  if (!example) return undefined;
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
 * `decimal places` — so a card can colour the argument as the value it takes. An argument the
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
 * A form as a formula writes it: the keyword, then its parameters — inside a scope for a function
 * that means nothing outside one, `(aggregation, NEXT([date field], number of periods))`.
 *
 * @param entry - The catalogue entry to describe.
 * @param index - Which of the entry's signatures to show; defaults to the first.
 * @returns The call, with `()` when the entry has no signature at that index.
 */
export function formatSignature(entry: FunctionEntry, index = 0): string {
  const call = `${entry.name}${entry.signatures[index]?.params ?? '()'}`;
  return entry.scopeOnly ? `(aggregation, ${call})` : call;
}

/**
 * Narrows the catalogue to what the current output type can use.
 *
 * A **measure** formula drops the whole Text group and anything the source marks as
 * calculated-dimension-only. A **calculated dimension** keeps only Text plus the functions marked for
 * it — 37 in all — each with its calculated-dimension wording where it has one.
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
 * the keyword — so typing `average` finds AVG, and `DUPCOUNT`, `SQRT`, `MNDIFF` are reachable by
 * their keywords.
 *
 * @param catalog - The entries to search.
 * @param query - What the user typed; trimmed and matched case-insensitively.
 * @param groupLabel - A group's name as the list shows it.
 * @returns The matching entries in catalogue order, or the whole catalogue for a blank query.
 */
export function searchCatalog(
  catalog: FunctionEntry[],
  query: string,
  groupLabel: (group: FunctionGroup) => string,
): FunctionEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog;
  return catalog.filter(
    (entry) =>
      entry.name.toLowerCase().includes(q) ||
      entry.displayName.toLowerCase().includes(q) ||
      groupLabel(entry.group).toLowerCase().includes(q),
  );
}
