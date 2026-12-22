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
    pivotQueryHttpNotSupported: 'This Sisense version cannot load pivot table data over HTTP',
    sisenseClient: {
      disposed: 'Sisense client is disposed',
      incompatible:
        'Sisense client was created by Compose SDK {{clientVersion}}, but the provider runs {{version}}',
      urlMismatch:
        'The url prop ({{- url}}) does not match the URL of the Sisense client ({{- clientUrl}})',
    },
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
    dashboardWidgetQuery: {
      widgetNotFound: 'Widget {{widgetId}} is not on the dashboard',
      unsupportedWidgetType:
        'Widget {{widgetId}} of type {{widgetType}} has no query: only charts and pivot tables do',
    },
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
    tableNoColumns: "Table data options must have a 'columns' array",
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
    /** The tooltip of the on/off switch on a filter's label line. */
    switch: {
      disable: 'Click to disable',
      enable: 'Click to enable',
    },
    /** A locked filter's lock icon, read by assistive technology. */
    lock: {
      locked: 'Locked',
      /** The filter widget menu item that locks every filter of the widget. */
      lock: 'Lock filter',
      /** The same item once every filter of the widget is locked. */
      unlock: 'Unlock filter',
    },
    dateRange: {
      /** Accessible names for the two end fields — no visible per-field label. */
      from: 'From',
      to: 'To',
      /**
       * The cross-end order fau§lt, attached to whichever end was just edited.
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
    /** Label of an empty-string value in the List and the Chips, as Fusion's filter list shows it. */
    blankValue: '(blank)',
    chips: {
      /** Accessible name of the value chips' group and of their `+N` menu. */
      listboxLabel: 'Value options',
      /** Accessible name of the value chips' `+N` chip — how many values are behind it. */
      moreValues_one: '{{count}} more value',
      moreValues_few: '{{count}} more values',
      moreValues_many: '{{count}} more values',
      moreValues_other: '{{count}} more values',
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
    /** Footer text next to Apply / Cancel that says what the edited filter does. */
    description: {
      selectedCount_one: '{{count}} selected',
      selectedCount_few: '{{count}} selected',
      selectedCount_many: '{{count}} selected',
      selectedCount_other: '{{count}} selected',
      accordingToCondition: 'According to the condition',
      range: 'From {{from}} to {{to}}',
      showing: 'Showing:',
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
    formula: 'Formula',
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
    headerFilter: {
      openFilter: 'Filter {{field}}',
      openFilteredFilter: 'Filter {{field}}, filtered',
      lockedNote: 'Locked by the dashboard owner',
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
    filtersPanel: {
      updateOnEveryChange: 'Update on Every Change',
    },
    updateBall: {
      caption: 'UPDATE',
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
          makeRegular:
            'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will convert it to regular filter.',
          includeAll:
            "Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will convert it to 'Include all' filter.",
        },
        changes: {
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
    /**
     * Captions for a headline under a highlight. `periodRange` names an unbroken run of
     * highlighted buckets, `selectedCount` a broken one (several buckets), and `latestOfSelected` the
     * bucket a `'last'` headline shows when several are highlighted.
     */
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} selected',
      latestOfSelected: '{{period}} · latest of {{count}}',
    },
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
  browser: {
    searchPlaceholder: 'Search',
    searchAriaLabel: 'Search',
    clearSearch: 'Clear search',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Nothing matches “{{query}}”',
    noItems: 'No items to show',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'No items fit these filters',
    clearFilters: 'Clear filters',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Search {{filter}}',
      searchPlaceholder: 'Search',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'No matches',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Clear {{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Sort by',
    },
    nothingSelected: 'Nothing selected',
    selectedCount_one: '{{count}} item selected',
    selectedCount_few: '{{count}} items selected',
    selectedCount_many: '{{count}} items selected',
    selectedCount_other: '{{count}} items selected',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Select item',
    clearSelection: 'Clear selection',
    confirmButton: 'Select',
    cancelButton: 'Cancel',
    list: {
      nameColumn: 'Name',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Select all on this page',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'sorted ascending',
      sortedDescending: 'sorted descending',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Resize the {{column}} column',
    },
    view: {
      label: 'View',
      grid: 'Grid view',
      list: 'List view',
    },
    pager: {
      label: 'Pages',
      rowsPerPage: 'Rows per page:',
      previous: 'Previous',
      next: 'Next',
      /** Name of a page number button. */
      goToPage: 'Page {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} of {{count}} item',
      range_few: '{{from}}–{{to}} of {{count}} items',
      range_many: '{{from}}–{{to}} of {{count}} items',
      range_other: '{{from}}–{{to}} of {{count}} items',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'No widgets to show',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'No widgets fit these filters',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Data source',
        dashboard: 'Dashboard',
        widgetType: 'Widget type',
        chartType: 'Chart type',
        owner: 'Author',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Recent',
        lastModified: 'Last modified',
        name: 'Name',
        dashboard: 'Dashboard',
        author: 'Author',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Chart',
        pivot: 'Pivot table',
        text: 'Text',
        filter: 'Filter',
        narrative: 'Narrative',
        custom: 'Custom',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Area',
        areamap: 'Area map',
        arearange: 'Area range',
        bar: 'Bar',
        boxplot: 'Box plot',
        calendarHeatmap: 'Calendar heatmap',
        column: 'Column',
        funnel: 'Funnel',
        indicator: 'Indicator',
        kpi: 'KPI',
        line: 'Line',
        pie: 'Pie',
        polar: 'Polar',
        sankey: 'Sankey',
        scatter: 'Scatter',
        scattermap: 'Scatter map',
        streamgraph: 'Streamgraph',
        sunburst: 'Sunburst',
        table: 'Table',
        treemap: 'Treemap',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} of {{count}} widget',
      pageRange_few: '{{from}}–{{to}} of {{count}} widgets',
      pageRange_many: '{{from}}–{{to}} of {{count}} widgets',
      pageRange_other: '{{from}}–{{to}} of {{count}} widgets',
      selectedCount_one: '{{count}} widget selected',
      selectedCount_few: '{{count}} widgets selected',
      selectedCount_many: '{{count}} widgets selected',
      selectedCount_other: '{{count}} widgets selected',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensions',
        measures: 'Measures',
        dashboard: 'Dashboard',
        dataSource: 'Data Source',
        author: 'Author',
        lastModified: 'Modified',
      },
    },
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
  /**
   * The formula editor (`domains/formulas/formula-editor`), the Formulas page dialogs included.
   * `<name></name>`, `<query></query>`: where the editor puts a name or the search text, in bold.
   */
  formulaEditor: {
    /**
     * The function catalogue's texts, by the function's keyword: the catalogue
     * (`core/function-catalog.ts`) holds the keywords, the forms and the examples, which are the
     * formula and are never translated. `forms` holds a form's own description by the form's
     * index, `calculatedDimension` the wording for calculated dimensions, and `args` each argument's
     * name by the camelCase of the name its form writes (`decimal places` → `decimalPlaces`).
     */
    functions: {
      groups: {
        statistical: 'Statistical',
        text: 'Text',
        math: 'Math',
        datetime: 'Date & Time',
        other: 'Other',
      },
      args: {
        rExpression: 'R expression',
        aggregation: 'aggregation',
        condition: 'condition',
        continuous: 'continuous',
        cumulative: 'cumulative',
        dateField: 'date field',
        decimalPlaces: 'decimal places',
        degreesOfFreedom: 'degrees of freedom',
        divisor: 'divisor',
        endDate: 'end date',
        expression: 'expression',
        field: 'field',
        groupByField: 'group by field',
        high: 'high',
        lambda: 'lambda',
        length: 'length',
        low: 'low',
        mean: 'mean',
        newString: 'new string',
        numberOfDays: 'number of days',
        numberOfHours: 'number of hours',
        numberOfMinutes: 'number of minutes',
        numberOfMonths: 'number of months',
        numberOfPeriods: 'number of periods',
        numberOfQuarters: 'number of quarters',
        numberOfSeconds: 'number of seconds',
        numberOfYears: 'number of years',
        numericField: 'numeric field',
        oldString: 'old string',
        ordering: 'ordering',
        power: 'power',
        rankType: 'rank type',
        recycle: 'recycle',
        result: 'result',
        standardDeviation: 'standard deviation',
        startDate: 'start date',
        startPosition: 'start position',
        text: 'text',
        valueIfFalse: 'value if false',
        valueIfTrue: 'value if true',
      },
      AVG: {
        name: 'Average',
        description: 'Calculates the mean average of the given values.',
        forms: {
          '1': 'Returns the average of the aggregation values from all aggregated group by field members.',
        },
      },
      CONTRIBUTION: {
        name: 'Contribution',
        description: 'Calculates the percentage of total.',
      },
      CORREL: {
        name: 'Correlation',
        description: 'Returns the correlation coefficient of two numeric fields.',
        forms: {
          '1': 'Returns the correlation coefficient of two numeric fields grouped by another field.',
        },
      },
      COUNT: {
        name: 'Count',
        description: 'Counts the number of unique values within the given values.',
        forms: {
          '1': 'Returns the number of unique aggregation values from all aggregated group by field members.',
        },
      },
      DUPCOUNT: {
        name: 'Count All',
        description:
          'Returns the actual item count of the given list of items, including duplicates.',
      },
      COVARP: {
        name: 'Covariance (Population)',
        description: 'Returns the population covariance of numeric field A and numeric field B.',
        forms: {
          '1': 'Returns the population covariance of the two aggregations, grouped by the group by field.',
        },
      },
      COVAR: {
        name: 'Covariance (Sample)',
        description: 'Returns the sample covariance of numeric field A and numeric field B.',
        forms: {
          '1': 'Returns the sample covariance of the two provided aggregations, grouped by the group by field.',
        },
      },
      EXPONDIST: {
        name: 'Exponential Distribution',
        description:
          'Returns the exponential distribution for a given value and a supplied distribution parameter lambda. Cumulative: TRUE = Cumulative distribution function, FALSE = Probability density function.',
      },
      INTERCEPT: {
        name: 'Intercept',
        description:
          'Returns the intercept of the linear regression line through a supplied series of x- and y- values.',
      },
      LARGEST: {
        name: 'Largest',
        description: 'Returns the k-th largest value in a field.',
      },
      MAX: {
        name: 'Maximum',
        description: 'Returns the maximum value among the given values.',
        forms: {
          '1': 'Returns the latest date among the given dates.',
          '2': 'Returns the maximal aggregation value from all aggregated group by field members.',
        },
      },
      MEDIAN: {
        name: 'Median',
        description: 'Calculates the median of the given values.',
      },
      MIN: {
        name: 'Minimum',
        description: 'Returns the minimum value among the given values.',
        forms: {
          '1': 'Returns the earliest date among the given dates.',
          '2': 'Returns the minimal aggregation value from all aggregated group by field members.',
        },
      },
      MODE: {
        name: 'Mode',
        description: 'Returns the most frequently occurring value in a field.',
      },
      NORMDIST: {
        name: 'Normal Distribution',
        description:
          'Returns the normal distribution for a given value, a supplied distribution mean and standard deviation. Cumulative: TRUE = Cumulative Normal Distribution Function, FALSE = Normal Probability Density Function.',
      },
      PERCENTILE: {
        name: 'Percentile',
        description:
          'Returns the k-th percentile value from the given field. k is any number between 0 and 1 inclusive.',
        forms: {
          '1': 'Returns the k-th percentile of the aggregation values over the members of the group-by field. k is any number between 0 and 1 inclusive.',
        },
      },
      POISSONDIST: {
        name: 'Poisson Distribution',
        description:
          'Returns the poisson distribution for a given value and a supplied distribution mean. Cumulative: TRUE = Cumulative distribution function, FALSE = Probability mass function.',
      },
      QUARTILE: {
        name: 'Quartile',
        description:
          'Returns the k-th quartile for the given field.\nk = 0 returns the Minimum value.\nk = 1 returns the first quartile (25th percentile).\nk = 2 returns the Median value (50th percentile).\nk = 3 returns the third quartile (75th percentile).\nk = 4 returns the Maximum value.',
        forms: {
          '1': 'Returns the k-th quartile for the given numeric expression per group by field.',
        },
      },
      RANK: {
        name: 'Rank',
        description:
          'Returns the rank of a value in a list of values.\n"ASC/DESC" - Optional. By default sort order is ascending.\n"rank type" - Optional. By default the type is standard competition ranking ("1224" ranking). Support also modified competition ranking ("1334" ranking), dense ranking ("1223" ranking) and ordinal ranking ("1234" ranking).',
        forms: {
          '1': 'Returns the rank of a value in a list of values.\n"ASC/DESC" - Optional. By default sort order is ascending.\n"rank type" - Optional. By default the type is standard competition ranking ("1224" ranking). Support also modified competition ranking ("1334" ranking), dense ranking ("1223" ranking) and ordinal ranking ("1234" ranking).\ngroup by field 1, group by field 2, … - Rank partitions fields; each must also be a dimension of the widget.',
        },
      },
      SKEWP: {
        name: 'Skew (Population)',
        description:
          'Returns the skewness of the distribution of a given value in the population. With a group-by field, of the aggregation over its members.',
        forms: {
          '1': 'Returns the skewness of the distribution of the aggregation values over the members of the group-by field, in the population.',
        },
      },
      SKEW: {
        name: 'Skew (Sample)',
        description:
          'Returns the skewness of the distribution of a given value (sample). With a group-by field, of the aggregation over its members.',
        forms: {
          '1': 'Returns the skewness of the distribution of the aggregation values over the members of the group-by field.',
        },
      },
      SLOPE: {
        name: 'Slope',
        description:
          'Returns the slope of a linear regression line through the provided series of x and y values.\nNote: Date and Time data types are not supported. Convert these types to custom numeric fields.',
      },
      STDEVP: {
        name: 'Standard Deviation (Population)',
        description: 'Returns the Standard Deviation of the given values (Population).',
      },
      STDEV: {
        name: 'Standard Deviation (Sample)',
        description: 'Returns the Standard Deviation of the given values (Sample).',
      },
      TDIST: {
        name: 'T Distribution',
        description:
          "Returns the student's T-distribution for a given value and a supplied number of degrees of freedom (must be ≥ 1). Cumulative: TRUE = Cumulative Distribution Function, FALSE = Probability Density Function.",
      },
      VARP: {
        name: 'Variance (Population)',
        description: 'Returns the Variance of the given values (Population).',
      },
      VAR: {
        name: 'Variance (Sample)',
        description: 'Returns the Variance of the given values (Sample).',
      },
      CONCAT: {
        name: 'Concat',
        description: 'Merges two or more separate expressions into one unified expression.',
      },
      CONTAINS: {
        name: 'Contains',
        description:
          'Returns true if expression contains text. Can be used only as a condition in IF or CASE WHEN.',
      },
      ENDSWITH: {
        name: 'Ends With',
        description:
          'Returns true if expression ends with text. Can be used only as a condition in IF or CASE WHEN.',
      },
      LEFT: {
        name: 'Left',
        description: 'Returns the leftmost length characters of an expression.',
      },
      LENGTH: {
        name: 'Length',
        description: 'Returns the length of an expression.',
      },
      LIKE: {
        name: 'Like',
        description:
          'Returns true if expression matches the pattern in text. Use % for any number of characters and _ for one character. Can be used only as a condition in IF or CASE WHEN.',
      },
      REPLACEALL: {
        name: 'ReplaceAll',
        description:
          'Returns the expression with every occurrence of the old string replaced by the new string.',
      },
      RIGHT: {
        name: 'Right',
        description: 'Returns the rightmost length characters of an expression.',
      },
      STARTSWITH: {
        name: 'Starts With',
        description:
          'Returns true if expression starts with text. Can be used only as a condition in IF or CASE WHEN.',
      },
      SUBSTRING: {
        name: 'Substring',
        description:
          'Returns the characters of an expression starting from the start position. When length is omitted, returns all characters to the end. The first character is at position 1.',
      },
      TOSTRING: {
        name: 'To String',
        description:
          'Casts the input value to a string format. Text fields are returned unchanged.',
      },
      ABS: {
        name: 'Abs',
        description: 'Returns the absolute value of the given value.',
      },
      ACOS: {
        name: 'Acos',
        description:
          'Returns the angle, in radians, whose cosine is the given numeric expression. Also referred to as arccosine.',
        note: 'ACOS takes only values from -1 to 1, so the example uses the ratio of cost to revenue rather than a sum.',
      },
      ASIN: {
        name: 'Asin',
        description:
          'Returns the angle, in radians, whose sine is the given numeric expression. Also referred to as arcsine.',
        note: 'ASIN takes only values from -1 to 1, so the example uses the ratio of cost to revenue rather than a sum.',
      },
      ATAN: {
        name: 'Atan',
        description:
          'Returns the angle in radians whose tangent is the given numeric expression. Also referred to as arctangent.',
      },
      CEILING: {
        name: 'Ceiling',
        description: 'Returns number rounded up to the nearest multiple of "1".',
      },
      COS: {
        name: 'Cos',
        description: 'Returns the trigonometric cosine of the given angle (in radians).',
      },
      COSH: {
        name: 'Cosh',
        description: 'Returns the hyperbolic cosine of the given value.',
      },
      COT: {
        name: 'Cot',
        description: 'Returns the trigonometric cotangent of the given angle (in radians).',
      },
      EXP: {
        name: 'Exponential',
        description: 'Returns the exponential value of the given value.',
      },
      FLOOR: {
        name: 'Floor',
        description: 'Returns number rounded down to the nearest multiple of "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Returns the base-e logarithm of the given value.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Returns the base-10 logarithm of the given value.',
      },
      MOD: {
        name: 'Mod',
        description: 'Returns the remainder after a number is divided by a divisor.',
      },
      POWER: {
        name: 'Power',
        description: 'Returns the results of the given value raised to a supplied power.',
      },
      QUOTIENT: {
        name: 'Quotient',
        description: 'Returns the integer portion of a division.',
      },
      ROUND: {
        name: 'Round',
        description: 'Returns number rounded to a specified number of digits.',
      },
      SIN: {
        name: 'Sin',
        description: 'Returns the trigonometric sine of the given angle (in radians).',
      },
      SINH: {
        name: 'Sinh',
        description: 'Returns the hyperbolic sine of the given value.',
      },
      SQRT: {
        name: 'Square root',
        description: 'Returns the square root of the given value.',
      },
      SUM: {
        name: 'Sum',
        description: 'Calculates the total of the given values.',
        forms: {
          '1': 'Returns the total of the aggregation values from all aggregated group by field members.',
        },
      },
      TAN: {
        name: 'Tan',
        description: 'Returns the trigonometric tangent of the given angle (in radians).',
      },
      TANH: {
        name: 'Tanh',
        description: 'Returns the hyperbolic tangent of the given value.',
      },
      ADDDAYS: {
        name: 'Add Days',
        description: 'Returns the specified datetime plus the number of days.',
      },
      ADDHOURS: {
        name: 'Add Hours',
        description: 'Returns the specified datetime plus the number of hours.',
      },
      ADDMINUTES: {
        name: 'Add Minutes',
        description: 'Returns the specified datetime plus the number of minutes.',
      },
      ADDMONTHS: {
        name: 'Add Months',
        description: 'Returns the specified datetime plus the number of months.',
      },
      ADDQUARTERS: {
        name: 'Add Quarters',
        description: 'Returns the specified datetime plus the number of quarters.',
      },
      ADDSECONDS: {
        name: 'Add Seconds',
        description: 'Returns the specified datetime plus the number of seconds.',
      },
      ADDYEARS: {
        name: 'Add Years',
        description: 'Returns the specified datetime plus the number of years.',
      },
      CURRENTDATE: {
        name: 'Current Date',
        description: "Returns today's date, with the time set to 00:00:00. Takes no arguments.",
      },
      DDIFF: {
        name: 'Day Difference',
        description:
          'Returns the difference between start date and end date in days.\nIn a measure, wrap it in an aggregation, such as AVG.',
        calculatedDimension: {
          description: 'Returns the difference between start date and end date in days.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          "Calculates the difference between this month's data and the data from the previous month. The time dimension to be used is determined by the time resolution in the widget/dashboard.",
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description:
          'Calculates the difference between the current time period and a previous period.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          "Calculates the difference between this quarter's data and the data from the previous quarter. The time dimension to be used is determined by the time resolution in the widget/dashboard.",
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          "Calculates the difference between this week's data and the data from the previous week. The time dimension to be used is determined by the time resolution in the widget/dashboard.",
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          "Calculates the difference between this year's data and the data from the previous year. The time dimension to be used is determined by the time resolution in the widget/dashboard.",
      },
      GETDAY: {
        name: 'Get Day',
        description: 'Returns an integer that represents the day of the specified datetime.',
      },
      GETHOUR: {
        name: 'Get Hour',
        description: 'Returns an integer that represents the hour of the specified datetime.',
      },
      GETMINUTE: {
        name: 'Get Minute',
        description: 'Returns an integer that represents the minute of the specified datetime.',
      },
      GETMONTH: {
        name: 'Get Month',
        description: 'Returns an integer that represents the month of the specified datetime.',
      },
      GETQUARTER: {
        name: 'Get Quarter',
        description: 'Returns an integer that represents the quarter of the specified datetime.',
      },
      GETSECOND: {
        name: 'Get Second',
        description: 'Returns an integer that represents the second of the specified datetime.',
      },
      GETYEAR: {
        name: 'Get Year',
        description: 'Returns an integer that represents the year of the specified datetime.',
      },
      GROWTH: {
        name: 'Growth',
        description:
          'Calculates growth over time. The time dimension to be used is determined by the time resolution in the widget/dashboard.\nFor example:\nIf this month your value is 12, and last month it was 10, your Growth for this month is 20% (0.2).\nCalculation: (12 - 10) / 10 = 0.2.\nIf this year your value is 80, and last year it was 100, your Growth for this year is -20% ( -0.2).\nCalculation: (80 - 100) / 100 = -0.2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Calculates the growth from the past month to the current month. The time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Calculates the growth from the past quarter to the current quarter. The time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Calculates the growth from the past week to the current week. The time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Calculates the growth from the past year to the current year. The time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      GROWTHRATE: {
        name: 'Growth Rate',
        description:
          'Calculates growth rate over time. The time dimension to be used is determined by the time resolution in the widget/dashboard.\nFor example:\nIf this month your value is 12, and last month it was 10, your Growth rate for this month is 12/10 = 120% (1.2).\nCalculation: 12 / 10 = 1.2.\nIf this year your value is 80, and last year it was 100, your Growth for this year is 80/100 = 80% ( 0.8).\nCalculation: 80 / 100 = 0.8.',
      },
      HDIFF: {
        name: 'Hour Difference',
        description:
          'Returns the difference between start date and end date in hours.\nIn a measure, wrap it in an aggregation, such as AVG.',
        calculatedDimension: {
          description: 'Returns the difference between start date and end date in hours.',
        },
      },
      MNDIFF: {
        name: 'Minute Difference',
        description:
          'Returns the difference between start date and end date in minutes.\nIn a measure, wrap it in an aggregation, such as AVG.',
      },
      MDIFF: {
        name: 'Month Difference',
        description:
          'Returns the difference between start date and end date in months.\nIn a measure, wrap it in an aggregation, such as AVG.',
        calculatedDimension: {
          description: 'Returns the difference between start date and end date in months.',
        },
      },
      MTDAVG: {
        name: 'Month to Date Average',
        description:
          'Returns the running average starting from the beginning of the month up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years.',
      },
      MTDSUM: {
        name: 'Month to Date Sum',
        description:
          'Returns the running total starting from the beginning of the month up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years.',
      },
      NEXT: {
        name: 'Next',
        description:
          'Returns the time period member in date field which is the number of periods after the current member.\nThis function only works as a scope function and not by itself.\nThe example returns the value 2 months ahead of the current member.',
      },
      NOW: {
        name: 'Now',
        description:
          'Returns the value for the current time period. Supports day, month, quarter or year. The Now function receives a date dimension and its level and returns all the members in that dimension which match the current query execution time.\nNote: This function only works as a scope function and not by itself.\nThe example returns the value for the current day.',
      },
      PASTDAY: {
        name: 'Past Day',
        description: 'Calculates the value for the past (previous) day.',
        forms: {
          '1': 'Returns the date value for the past (previous) day.',
        },
      },
      PASTMONTH: {
        name: 'Past Month',
        description:
          "Calculates the value for the same period in the past (previous) month.\nFor example:\nIf you're looking at a specific day, you will see the value of the same day one month back.",
        forms: {
          '1': 'Returns the date value for the same period in the past (previous) month.',
        },
      },
      PASTQUARTER: {
        name: 'Past Quarter',
        description:
          "Calculates the value for the same period in the past (previous) quarter.\nFor example:\nIf you're looking at a specific day, you will see the value of the same day one quarter back.\nIf you're looking at a specific month, you will see the value of the same month one quarter back.",
        forms: {
          '1': 'Returns the date value for the same period in the past (previous) quarter.',
        },
      },
      PASTWEEK: {
        name: 'Past Week',
        description: 'Calculates the value for the same period in the past (previous) week.',
        forms: {
          '1': 'Returns the date value for the same period in the past (previous) week.',
        },
      },
      PASTYEAR: {
        name: 'Past Year',
        description:
          "Calculates the value for the same period in the past (previous) year.\nFor example:\nIf you're looking at a specific day, you will see the value of the same day one year back.\nIf you're looking at a specific month, you will see the value of the same month one year back.",
        forms: {
          '1': 'Returns the date value for the same period in the past (previous) year.',
        },
      },
      PREV: {
        name: 'Prev',
        description:
          'Returns the time period member in date field which is the number of periods back from the current member. This function only works as a scope function and not by itself.\nThe example returns the value 2 months back.',
      },
      QDIFF: {
        name: 'Quarter Difference',
        description:
          'Returns the difference between start date and end date in quarters.\nIn a measure, wrap it in an aggregation, such as AVG.',
      },
      QTDAVG: {
        name: 'Quarter to Date Average',
        description:
          'Returns the running average starting from the beginning of the quarter up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years.',
      },
      QTDSUM: {
        name: 'Quarter to Date Sum',
        description:
          'Returns the running total starting from the beginning of the quarter up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years.',
      },
      SDIFF: {
        name: 'Second Difference',
        description:
          'Returns the difference between start date and end date in seconds.\nIn a measure, wrap it in an aggregation, such as AVG.',
      },
      TODATETIME: {
        name: 'To Date Time',
        description:
          'Converts a text value to a datetime.\nAccepted formats are:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nWhen the time is omitted, it is set to 00:00:00.',
      },
      WTDAVG: {
        name: 'Week to Date Average',
        description:
          'Returns the running average starting from the beginning of the week up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years, quarters or months.',
      },
      WTDSUM: {
        name: 'Week to Date Sum',
        description:
          'Returns the running total starting from the beginning of the week up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.\nReturns 0 if the active time resolution is years, quarters or months.',
      },
      YDIFF: {
        name: 'Year Difference',
        description:
          'Returns the difference between start date and end date in years.\nIn a measure, wrap it in an aggregation, such as AVG.',
        calculatedDimension: {
          description: 'Returns the difference between start date and end date in years.',
        },
      },
      YTDAVG: {
        name: 'Year to Date Average',
        description:
          'Returns the running average starting from the beginning of the year up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      YTDSUM: {
        name: 'Year to Date Sum',
        description:
          'Returns the running total starting from the beginning of the year up to the current time period member.\nThe time dimension to be used is determined by the time resolution in the widget/dashboard.',
      },
      ALL: {
        name: 'All',
        description: 'Ignores the scope set on the dimension.',
        note: 'The example reads sales across all countries, whatever the Country filter holds.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Returns the result of the first condition evaluated as true.\nWhen no condition is true, the ELSE result is returned if one is defined.',
      },
      IF: {
        name: 'If',
        description:
          'Returns "value if true" when the condition is true and "value if false" when the condition is false. Nested conditional statements are supported.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          "Returns true if the expression doesn't contain data (Null). Can be used as a condition when writing conditional statements.",
        calculatedDimension: {
          description:
            'Returns true when expression is empty (Null), and false when it has a value. Use only in the condition of a CASE WHEN or IF statement.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'Returns true when expression has a value, and false when it is empty (Null). Use only in the condition of a CASE WHEN or IF statement.',
      },
      BETWEEN: {
        name: 'Between',
        description:
          'Returns true when expression is greater than or equal to low and less than or equal to high, otherwise false. Both ends of the range are included. Works with numeric and date fields. If low is greater than high, returns false. Use only in the condition of a CASE WHEN or IF statement.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Returns the first expression that has a value (is not Null), checking from left to right. If all of them are empty (Null), returns Null. Works with numeric, text and date fields; all arguments must be the same type. Only the last argument can be a constant value.',
      },
      ORDERING: {
        name: 'Ordering',
        description:
          "Returns each row's position, 1, 2, 3…, as if the rows were sorted by the given expressions in ascending order.",
        note: 'Multiply by -1 to sort descending; each next expression breaks ties. All expressions must be aggregated. Mostly used as the ordering in RDOUBLE and RINT.',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          'Sends the aggregations to R, runs the R expression on them and returns a decimal number for each row.\nIn the R expression, args[[1]] is the first aggregation, args[[2]] the second, and so on; the code must return one value per row. ordering, made with ORDERING(…), sorts the rows before they go to R; it can be left out.',
        forms: {
          '1': 'recycle: TRUE reuses the cached result, FALSE runs the R expression again; TRUE by default. Use FALSE when the R expression is random.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          'Sends the aggregations to R, runs the R expression on them and returns a whole number for each row.\nIn the R expression, args[[1]] is the first aggregation, args[[2]] the second, and so on; the code must return one value per row. ordering, made with ORDERING(…), sorts the rows before they go to R; it can be left out.',
        forms: {
          '1': 'recycle: TRUE reuses the cached result, FALSE runs the R expression again; TRUE by default. Use FALSE when the R expression is random.',
        },
      },
      RSUM: {
        name: 'Running Sum',
        description:
          "Running total of the measure: each row adds its value to the rows before it, in the widget's current sort order.\nWith two or more dimensions in Rows, the total starts over for each value of the outer one, e.g. every year.",
        forms: {
          '1': 'continuous: TRUE keeps adding up across all dimensions in Rows instead of starting over; FALSE by default.',
        },
      },
    },
    common: {
      cancel: 'Cancel',
      close: 'Close',
      back: 'Back',
      save: 'Save',
      saving: 'Saving…',
      next: 'Next',
      ok: 'OK',
      apply: 'Apply',
      delete: 'Delete',
      edit: 'Edit',
      expand: 'Expand',
      collapse: 'Collapse',
      duplicate: 'Duplicate',
      /** Opens Manage for a shared formula: a row's button, the formula's card. */
      manage: 'Manage',
      tryAgain: 'Try again',
      showMore: 'Show more',
      showLess: 'Show less',
      notSet: 'Not set',
      noDescription: 'No description',
      /** A place "Used in" lists with no title of its own, worded as Fusion's own editor lists it. */
      untitled: '(No title)',
      /** The name a formula gets when it is saved without one; it is stored with the formula. */
      customFormula: 'Custom formula',
    },
    editor: {
      levels: {
        formula: 'Formula',
        editFormula: 'Edit formula',
        editDetails: 'Edit details',
        details: 'Details',
        setup: 'Setup',
        createFormula: 'Create formula',
        createNewFormula: 'Create new formula',
        yourFormula: 'Your formula',
        newFormula: 'New formula',
        saveAsShared: 'Save as shared',
        rankBy: 'Rank by',
        /** A token's filter step; `name` is the column's name: `Brand filter`. */
        filter: '{{name}} filter',
      },
      titleBar: {
        /** Back's name; `name` is the level it goes to: a step, a formula's name, the host's popup. */
        backTo: 'Back to {{name}}',
        backToFormula: 'Back to the formula',
        backToYourFormula: 'Back to your formula',
      },
      path: {
        /** A flow's name before its steps: `Create formula: Setup › Formula › Details`. */
        flowName: '{{name}}:',
        folded: 'The levels in between',
        showFolded: 'Show the levels in between',
      },
      errors: {
        saveFailed: 'Could not save the formula.',
        duplicateFailed: 'Could not duplicate the formula.',
        nameTaken: 'A formula named “{{name}}” already exists.',
      },
      placeholder: {
        measure: 'Start typing your expression...',
        /** `example` is a formula, shown as it is. */
        calculatedDimension: 'e.g. {{example}}',
      },
      loading: 'Loading the formula editor',
      resizePreview: 'Resize the results preview',
    },
    formulaCard: {
      toolbar: {
        title: 'Formula',
        undo: 'Undo (Ctrl+Z)',
        redo: 'Redo (Ctrl+Y)',
        format: 'Format formula',
      },
      status: {
        valid: 'Valid',
        empty: 'Empty formula',
        /** No message to show: how many errors the formula has. */
        errorCount_one: '{{count}} error',
        errorCount_few: '{{count}} errors',
        errorCount_many: '{{count}} errors',
        errorCount_other: '{{count}} errors',
        /** The first error's message, and how many more errors there are (`count`). */
        errorWithMore_one: '{{message}} (+{{count}} more)',
        errorWithMore_few: '{{message}} (+{{count}} more)',
        errorWithMore_many: '{{message}} (+{{count}} more)',
        errorWithMore_other: '{{message}} (+{{count}} more)',
        /** The server turned the formula down without saying why. */
        invalidFormula: 'Invalid formula.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Functions',
        columns: 'Columns',
        sharedFormulas: 'Shared formulas',
        /** The shared formulas tab in the small dialog. */
        sharedFormulasCompact: 'Formulas',
      },
      functions: {
        search: 'Search functions',
        noMatch: 'No function matches <query></query>',
        noMatchHint: 'Search covers the function name, its keyword and its group.',
      },
      columns: {
        search: 'Search columns',
        noMatch: 'No columns found',
        /** Accessible name of a column row's aggregation button. */
        aggregationsFor: 'Aggregations for {{table}} {{column}}',
      },
      shared: {
        search: 'Search shared formulas',
        none: 'No shared formulas yet.',
        noMatch: 'No shared formula matches <query></query>',
        /** Marks the row of the formula being edited. */
        editing: 'Editing',
        /** Accessible name of a row's Manage button. */
        manageFormula: 'Manage {{name}}',
      },
    },
    functionCard: {
      previousForm: 'Previous form',
      nextForm: 'Next form',
      /** The pager over a function's forms. */
      formOf: '{{current}} of {{total}}',
      example: 'Example',
    },
    preview: {
      title: 'Results preview',
      placeholder: 'Enter a formula to see its result',
      queryError: "Couldn't run the formula (check the data connection)",
      /** The query's failure, with the instance's reason for it, as it gave it. */
      queryErrorReason: "Couldn't run the formula: {{reason}}",
      noValues: 'The formula returns no values',
      /** A calculated dimension's values, all on one page. */
      valueCount_one: '{{count}} value',
      valueCount_few: '{{count}} values',
      valueCount_many: '{{count}} values',
      valueCount_other: '{{count}} values',
      /** The rows on the page, while the total is not known. */
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} of {{total}}',
      previousPage: 'Previous page',
      nextPage: 'Next page',
    },
    ai: {
      prompt: {
        /** Accessible name of the prompt input. */
        label: 'Describe the formula for the AI to generate',
        placeholder: 'Describe what you want to calculate…',
        generate: 'Generate',
        generating: 'Generating…',
        /** `prompt` is the user's own text. */
        generatingFrom: 'Generating from “{{prompt}}”…',
        stop: 'Stop',
      },
      suggestion: {
        title: 'AI suggestion',
        notInserted: 'Not inserted yet · read-only',
        accept: 'Accept',
        reject: 'Reject',
        rejectHint: 'Reject — restore the formula from before the prompt',
      },
      explain: {
        button: 'Explain',
        hint: 'Explain the current formula',
        hintEmpty: 'Write a formula to explain it',
        title: 'How this formula works',
        busy: 'Explaining…',
        close: 'Close explanation',
      },
      errors: {
        requestFailed: 'The AI request failed.',
        notConnected: 'Not connected to a Sisense instance.',
        quotaExhausted: 'The AI usage quota for this instance has been exhausted.',
        serviceStatus: 'The AI service returned status "{{status}}".',
        emptyResponse: 'The AI service returned an empty response.',
      },
    },
    /** CodeMirror's own phrases that a screen reader says. */
    engine: {
      completions: 'Completions',
      selectionDeleted: 'Selection deleted',
    },
    token: {
      name: {
        /** Accessible name of the field that renames the token. */
        label: 'Rename this token',
        hint: 'The name this token reads by. What it points at never changes.',
      },
      rename: 'Rename',
      /** Puts a shared formula's definition in place of its token. */
      detach: 'Detach',
      table: 'Table',
      column: 'Column',
      aggregation: {
        label: 'Aggregation',
        hint: 'How this token reads the column. Changing it does not change the formula.',
      },
      filter: {
        label: 'Filter',
        add: 'Add filter',
        edit: 'Edit filter',
        remove: 'Remove filter',
      },
    },
    columns: {
      /** Group header for columns the host gave no table. */
      ungroupedTable: 'Columns',
      aggregationGroup: {
        continuous: 'Continuous',
        aggregated: 'Aggregated',
      },
      /** The aggregation menu's entries; `# of …` counts the distinct values of a date level. */
      aggregation: {
        allItems: 'All items',
        sum: 'Sum',
        countAll: 'Count all',
        countUnique: 'Count unique',
        min: 'Min',
        max: 'Max',
        average: 'Average',
        median: 'Median',
        variance: 'Variance',
        standardDeviation: 'Standard deviation',
        years: 'Years',
        quarters: 'Quarters',
        months: 'Months',
        weeks: 'Weeks',
        days: 'Days',
        countOfYears: '# of years',
        countOfQuarters: '# of quarters',
        countOfMonths: '# of months',
        countOfWeeks: '# of weeks',
        countOfDays: '# of days',
        time: 'Time',
        everyMinute: 'Every minute',
        roundTo15Min: 'Round to 15 min',
        roundTo30Min: 'Round to 30 min',
        hours: 'Hours',
      },
    },
    filter: {
      /** `<name>{{name}}</name>` is the token's name, in bold. */
      scope:
        'Filters only what <name>{{name}}</name> reads in this formula; the rest of the formula is not filtered.',
      waitingForRanking: 'Apply waits for what to rank {{name}} by.',
      appliesToTokenOnly: 'Applies to this token only',
      rankedBy: {
        editFormula: 'Edit ranking formula',
        /** `More…` and `fx` name the data browser's buttons. */
        byFormula: 'Ranks {{name}} by the formula above — a field you pick replaces it',
        byField:
          'Ranks {{name}} by the field you pick — More… for another aggregation, fx for a formula',
      },
    },
    validation: {
      unclosedBracket: 'Unclosed bracket',
      unmatchedBracket: 'Unmatched "]"',
      unmatchedParenthesis: 'Unmatched ")"',
      unclosedParenthesis: 'Unclosed parenthesis',
      unknownFunction: 'Unknown function "{{name}}"',
      notInMeasure: '{{name}} is not available in a measure',
      notInCalculatedDimension: '{{name}} is not available in a calculated dimension',
      /** `[…]` is formula syntax: a column reference. */
      unknownColumn: 'Unknown column [{{name}}]',
      bareColumn: '{{name}} is a column. Write it as [{{name}}].',
    },
    sharedFormulas: {
      /** The shared formula's fields, as the save step labels them and Manage heads them. */
      fields: {
        name: 'Name',
        formula: 'Formula',
        description: 'Description',
        aiContext: 'AI context',
        /** After the label of a field that may be left empty. */
        optional: '(optional)',
      },
      /** Save as shared and Edit details: the form. */
      save: {
        namePlaceholder: 'e.g. Revenue Growth YoY',
        descriptionPlaceholder: 'Describe what this formula calculates and when to use it…',
        aiContextPlaceholder:
          'Tell AI features what this formula means, its caveats, and when to prefer it…',
        nameRequired: 'Name is required.',
        nameTooShort_one: 'Use at least {{count}} character.',
        nameTooShort_few: 'Use at least {{count}} characters.',
        nameTooShort_many: 'Use at least {{count}} characters.',
        nameTooShort_other: 'Use at least {{count}} characters.',
        nameTooLong_one: 'Use at most {{count}} character.',
        nameTooLong_few: 'Use at most {{count}} characters.',
        nameTooLong_many: 'Use at most {{count}} characters.',
        nameTooLong_other: 'Use at most {{count}} characters.',
        /** Under Name, when another formula of the data source has it. */
        nameTaken: 'A formula named “{{name}}” already exists in {{dataSource}}.',
        /** A long-text field's counter. */
        charactersLeft_one: '{{count}} character left',
        charactersLeft_few: '{{count}} characters left',
        charactersLeft_many: '{{count}} characters left',
        charactersLeft_other: '{{count}} characters left',
        charactersOver_one: '{{count}} character over the limit',
        charactersOver_few: '{{count}} characters over the limit',
        charactersOver_many: '{{count}} characters over the limit',
        charactersOver_other: '{{count}} characters over the limit',
      },
      /** Create formula's first level: the type and the data source. */
      setup: {
        type: 'Type',
        measure: 'Measure',
        measureLine: 'Calculated across many rows — a total, an average, a count.',
        calculatedDimension: 'Calculated dimension',
        calculatedDimensionLine: 'Calculated for each row — a value to group or filter by.',
        /** Above each type's example formula. */
        example: 'Example',
        dataSource: 'Data source',
        searchPlaceholder: 'Search data sources',
        /** Accessible name of the data source list. */
        dataSources: 'Data sources',
        /** Accessible name of the list while it loads. */
        loading: 'Loading the data sources',
        loadFailed: 'Could not load the data sources.',
        noDataSources:
          'There is no data source you can build a formula on. Ask an admin to share one with you.',
        noMatch: 'No data sources match “{{query}}”.',
        /** Beside a Live model's name. */
        live: 'Live',
      },
      /** Manage: one shared formula's overview. */
      manage: {
        /** Accessible name of the overview. */
        label: 'Manage {{name}}',
        editFormula: 'Edit shared formula',
        details: 'Details',
        editDetails: 'Edit details',
        deleteFormula: 'Delete formula',
        duplicating: 'Duplicating…',
      },
      /** When the formula was last changed, in Manage and on the formula's card. */
      modified: {
        on: 'Modified {{date}}',
      },
      /** Where a shared formula is used: Manage, the card and the Delete dialog. */
      usedIn: {
        title: 'Used in',
        titleWithTotal: 'Used in ({{total}})',
        /** A row's kind, told by its icon. */
        dashboard: 'Dashboard',
        widget: 'Widget',
        sharedFormula: 'Shared formula',
        alert: 'Alert',
        /** A row's link to the dashboard it is on. */
        open: 'Open {{name}} in a new tab',
        loading: 'Loading references',
        loadFailed: 'Could not load what references this formula.',
        notUsed: 'Not used yet.',
        /** A group of rows as a screen reader names it; the formulas take the tab's name. */
        alerts: 'Alerts',
        /** Shared formulas the viewer may not open, counted on a row at the end of the formulas. */
        hiddenFormulas_one: "{{count}} more you can't open",
        hiddenFormulas_few: "{{count}} more you can't open",
        hiddenFormulas_many: "{{count}} more you can't open",
        hiddenFormulas_other: "{{count}} more you can't open",
        /** Dashboards the viewer may not open (with their widgets), counted on a row of their own. */
        hiddenDashboards_one: "{{count}} more dashboard you can't open",
        hiddenDashboards_few: "{{count}} more dashboards you can't open",
        hiddenDashboards_many: "{{count}} more dashboards you can't open",
        hiddenDashboards_other: "{{count}} more dashboards you can't open",
        /** Alerts of other owners, which only they can read, counted on a row at the end of the alerts. */
        hiddenAlerts_one: "{{count}} more alert you can't open",
        hiddenAlerts_few: "{{count}} more alerts you can't open",
        hiddenAlerts_many: "{{count}} more alerts you can't open",
        hiddenAlerts_other: "{{count}} more alerts you can't open",
      },
      /** Delete, asked in a dialog. */
      delete: {
        title: 'Delete shared formula',
        checking: 'Checking where it is used…',
        body: '<name></name> will be removed from the library. This cannot be undone.',
        notUsed: 'Not used by any dashboard, widget, alert or other shared formula.',
        /** Where it is used could not be read; the delete goes ahead all the same. */
        usageUnknown:
          'Where it is used could not be checked. Any place that uses it will keep a copy of its current definition.',
        deleting: 'Deleting…',
        /** A delete that failed with no reason of its own. */
        failed: 'The formula could not be deleted. Try again.',
      },
      /** Duplicate: the copy's name, saved as the new formula's name, as the Formulas page names a copy. */
      duplicate: {
        copyName: 'Copy of {{name}}',
        copyNameNumbered: 'Copy of {{name}} ({{number}})',
      },
      /** A shared formula dialog where the instance has shared formulas off. */
      off: {
        message: 'Shared formulas are turned off. Ask your Sisense administrator to turn them on.',
      },
      /** Why a save, an update or a delete was refused before it was sent. */
      errors: {
        noConnection: 'Shared formulas need a connection to a Sisense instance and a data source.',
        turnedOff: 'Shared formulas are turned off on this Sisense instance.',
      },
    },
    /**
     * What references a shared formula, in prose. The groups (`dashboards_*` to `alerts_*`) are read
     * only inside `usedInKeepsCopy`'s `groups`, after "in": a language with cases writes them in the
     * case that follows "in" there.
     */
    usage: {
      dashboards_one: '{{count}} dashboard',
      dashboards_few: '{{count}} dashboards',
      dashboards_many: '{{count}} dashboards',
      dashboards_other: '{{count}} dashboards',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widgets',
      widgets_many: '{{count}} widgets',
      widgets_other: '{{count}} widgets',
      formulas_one: '{{count}} other shared formula',
      formulas_few: '{{count}} other shared formulas',
      formulas_many: '{{count}} other shared formulas',
      formulas_other: '{{count}} other shared formulas',
      alerts_one: '{{count}} alert',
      alerts_few: '{{count}} alerts',
      alerts_many: '{{count}} alerts',
      alerts_other: '{{count}} alerts',
      /** Joins one more group to a list of groups: "6 widgets, 4 dashboards". */
      listNext: '{{list}}, {{item}}',
      /** Joins the last group: "6 widgets, 4 dashboards and 2 alerts". */
      listLast: '{{list}} and {{item}}',
      /** The Delete dialog's note on a formula in use; `groups` lists the places by kind. */
      usedInKeepsCopy:
        'It is used in {{groups}}. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
      /** How far an edit reaches, at the start of an edit flow's footer. */
      reach_one: 'Changes apply to the {{count}} place that uses it',
      reach_few: 'Changes apply to all {{count}} places that use it',
      reach_many: 'Changes apply to all {{count}} places that use it',
      reach_other: 'Changes apply to all {{count}} places that use it',
      reachUnknown: 'Changes apply everywhere it is used',
    },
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
