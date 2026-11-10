/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys (a calendar `nextMonth` glyph label and a Time Frame frame name can hold
   the same word), and CLDR plural forms English does not distinguish (`_few`, `_many` on
   `Last N months`) intentionally mirror `_other`. Extracting them to constants would
   fragment the translations for a reviewer walking one section. */
export const translation = {
  errors: {
    noSisenseContext: 'Sisense context is not initialized',
    restApiNotReady: 'Rest API is not initialized',
    componentRenderError: 'Unable to render the component',
    sisenseContextNoAuthentication: 'Authentication method is not specified',
    chartNoSisenseContext:
      'Sisense context for Chart not found. To fix, wrap the component with a Sisense context provider, or provide an existing dataSet via props.',
    widgetByIdNoSisenseContext:
      'Sisense context for Dashboard Widget not found. To fix, wrap the component with a Sisense context provider.',
    widgetByIdInvalidIdentifier:
      'Failed to retrieve widget {{widgetOid}} from dashboard {{dashboardOid}}. ' +
      'Please make sure the dashboard widget exists and is accessible.',
    dashboardWidgetsInvalidIdentifiers:
      'Failed to retrieve dashboard widgets from dashboard {{dashboardOid}}. ' +
      'Please make sure the dashboard exists and is accessible.',
    executeQueryNoSisenseContext:
      'Sisense context for query execution not found. To fix, wrap the component with a Sisense context provider.',
    executeQueryNoDataSource: 'No dataSource provided to execute query',
    dataOptions: {
      noDimensionsAndMeasures:
        'Neither dimensions nor measures found. Data options should have at least one dimension or measure.',
      attributeNotFound: 'Attribute "{{attributeName}}" not found in the data',
      measureNotFound: 'Measure "{{measureName}}" not found in the data',
      filterAttributeNotFound: 'Filter attribute "{{attributeName}}" not found in the data',
      highlightAttributeNotFound: 'Highlight attribute "{{attributeName}}" not found in the data',
    },
    optionsTranslation: {
      invalidStyleOptions: "Invalid style options for '{{chartType}}' chart",
      invalidInternalDataOptions:
        "Data options are not correctly converted for '{{chartType}}' chart",
    },
    themeNotFound: 'Theme with oid {{themeOid}} not found in the connected Sisense environment',
    paletteNotFound: "Palette '{{paletteName}}' not found in the connected Sisense environment",
    chartTypeNotSupported: 'Chart type {{chartType}} is not supported',
    chartInvalidProps: 'Invalid chart props for chart type: {{chartType}}',
    unsupportedWidgetType: 'Cannot extract props for unsupported widget type - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Failed to retrieve dashboard {{dashboardOid}}. Please ensure the dashboard exists, and is accessible to the current user.',
    sharedFormula: {
      identifierExpected:
        'Failed to retrieve shared formula. Please provide oid or both name and datasource. ' +
        'Provided values: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Failed to fetch shared formula by oid {{oid}}',
      failedToFetchByName:
        'Failed to fetch shared formula by name {{name}} and dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: Widget can not be transformed to DTO because of incomplete property ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Saving the widget of type {{chartType}} is not supported',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Pivot widget is not supported for method {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: Text widget is not supported for method {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Only table widget is supported for method {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Only pivot widget is supported for method {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Only text widget is supported for method {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Only custom widget is supported for method {{methodName}}',
      unsupportedWidgetType: 'Unsupported widget type: {{widgetType}}',
      unsupportedFusionWidgetType: 'Unsupported Fusion widget type: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'Filter relationship contains a filter {{filterGuid}} which could not be found in the provided filters',
    invalidFilterType: 'Invalid filter type. Expected: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Datetime level 'seconds' is not supported for this datasource",
    missingMenuRoot: 'Missing initialized menu root',
    missingModalRoot: 'Missing initialized modal root',
    missingDataSource:
      "The 'dataSource' value is missing. It must be provided explicitly, or a 'defaultDataSource' should be specified in the Sisense context provider.",
    incorrectOnDataReadyHandler: "'onDataReady' handler must return a valid data object",
    emptyModel: 'Empty model',
    missingMetadata: 'Missing metadata',
    missingModelTitle: 'Missing model title',
    httpClientNotFound: 'HttpClient not found.',
    serverSettingsNotLoaded: 'Failed to load server settings',
    requiredColumnMissing: 'A required column is missing. {{hint}}',
    unexpectedChartType: 'Unexpected chart type: {{chartType}}',
    noRowNumColumn: 'Data has no row num column: {{columnName}}',
    tickIntervalCalculationFailed:
      'Unable to calculate tick interval. Try specifying datetime granularity.',
    polarChartDesignOptionsExpected: 'Polar chart design options expected for polar chart',
    polarChartDesignOptionsNotExpected:
      'Polar chart design options not expected for non-polar chart',
    indicatorInvalidRelativeSize: 'Invalid relative size options for indicator chart',
    unsupportedMapType: 'Unsupported map type: {{mapType}}',
    mapLoadingFailed: 'Failed loading map',
    cascadingFilterOriginalNotFound:
      'Error in cascading filters reassembling. Original cascading filter not found',
    dashboardLoadFailed: 'Failed to load Dashboard. {{error}}',
    widgetLoadFailed: 'Failed to load Widget. {{error}}',
    failedToAddWidget: 'Failed to add widget to dashboard',
    widgetEmptyResponse: 'Empty response for widget with oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Incorrect operator: {{operator}}',
    synchronizedFilterInvalidProps:
      '`useSynchronizedFilter` hook must take at least one of [non-null `filterFromProps`] or [`createEmptyFilter` function]',
    unexpectedCacheValue: 'Unexpected cache value',
    notAMembersFilter: 'Filter is not a MembersFilter',
    drilldownNoInitialDimension:
      'Initial dimension has to be specified to use drilldown with custom components',
    otherWidgetTypesNotSupported: 'Other widget types are not supported yet',
    dataBrowser: {
      dimensionNotFound: 'Dimension with id {{dimensionId}} not found',
      attributeNotFound: 'Attribute with id {{attributeId}} not found',
    },
    addFilterPopover: {
      noDataSources:
        'No data sources available. Try to define `dataSource` in widgets or `defaultDataSource` on the dashboard level.',
    },
    tabberInvalidConfiguration: 'Tabber widget configuration is invalid',
  },
  notifications: {
    dismiss: 'Dismiss notification',
    auth: {
      sessionExpiredTitle: 'Session expired',
      sessionExpiredMessage: 'Your session has expired. Sign in again to continue.',
      authenticationFailedTitle: 'Authentication failed',
      authenticationFailedMessage:
        'The provided credentials were rejected by the Sisense instance.',
    },
    permission: {
      forbiddenTitle: 'Access denied',
      forbiddenMessage: "You don't have permission to access this data.",
    },
    network: {
      unreachableTitle: 'Connection problem',
      unreachableMessage: 'The Sisense instance could not be reached.',
    },
    server: {
      errorTitle: 'Server error',
      errorMessage: 'The Sisense instance returned an error. Try again later.',
    },
    general: {
      requestFailedTitle: 'Request failed',
      requestFailedMessage: 'A request to the Sisense instance failed.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'No Results',
  filters: 'Filters',
  cancel: 'Cancel',
  includeAll: 'Include all',
  formatting: {
    number: {
      abbreviations: {
        thousand: 'K',
        million: 'M',
        billion: 'B',
        trillion: 'T',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'All items',
    equals: 'Equals {{val}}',
    notEquals: 'Does not equal {{val}}',
    lessThan: 'Less than {{val}}',
    lessThanOrEqual: 'Less than or equal to {{val}}',
    greaterThan: 'Greater than {{val}}',
    greaterThanOrEqual: 'Greater than or equal to {{val}}',
    between: 'Between {{valA}} and {{valB}}',
    notBetween: 'Not between {{valA}} and {{valB}}',
    top: 'Top {{valA}} By {{valB}}',
    bottom: 'Bottom {{valA}} By {{valB}}',
    is: 'Is {{val}}',
    isNot: 'Is not {{val}}',
    contains: 'Contains {{val}}',
    notContains: `Doesn't contain {{val}}`,
    startsWith: 'Starts with {{val}}',
    notStartsWith: `Doesn't start with {{val}}`,
    endsWith: 'Ends with {{val}}',
    notEndsWith: `Doesn't end with {{val}}`,
    like: 'Is like {{val}}',
    byMeasure: 'By measure',
    by: 'by',
  },
  dateFilter: {
    last: 'Last',
    next: 'Next',
    from: 'From',
    to: 'To',
    count: 'Count',
    select: 'Select',
    today: 'Today',
    days: 'Days',
    weeks: 'Weeks',
    months: 'Months',
    quarters: 'Quarters',
    years: 'Years',
    earliestDate: 'Earliest Date',
    latestDate: 'Latest Date',
    todayOutOfRange: 'Today is outside of the available date range',
    dateRange: {
      fromTo: '{{from}} to {{to}}',
      from: 'From {{val}}',
      to: 'To {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Whiskers',
      box: 'Box',
      min: 'Min',
      median: 'Median',
      max: 'Max',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'of total',
      of: 'of',
    },
  },
  advanced: {
    tooltip: {
      min: 'Lower Bound',
      max: 'Upper Bound',
      forecastValue: 'Forecast Value',
      forecast: 'Forecast',
      trend: 'Trend',
      trendLocalValue: 'Local Value',
      confidenceInterval: 'Confidence Interval',
      trendType: 'Type',
      trendDataKey: 'Trend Data',
      trendData: {
        min: 'Min',
        max: 'Max',
        median: 'Median',
        average: 'Average',
      },
    },
  },
  arearange: {
    tooltip: {
      min: 'Min',
      max: 'Max',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'Set filter',
    },
    dateRange: {
      /** Accessible names for the two end fields — no visible per-field label. */
      from: 'From',
      to: 'To',
      /**
       * The cross-end order fault, attached to whichever end was just edited.
       * Parameterless, unlike the per-end format/nonexistent messages.
       */
      invertedFrom: 'Must be earlier than end date',
      invertedTo: 'Must be later than start date',
    },
    /** Numeric Range: accessible names, an unset handle, the field's clear button. */
    numberRange: {
      minimum: 'Minimum',
      maximum: 'Maximum',
      /** Screen-reader value of a handle whose end is empty. */
      notSet: 'Not set',
      /** The field's ✕ button; `field` is Minimum or Maximum. */
      clear: 'Clear {{field}}',
    },
    /** Rank: trigger text, panel labels and accessible names. */
    rank: {
      /** Trigger and hover text with nothing applied; `field` is the ranked-by measure, unescaped. */
      rankedBy: 'Ranked by {{- field}}',
      /** Label over the read-only box that names the measure in the open panel. */
      rankedByLabel: 'Ranked by:',
      /** First row of the hover once a ranking is applied; the measure's name is the row under it. */
      topBy: 'Top {{valA}} By:',
      bottomBy: 'Bottom {{valA}} By:',
      /** Hover hint of the disabled trigger while no measure has been chosen. */
      chooseRankedBy: 'Choose a field to rank by in: Filter Settings › Ranked by',
      /** Accessible name of the Top / Bottom selector. */
      direction: 'Ranking direction',
      /** Accessible name of the count field. */
      count: 'Number of members',
    },
    selectedCount: '{{count}} selected',
    allExceptCount: 'All except {{count}}',
    setupTitle: 'Set up a filter widget',
    setupSubtitle: 'Set a dimension and configure how the filter works',
    emptySetup: 'Set up filter',
    conditionUnsupported: 'Condition is available for text, numeric, and date fields',
    dateCondition: {
      onOrBefore: 'On or before',
      onOrAfter: 'On or after',
      includingCurrent: 'including current',
      includingCurrentLabel: 'Including current',
      countMin: 'Enter a whole number of 1 or more',
      /**
       * One interpolated key per shape — word order and pluralised `{{grain}}` both come from
       * this template, not from concatenating separately-translated words in code.
       * The double braces are i18next placeholders, wrapped in backticks so TSDoc leaves them
       * alone rather than reading them as inline tags.
       */
      // The `-` keeps values unescaped — without it, `/` in a typed date renders as `&#x2F;`.
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'This condition cannot be edited here',
    controls: {
      findInList: 'Find in the list',
      /** Free-text value box in Condition mode (not a member search). */
      enterValue: 'Enter value...',
      noMatches: 'No matches',
      clearSelection: 'Clear selection',
      overflowCount: '+{{count}}',
      select: 'Select',
      selectDateLevel: 'Select date level',
      selectCondition: 'Select condition',
      selectConnector: 'Select AND/OR',
      /** `level` arrives already translated, e.g. `Select Quarter`. */
      selectValues: 'Select {{level}}',
      clear: 'Clear',
      addCondition: '+ Add condition',
      fillOrRemoveCondition: 'Fill this or remove the condition',
      /** Between bounds: upper must exceed lower. */
      rangeOrderError: 'Second value must be greater than the first',
      /** Accessible names for Between min/max inputs (no visible labels). */
      betweenMin: 'Minimum',
      betweenMax: 'Maximum',
      /** Accessible names for the Last / Next count stepper. */
      increaseCount: 'Increase',
      decreaseCount: 'Decrease',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Time frame options',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '{{count}} more time frame',
      moreFrames_few: '{{count}} more time frames',
      moreFrames_many: '{{count}} more time frames',
      moreFrames_other: '{{count}} more time frames',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable: 'No time frames available. Other filters already use these date levels.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to a plural
       * suffix (`_one` / `_few` / `_many` / `_other`) by CLDR rules for the active locale.
       * English uses only `_one` and `_other`, but every plural category CLDR defines for
       * any supported locale must exist on this schema — locales like Russian
       * (`_one` / `_few` / `_many` / `_other`) do not fall back to `_other` within-language
       * when their category is missing, and would resolve through to the English text.
       * `_few` and `_many` here repeat the English `_other` value; per-locale files
       * override them with the grammatically correct form for that language.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Today',
        yesterday: 'Yesterday',
        tomorrow: 'Tomorrow',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'This week',
          month: 'This month',
          quarter: 'This quarter',
          year: 'This year',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Last week',
          week_few: 'Last {{count}} weeks',
          week_many: 'Last {{count}} weeks',
          week_other: 'Last {{count}} weeks',
          month_one: 'Last month',
          month_few: 'Last {{count}} months',
          month_many: 'Last {{count}} months',
          month_other: 'Last {{count}} months',
          quarter_one: 'Last quarter',
          quarter_few: 'Last {{count}} quarters',
          quarter_many: 'Last {{count}} quarters',
          quarter_other: 'Last {{count}} quarters',
          year_one: 'Last year',
          year_few: 'Last {{count}} years',
          year_many: 'Last {{count}} years',
          year_other: 'Last {{count}} years',
          day_few: 'Last {{count}} days',
          day_many: 'Last {{count}} days',
          day_other: 'Last {{count}} days',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Next week',
          week_few: 'Next {{count}} weeks',
          week_many: 'Next {{count}} weeks',
          week_other: 'Next {{count}} weeks',
          month_one: 'Next month',
          month_few: 'Next {{count}} months',
          month_many: 'Next {{count}} months',
          month_other: 'Next {{count}} months',
          quarter_one: 'Next quarter',
          quarter_few: 'Next {{count}} quarters',
          quarter_many: 'Next {{count}} quarters',
          quarter_other: 'Next {{count}} quarters',
          year_one: 'Next year',
          year_few: 'Next {{count}} years',
          year_many: 'Next {{count}} years',
          year_other: 'Next {{count}} years',
          day_few: 'Next {{count}} days',
          day_many: 'Next {{count}} days',
          day_other: 'Next {{count}} days',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'This & last week',
          month: 'This & last month',
          quarter: 'This & last quarter',
          year: 'This & last year',
        },
        thisAndNext: {
          week: 'This & next week',
          month: 'This & next month',
          quarter: 'This & next quarter',
          year: 'This & next year',
        },
      },
    },
    calendar: {
      /** Multi-select trigger, before anything is chosen. */
      selectDates: 'Select dates',
      /** Hover hint on an empty multi-select trigger. */
      multipleDaysHint: 'You can select multiple days',
      /**
       * The entry is not the shape of a date, or its month/day cannot be one.
       *
       * `format` is the reader's own date pattern — `MM/DD/YYYY`, `DD.MM.YYYY`, `YYYY/MM/DD`
       * — so it must stay a placeholder: a pattern written into the translation would be
       * wrong in every locale that does not use it. The `-` keeps the pattern unescaped,
       * without which its separators render as `&#x2F;`.
       */
      formatError: 'Follow {{- format}} format',
      /** The shape is right but the day is not on the calendar, e.g. 02/31. */
      nonexistent: "This date doesn't exist",
      /** Accessible names for the calendar panel, one date and several. */
      chooseDate: 'Choose date',
      chooseDates: 'Choose dates',
      /** Accessible names for the calendar's navigation, which carry glyphs only. */
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      previousYear: 'Previous year',
      nextYear: 'Next year',
      openCalendar: 'Open calendar',
      clearDate: 'Clear date',
    },
  },
  unsupportedFilterMessage: 'Unsupported Filter (applied to the data query)',
  unsupportedFilter: 'Unsupported filter {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Clear Selection',
    selectMenuItem: 'Select',
    unselectMenuItem: 'Un-Select',
  },
  customFilterTileMessage: 'filtered with custom filter',
  filterRelations: {
    and: 'AND',
    or: 'OR',
    andOrFormulaApplied: 'AND/OR Formula applied',
  },
  drilldown: {
    drillMenuItem: 'Drill',
    breadcrumbsAllSuffix: 'All',
    breadcrumbsPrev: 'Prev',
    breadcrumbsNext: 'Next',
    popover: {
      members: 'Members',
      table: 'Table',
      column: 'Column',
    },
  },
  widgetHeader: {
    addTitle: 'Add title',
    info: {
      details: 'Widget Details',
      tooltip: 'Click to view full details',
    },
    chartTableToggle: {
      switchToTable: 'Switch to Table',
      switchToChart: 'Switch to Chart',
    },
    menu: {
      deleteWidget: 'Delete Widget',
      duplicateWidget: 'Duplicate Widget',
      renameWidget: 'Rename Widget',
      distributeEqualWidth: 'Distribute equally in this row',
      download: 'Download',
      csvFile: 'CSV File',
      excelFile: 'Excel File',
      repeatRowsRecommended: 'Repeat rows (Recommended)',
      mergeRows: 'Merge rows',
    },
  },
  customWidgets: {
    registerPrompt:
      'Unknown custom widget type: {{customWidgetType}}. Please register this custom widget.',
  },
  narrativeWidget: {
    generate: 'Generate Narrative',
    regenerate: 'Regenerate',
    retry: 'Retry Generation',
    disclaimer: 'Content is powered by AI, so mistakes are possible.',
    updatedAt: 'Updated {{timestamp}}',
    copy: 'Copy to clipboard',
    copied: 'Copied',
    creditsUsed: '{{usagePercentage}}% of AI credits have been used.',
    aiContextHint: 'For better performance,<br/>add <strong>AI Context</strong>',
    noDataTitle: 'No dashboard data available',
    noDataDescription: 'Once dashboard data is available, you can generate a narrative.',
    failedTitle: 'Unable to generate the narrative',
    failedDescription:
      'Please try again later. If the problem persists, contact your administrator.',
    widgetUnavailable: 'Widget is no longer available.',
  },
  ai: {
    analyticsChatbot: 'Analytics Chatbot',
    dataTopics: 'Data Topics',
    chatbotDescription:
      'Analytics Chatbot is designed to help you interact with your data using natural language.',
    topicSelectPrompt: 'Pick a topic you would like to explore:',
    preview: 'Preview',
    clearHistoryPrompt: 'Do you want to clear this chat?',
    config: {
      inputPromptText: 'Ask a question or type "/" for ideas',
      welcomeText:
        'Welcome to the Analytics Assistant! I can help you explore and gain insights from your data.',
      suggestionsWelcomeText: 'Some questions you may have:',
    },
    buttons: {
      insights: 'Insights',
      correctResponse: 'Correct response',
      incorrectResponse: 'Incorrect response',
      clearChat: 'Clear chat',
      refresh: 'Refresh',
      readMore: 'Show more',
      collapse: 'Show less',
      yes: 'Yes',
      no: 'No',
      seeMore: 'See more',
      generateNarrative: 'Generate AI Narrative',
      hideNarrative: 'Hide AI Narrative',
    },
    disclaimer: {
      poweredByAi: 'Content is powered by AI, so surprises and mistakes are possible.',
      rateRequest: 'Please rate responses so we can improve!',
    },
    errors: {
      chatUnavailable: 'Chat unavailable. Please try again later.',
      fetchHistory:
        "Something went wrong and we were unable to retrieve the chat thread. Let's start over!",
      recommendationsNotAvailable:
        "Recommendations aren't available right now. Try again in a few minutes.",
      insightsNotAvailable: 'No insights available.',
      VectorDBEmptyResponseError:
        'The AI configuration is not ready, please wait a few minutes and try again.',
      LlmBadConfigurationError:
        'The LLM configuration is wrong. Reach out to your Admin to update the LLM provider configuration.',
      ChartTypeUnsupportedError: 'Requested chart type is not supported.',
      BlockedByLlmContentFiltering:
        'This question is blocked by our content management policy. Please try asking a different question.',
      LlmContextLengthExceedsLimitError:
        "Looks like you've reached the message length limit, please clear this conversation.",
      UserPromptExeedsLimitError:
        'The prompt exceeds the limit. Rephrase your question and use shorter prompt.',
      unexpectedChatResponse:
        'Oh snap, something went wrong. Please try again later or try asking a different question.',
      unexpected: 'Oh snap, something went wrong. Please try again later.',
      unknownResponse: 'Received unknown responseType, raw response=',
      invalidInput: 'Invalid input',
      noAvailableDataTopics: 'None of the provided data models or perspectives are available',
      failedToFetchCreditBalance: 'Failed to fetch credit balance',
    },
    quota: {
      exceededErrorTitle: 'AI responses are currently unavailable.',
      exceededErrorDescription:
        "You've reached your company monthly AI quota. The quota will automatically renew on your next monthly usage cycle.",
      warningDescription: "You've used {{usagePercentage}}% of your company monthly AI quota.",
    },
  },
  attribute: {
    datetimeName: {
      years: 'Years in {{columnName}}',
      quarters: 'Quarters in {{columnName}}',
      months: 'Months in {{columnName}}',
      weeks: 'Weeks in {{columnName}}',
      days: 'Days in {{columnName}}',
      hours: 'Hours in {{columnName}}',
      minutes: 'Minutes in {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Apply',
      cancel: 'Cancel',
      selectAll: 'Select All',
      clearAll: 'Clear All',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Not all values displayed. Scroll down the list to load remaining values. You can also use "Is not" condition below to exclude specific values.',
    },
    labels: {
      includeAll: 'Include all (no filter applied)',
      allowMultiSelection: 'Allow multiselect for lists',
      from: 'From',
      to: 'To',
      includeCurrent: 'Including current',
      rankedBy: 'Ranked by',
      selectField: 'Select field',
    },
    placeholders: {
      selectFromList: 'Select from list',
      enterEntry: 'Type your entry...',
      enterValue: 'Enter value...',
      select: 'Select',
    },
    conditions: {
      exclude: 'Is not',
      contains: 'Contains',
      notContain: 'Does not contain',
      startsWith: 'Starts with',
      notStartsWith: 'Does not start with',
      endsWith: 'Ends with',
      notEndsWith: 'Does not end with',
      equals: 'Equals',
      notEquals: 'Does not equal',
      isEmpty: 'Is empty',
      isNotEmpty: 'Is not empty',
      lessThan: 'Smaller than',
      lessThanOrEqual: 'Equals or smaller than',
      greaterThan: 'Greater than',
      greaterThanOrEqual: 'Equals or greater than',
      isWithin: 'Is within',
      /** FilterWidget numeric Condition operator list / trigger (no value placeholders). */
      between: 'Between',
      top: 'Top',
      bottom: 'Bottom',
    },
    validationErrors: {
      invalidNumber: 'Numbers only',
      invalidNumericRange: '"To" must be greater than "From"',
    },
    datetimeLevels: {
      /* `_few`/`_many` only apply to CLDR locales with those plural categories (e.g. Russian);
       * every locale's dictionary must share this shape, so English mirrors `_other`. */
      year: 'Year',
      year_one: 'Year',
      year_few: 'Years',
      year_many: 'Years',
      year_other: 'Years',
      quarter: 'Quarter',
      quarter_one: 'Quarter',
      quarter_few: 'Quarters',
      quarter_many: 'Quarters',
      quarter_other: 'Quarters',
      month: 'Month',
      month_one: 'Month',
      month_few: 'Months',
      month_many: 'Months',
      month_other: 'Months',
      week: 'Week',
      week_one: 'Week',
      week_few: 'Weeks',
      week_many: 'Weeks',
      week_other: 'Weeks',
      day: 'Day',
      day_one: 'Day',
      day_few: 'Days',
      day_many: 'Days',
      day_other: 'Days',
      aggrigatedHour: 'Hour (aggregated)',
      aggrigatedMinutesRoundTo15: '15-min (aggregated)',
    },
    relativeTypes: {
      last: 'Last',
      this: 'This',
      next: 'Next',
    },
    datetimePositions: {
      before: 'Before',
      after: 'After',
    },
  },
  dataBrowser: {
    addFilter: 'Add Filter',
    selectField: 'Select Field',
    configureFilter: 'Configure Filter',
    noResults: 'No results',
    searchPlaceholder: 'Search',
    more: 'More...',
    filter: 'Filter',
    addMeasure: 'Add Measure',
  },
  pivotTable: {
    grandTotal: 'Grand Total',
    subTotal: '{{value}} Total',
    limits: {
      baseNote:
        'Totals may refer to the complete data if set by the dashboard owner. If available, you can use filters to display fewer rows and columns.',
      rowsLimit: 'The Pivot table is limited to {{recordsCount}} records',
      columnsLimit: 'The Pivot table is limited to {{columnsCount}} columns',
      columnsAndRowsLimit:
        'The Pivot table is limited to {{recordsCount}} records and {{columnsCount}} columns',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Undo',
      redo: 'Redo',
      cancel: 'Cancel',
      apply: 'Apply',
      editLayout: 'Edit Layout',
      viewMode: 'Switch to View mode',
      showFilters: 'Show Filters',
      hideFilters: 'Hide Filters',
      columns: 'Columns',
      column: 'Column',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Jump to',
    jumpableTooltip: 'This widget is jumpable',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'First Month',
      lastMonth: 'Last Month',
      previousMonth: 'Previous Month',
      nextMonth: 'Next Month',
      previousGroup: 'Previous Group',
      nextGroup: 'Next Group',
    },
  },
  filterTile: {
    menu: {
      lock: 'Lock',
      unlock: 'Unlock',
      lockGroup: 'Lock Group',
      unlockGroup: 'Unlock Group',
    },
    toggleSwitch: 'Enable/disable filter',
    linkedToWidget: {
      label: 'Linked to filter widget',
      tooltip:
        "This filter can't be edited from the filter panel. Change its values directly on the dashboard.",
      infoAriaLabel: 'Linked to filter widget info',
    },
    convertToWidget: {
      menuItem: 'Add to dashboard',
      dialog: {
        title: 'Add to dashboard',
        confirm: 'Add',
        question: 'Do you still want to add it?',
        stem: 'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will:',
        single: {
          unlock:
            'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will unlock it.',
          makeRegular:
            'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will convert it to regular filter.',
          includeAll:
            "Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will convert it to 'Include all' filter.",
        },
        changes: {
          unlock: 'unlock it',
          makeRegular: 'convert it to regular filter',
          includeAll: "convert it to 'Include all' filter",
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Indicator chart',
    },
    visualization: {
      label: 'Data visualization',
    },
    pivotTable: {
      label: 'Pivot table',
    },
    table: {
      label: 'Data table',
      totalRows: 'Total: {{formattedCount}} rows',
      rowsRange: 'Rows {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Sankey chart has {{stageCount}} stages; more than {{softLimit}} often produces an unreadable diagram. Consider fewer category columns or stricter filters.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'vs prior year',
      vsPriorQuarter: 'vs prior quarter',
      vsPriorMonth: 'vs prior month',
      vsPriorWeek: 'vs prior week',
      vsPriorDay: 'vs prior day',
      vsPriorPeriod: 'vs prior period',
      /** Relation of a `'delta'` comparison to its baseline measure; `label` is the measure's title. */
      vsBaseline: 'vs {{label}}',
      /** Appends the formatted baseline value to a relation caption, e.g. `'vs prior month (35.34M)'`. */
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} of goal ({{goalValue}})',
      toGo: '{{value}} to go',
    },
    /**
     * Locale-aware percent readout: `sign` is `''` or an explicit `+`/`-`, `value` is the
     * formatted magnitude. Locales that place the percent sign before the number (e.g. Turkish
     * `%82`) or insert a space before it (e.g. French `82 %`) override this template.
     */
    percentFormat: '{{sign}}{{value}}%',
  },
  loadingOverlay: {
    label: 'Loading content',
  },
  queryDefinition: {
    showMorePills: 'Show {{count}} more',
    showLess: 'Show less',
    connectorBy: 'by',
    connectorWhere: 'where',
    tooltipType: 'Type',
    tooltipColumn: 'Column',
    tooltipFormula: 'Formula',
    /**
     * Filter pill values (the part after `Label: `). Placeholders carry already-formatted
     * values, so each language can reorder them. Date units are pluralized by `count`;
     * `_few` and `_many` repeat the English `_other` value.
     */
    filterPill: {
      customFilter: 'custom filter',
      empty: 'empty',
      notEmpty: 'not empty',
      not: 'not {{value}}',
      and: 'and',
      or: 'or',
      moreValues: '{{values}} +{{count}} more',
      range: '{{from}} to {{to}}',
      fromToLatest: '{{from}} to latest date',
      earliestTo: 'earliest date to {{to}}',
      dependentOn: 'dependent on {{parents}}',
      dependentFilter: 'dependent filter',
      text: {
        contains: 'contains {{value}}',
        startsWith: 'starts with {{value}}',
        endsWith: 'ends with {{value}}',
        doesntEqual: "doesn't equal {{value}}",
        doesntStartWith: "doesn't start with {{value}}",
        doesntContain: "doesn't contain {{value}}",
        doesntEndWith: "doesn't end with {{value}}",
        like: 'like {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Bottom {{count}}',
        by: '{{rank}} by {{measure}}',
      },
      relative: {
        last: 'last {{count}} {{unit}}',
        next: 'next {{count}} {{unit}}',
        lastTo: 'last {{count}} {{unit}} to {{date}}',
        nextFrom: 'next {{count}} {{unit}} from {{date}}',
        includingCurrent: '{{period}} including current',
        withOffset: '{{period}}, offset {{offset}}',
        today: 'today',
        thisWeek: 'this week',
        thisMonth: 'this month',
        thisQuarter: 'this quarter',
        thisYear: 'this year',
      },
      units: {
        year_one: 'year',
        year_few: 'years',
        year_many: 'years',
        year_other: 'years',
        quarter_one: 'quarter',
        quarter_few: 'quarters',
        quarter_many: 'quarters',
        quarter_other: 'quarters',
        month_one: 'month',
        month_few: 'months',
        month_many: 'months',
        month_other: 'months',
        week_one: 'week',
        week_few: 'weeks',
        week_many: 'weeks',
        week_other: 'weeks',
        day_one: 'day',
        day_few: 'days',
        day_many: 'days',
        day_other: 'days',
        hour_one: 'hour',
        hour_few: 'hours',
        hour_many: 'hours',
        hour_other: 'hours',
        minute_one: 'minute',
        minute_few: 'minutes',
        minute_many: 'minutes',
        minute_other: 'minutes',
      },
    },
  },
  measures: {
    countShort: '# of {{level}}',
    countDistinct: 'Count Unique',
    count: 'Count All',
    average: 'Average',
    sum: 'Sum',
    min: 'Min',
    max: 'Max',
    stdev: 'Standard Deviation',
    median: 'Median',
    variance: 'Variance',
  },
  measuresAgg: {
    countDistinct: '# of unique',
    count: '# of',
    sum: 'Total',
    average: 'Average',
    min: 'Min',
    max: 'Max',
    median: 'Median of',
    variance: 'Variance of',
    stdev: 'Standard Deviation of',
  },
};

/**
 * A reference type containing all currently used translation keys.
 * This type serves as a complete resource for creating custom translations,
 * ensuring that all required keys are present and included.
 * It can also be used as Partial to make sure custom translation does not contain any typos.
 * @example
 * ```typescript
 * import { TranslationDictionary } from '@sisense/sdk-ui';
 *
 * const customTranslationResources: Partial<TranslationDictionary> = {
 * ```
 * @alpha
 */
export type TranslationDictionary = typeof translation;
