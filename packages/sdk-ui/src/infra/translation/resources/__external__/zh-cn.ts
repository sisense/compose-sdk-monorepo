/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Chinese language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisense上下文未初始化',
    restApiNotReady: 'REST API未初始化',
    componentRenderError: '无法渲染组件',
    sisenseContextNoAuthentication: '未指定身份验证方法',
    pivotQueryHttpNotSupported: '此版本的 Sisense 无法通过 HTTP 加载数据透视表数据',
    sisenseClient: {
      disposed: 'Sisense 客户端已释放',
      incompatible:
        'Sisense 客户端由 Compose SDK {{clientVersion}} 创建，但提供程序使用的是 {{version}}',
      urlMismatch: 'url 属性 ({{- url}}) 与 Sisense 客户端的 URL ({{- clientUrl}}) 不匹配',
    },
    chartNoSisenseContext:
      '未找到图表的Sisense上下文。要修复，请使用Sisense上下文提供程序包装组件，或通过props提供现有数据集。',
    widgetByIdNoSisenseContext:
      '未找到仪表板小部件的Sisense上下文。要修复，请使用Sisense上下文提供程序包装组件。',
    widgetByIdInvalidIdentifier:
      '无法从仪表板{{dashboardOid}}检索小部件{{widgetOid}}。 ' + '请确保仪表板小部件存在且可访问。',
    dashboardWidgetsInvalidIdentifiers:
      '无法从仪表板{{dashboardOid}}检索仪表板小部件。 ' + '请确保仪表板存在且可访问。',
    dashboardWidgetQuery: {
      widgetNotFound: '仪表板上没有小部件{{widgetId}}',
      unsupportedWidgetType:
        '类型为{{widgetType}}的小部件{{widgetId}}没有查询：只有图表和数据透视表才有查询',
    },
    executeQueryNoSisenseContext:
      '未找到查询执行的Sisense上下文。要修复，请使用Sisense上下文提供程序包装组件。',
    executeQueryNoDataSource: '未提供dataSource来执行查询',
    dataOptions: {
      noDimensionsAndMeasures: '未找到维度或度量。数据选项应至少包含一个维度或度量。',
      attributeNotFound: '数据中未找到属性"{{attributeName}}"',
      measureNotFound: '数据中未找到度量"{{measureName}}"',
      filterAttributeNotFound: '数据中未找到筛选器属性"{{attributeName}}"',
      highlightAttributeNotFound: '数据中未找到突出显示属性"{{attributeName}}"',
    },
    optionsTranslation: {
      invalidStyleOptions: "'{{chartType}}'图表的样式选项无效",
      invalidInternalDataOptions: "'{{chartType}}'图表的数据选项未正确转换",
    },
    themeNotFound: '在连接的Sisense环境中未找到oid为{{themeOid}}的主题',
    paletteNotFound: "在连接的Sisense环境中未找到调色板'{{paletteName}}'",
    chartTypeNotSupported: '图表类型{{chartType}}不受支持',
    tableNoColumns: "表格数据选项必须包含 'columns' 数组",
    unsupportedWidgetType: '无法提取不受支持的小部件类型的props - {{widgetType}}',
    dashboardInvalidIdentifier:
      '无法检索仪表板{{dashboardOid}}。请确保仪表板存在且当前用户可以访问。',
    sharedFormula: {
      identifierExpected:
        '无法检索共享公式。请提供oid或同时提供name和datasource。 ' +
        '提供的值: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: '无法通过oid {{oid}}获取共享公式',
      failedToFetchByName: '无法通过name {{name}}和dataSource {{dataSource}}获取共享公式',
    },
    widgetModel: {
      incompleteWidget: 'WidgetModelTranslator: 由于属性不完整({{prop}})，无法将小部件转换为DTO',
      unsupportedWidgetTypeDto: 'WidgetModelTranslator: 不支持保存类型为{{chartType}}的小部件',
      pivotWidgetNotSupported: 'WidgetModelTranslator: 数据透视表小部件不支持方法{{methodName}}',
      textWidgetNotSupported: 'WidgetModelTranslator: 文本小部件不支持方法{{methodName}}',
      onlyTableWidgetSupported: 'WidgetModelTranslator: 仅表小部件支持方法{{methodName}}',
      onlyPivotWidgetSupported: 'WidgetModelTranslator: 仅数据透视表小部件支持方法{{methodName}}',
      onlyTextWidgetSupported: 'WidgetModelTranslator: 仅文本小部件支持方法{{methodName}}',
      onlyCustomWidgetSupported: 'WidgetModelTranslator: 仅自定义小部件支持方法{{methodName}}',
      unsupportedWidgetType: '不支持的小部件类型: {{widgetType}}',
      unsupportedFusionWidgetType: '不支持的Fusion小部件类型: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      '筛选器关系包含一个筛选器{{filterGuid}}，在提供的筛选器中找不到',
    invalidFilterType: '无效的筛选器类型。预期: {{filterType}}',
    secondsDateTimeLevelIsNotSupported: "此数据源不支持日期/时间级别'seconds'",
    missingMenuRoot: '缺少初始化的菜单根',
    missingModalRoot: '缺少初始化的模态根',
    missingDataSource:
      "缺少'dataSource'值。必须显式提供，或在Sisense上下文提供程序中指定'defaultDataSource'。",
    incorrectOnDataReadyHandler: "'onDataReady'处理程序必须返回有效的数据对象",
    emptyModel: '空模型',
    missingMetadata: '缺少元数据',
    missingModelTitle: '缺少模型标题',
    httpClientNotFound: '未找到HttpClient。',
    serverSettingsNotLoaded: '无法加载服务器设置',
    requiredColumnMissing: '缺少必需的列。{{hint}}',
    unexpectedChartType: '意外的图表类型: {{chartType}}',
    noRowNumColumn: '数据没有row num列: {{columnName}}',
    tickIntervalCalculationFailed: '无法计算刻度间隔。请尝试指定日期/时间粒度。',
    polarChartDesignOptionsExpected: '极坐标图需要极坐标图的设计选项',
    polarChartDesignOptionsNotExpected: '非极坐标图不需要极坐标图的设计选项',
    indicatorInvalidRelativeSize: '指示器图表的相对大小选项无效',
    unsupportedMapType: '不支持的地图类型: {{mapType}}',
    mapLoadingFailed: '加载地图失败',
    cascadingFilterOriginalNotFound: '重新组装级联筛选器时出错。未找到原始级联筛选器',
    dashboardLoadFailed: '加载仪表板失败。{{error}}',
    widgetLoadFailed: '加载小部件失败。{{error}}',
    failedToAddWidget: '无法将小部件添加到仪表板',
    widgetEmptyResponse: 'oid为{{widgetOid}}的小部件的空响应',
    dateFilterIncorrectOperator: '不正确的运算符: {{operator}}',
    synchronizedFilterInvalidProps:
      '`useSynchronizedFilter`钩子必须使用[non-null `filterFromProps`]或[`createEmptyFilter`函数]中的至少一个',
    unexpectedCacheValue: '意外的缓存值',
    notAMembersFilter: '筛选器不是MembersFilter',
    drilldownNoInitialDimension: '必须指定初始维度才能与自定义组件一起使用下钻',
    otherWidgetTypesNotSupported: '其他小部件类型尚不支持',
    dataBrowser: {
      dimensionNotFound: '未找到id为{{dimensionId}}的维度',
      attributeNotFound: '未找到id为{{attributeId}}的属性',
    },
    addFilterPopover: {
      noDataSources:
        '没有可用的数据源。请尝试在小部件中定义`dataSource`或在仪表板级别定义`defaultDataSource`。',
    },
    tabberInvalidConfiguration: 'Tabber小部件配置无效',
  },
  notifications: {
    dismiss: '关闭通知',
    auth: {
      sessionExpiredTitle: '会话已过期',
      sessionExpiredMessage: '您的会话已过期。请重新登录以继续。',
      authenticationFailedTitle: '身份验证失败',
      authenticationFailedMessage: '提供的凭据被 Sisense 实例拒绝。',
    },
    permission: {
      forbiddenTitle: '访问被拒绝',
      forbiddenMessage: '您没有权限访问这些数据。',
    },
    network: {
      unreachableTitle: '连接问题',
      unreachableMessage: '无法连接到 Sisense 实例。',
    },
    server: {
      errorTitle: '服务器错误',
      errorMessage: 'Sisense 实例返回了错误。请稍后重试。',
    },
    general: {
      requestFailedTitle: '请求失败',
      requestFailedMessage: '对 Sisense 实例的请求失败。',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: '无结果',
  filters: '筛选器',
  cancel: '取消',
  includeAll: '全部包括',
  formatting: {
    number: {
      abbreviations: {
        thousand: '千',
        million: '百万',
        billion: '十亿',
        trillion: '万亿',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: '全部项目',
    equals: '等于{{val}}',
    notEquals: '不等于{{val}}',
    lessThan: '小于{{val}}',
    lessThanOrEqual: '小于或等于{{val}}',
    greaterThan: '大于{{val}}',
    greaterThanOrEqual: '大于或等于{{val}}',
    between: '在{{valA}}和{{valB}}之间',
    notBetween: '不在{{valA}}和{{valB}}之间',
    top: '按{{valB}}排序的前{{valA}}',
    bottom: '按{{valB}}排序的后{{valA}}',
    is: '是{{val}}',
    isNot: '不是{{val}}',
    contains: '包含{{val}}',
    notContains: `不包含{{val}}`,
    startsWith: '以{{val}}开头',
    notStartsWith: `不以{{val}}开头`,
    endsWith: '以{{val}}结尾',
    notEndsWith: `不以{{val}}结尾`,
    like: '类似于{{val}}',
    byMeasure: '按度量',
    by: '按',
  },
  dateFilter: {
    last: '过去',
    next: '下一个',
    from: '从',
    to: '到',
    count: '计数',
    select: '选择',
    today: '今天',
    days: '天',
    weeks: '周',
    months: '月',
    quarters: '季度',
    years: '年',
    earliestDate: '最早日期',
    latestDate: '最近的日期',
    todayOutOfRange: '今天超出可用日期范围',
    dateRange: {
      fromTo: '{{from}}到{{to}}',
      from: '从{{val}}',
      to: '到{{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: '须线',
      box: '箱',
      min: '最小值',
      median: '中值',
      max: '最大值',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: '占总数的',
      of: '的',
    },
  },
  advanced: {
    tooltip: {
      min: '下界',
      max: '上界',
      forecastValue: '预测值',
      forecast: '预测',
      trend: '趋势',
      trendLocalValue: '局部值',
      confidenceInterval: '置信区间',
      trendType: '类型',
      trendDataKey: '趋势数据',
      trendData: {
        min: '最小值',
        max: '最大值',
        median: '中值',
        average: '平均值',
      },
    },
  },
  arearange: {
    tooltip: {
      min: '最小值',
      max: '最大值',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: '设置筛选器',
    },
    switch: {
      disable: '单击禁用',
      enable: '单击启用',
    },
    lock: {
      locked: '已锁定',
      lock: '锁定筛选器',
      unlock: '解锁筛选器',
    },
    dateRange: {
      from: '从',
      to: '到',
      invertedFrom: '必须早于结束日期',
      invertedTo: '必须晚于开始日期',
    },
    numberRange: {
      minimum: '最小值',
      maximum: '最大值',
      notSet: '未设置',
      clear: '清除{{field}}',
    },
    rank: {
      rankedBy: '排名依据：{{- field}}',
      rankedByLabel: '排名依据：',
      topBy: '前{{valA}}，排名依据：',
      bottomBy: '后{{valA}}，排名依据：',
      chooseRankedBy: '请在以下位置选择排名所依据的字段：筛选器设置 › 排名依据',
      direction: '排名方向',
      count: '成员数量',
    },
    selectedCount: '已选择 {{count}} 项',
    allExceptCount: '除 {{count}} 项以外的全部',
    setupTitle: '设置筛选器小部件',
    setupSubtitle: '设置维度并配置筛选器的工作方式',
    emptySetup: '设置筛选器',
    conditionUnsupported: '条件适用于文本、数值和日期字段',
    dateCondition: {
      onOrBefore: '当天或之前',
      onOrAfter: '当天或之后',
      includingCurrent: '包括当前',
      includingCurrentLabel: '包括当前',
      countMin: '请输入大于或等于 1 的整数',
      /**
       * Chinese is postpositional — the date comes before the operator (之前/之后 etc.),
       *  the opposite of English word order.
       */
      summary: {
        current: '{{- operator}}{{- grain}}',
        relative: '{{- operator}}{{- count}}{{- grain}}',
        // Front-loaded, like the date shape: 包括当前过去3天, not 过去3天 包括当前.
        relativeIncludingCurrent: '{{- includingCurrent}}{{- operator}}{{- count}}{{- grain}}',
        date: '{{- date}}{{- operator}}',
      },
    },
    conditionNotRepresentable: '此条件无法在此处编辑',
    controls: {
      findInList: '在列表中查找',
      enterValue: '输入值...',
      noMatches: '无匹配项',
      clearSelection: '清除选择',
      overflowCount: '+{{count}}',
      select: '选择',
      selectDateLevel: '选择日期级别',
      selectCondition: '选择条件',
      selectConnector: '选择 AND/OR',
      addCondition: '+ 添加条件',
      fillOrRemoveCondition: '填写或移除此条件',
      rangeOrderError: '第二个值必须大于第一个值',
      betweenMin: '最小值',
      betweenMax: '最大值',
      increaseCount: '增加',
      decreaseCount: '减少',
      selectValues: '选择{{level}}',
      clear: '清除',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: '值选项',
      moreValues_one: '另外 {{count}} 个值',
      moreValues_few: '另外 {{count}} 个值',
      moreValues_many: '另外 {{count}} 个值',
      moreValues_other: '另外 {{count}} 个值',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: '时间范围选项',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '另外 {{count}} 个时间范围',
      moreFrames_few: '另外 {{count}} 个时间范围',
      moreFrames_many: '另外 {{count}} 个时间范围',
      moreFrames_other: '另外 {{count}} 个时间范围',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable: '没有可用的时间范围。其他筛选器已在使用这些日期级别。',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: '今天',
        yesterday: '昨天',
        tomorrow: '明天',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: '本周',
          month: '本月',
          quarter: '本季度',
          year: '今年',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: '上周',
          week_few: '过去 {{count}} 周',
          week_many: '过去 {{count}} 周',
          week_other: '过去 {{count}} 周',
          month_one: '上个月',
          month_few: '过去 {{count}} 个月',
          month_many: '过去 {{count}} 个月',
          month_other: '过去 {{count}} 个月',
          quarter_one: '上季度',
          quarter_few: '过去 {{count}} 个季度',
          quarter_many: '过去 {{count}} 个季度',
          quarter_other: '过去 {{count}} 个季度',
          year_one: '去年',
          year_few: '过去 {{count}} 年',
          year_many: '过去 {{count}} 年',
          year_other: '过去 {{count}} 年',
          day_few: '过去 {{count}} 天',
          day_many: '过去 {{count}} 天',
          day_other: '过去 {{count}} 天',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: '下周',
          week_few: '未来 {{count}} 周',
          week_many: '未来 {{count}} 周',
          week_other: '未来 {{count}} 周',
          month_one: '下个月',
          month_few: '未来 {{count}} 个月',
          month_many: '未来 {{count}} 个月',
          month_other: '未来 {{count}} 个月',
          quarter_one: '下季度',
          quarter_few: '未来 {{count}} 个季度',
          quarter_many: '未来 {{count}} 个季度',
          quarter_other: '未来 {{count}} 个季度',
          year_one: '明年',
          year_few: '未来 {{count}} 年',
          year_many: '未来 {{count}} 年',
          year_other: '未来 {{count}} 年',
          day_few: '未来 {{count}} 天',
          day_many: '未来 {{count}} 天',
          day_other: '未来 {{count}} 天',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: '本周和上周',
          month: '本月和上个月',
          quarter: '本季度和上季度',
          year: '今年和去年',
        },
        thisAndNext: {
          week: '本周和下周',
          month: '本月和下个月',
          quarter: '本季度和下季度',
          year: '今年和明年',
        },
      },
    },
    calendar: {
      selectDates: '选择日期',
      multipleDaysHint: '您可以选择多个日期',
      formatError: '请使用 {{- format}} 格式',
      nonexistent: '此日期不存在',
      chooseDate: '选择日期',
      chooseDates: '选择日期',
      previousMonth: '上个月',
      nextMonth: '下个月',
      previousYear: '上一年',
      nextYear: '下一年',
      openCalendar: '打开日历',
      clearDate: '清除日期',
    },
  },
  unsupportedFilterMessage: '不支持的筛选器（已应用于数据查询）',
  unsupportedFilter: '不支持的筛选器{{filter}}',
  commonFilter: {
    clearSelectionButton: '清除所选项',
    selectMenuItem: '选择',
    unselectMenuItem: '取消选择',
  },
  customFilterTileMessage: '已使用自定义筛选器筛选',
  filterRelations: {
    and: '和',
    or: '或',
    andOrFormulaApplied: '已应用AND/OR公式',
  },
  drilldown: {
    drillMenuItem: '钻取',
    breadcrumbsAllSuffix: '全部',
    breadcrumbsPrev: '前一个',
    breadcrumbsNext: '下一个',
    popover: {
      members: '成员',
      table: '表',
      column: '列',
    },
  },
  widgetHeader: {
    addTitle: '添加标题',
    info: {
      details: '小部件详情',
      tooltip: '单击以查看完整详细信息',
    },
    chartTableToggle: {
      switchToTable: '切换到表格',
      switchToChart: '切换到图表',
    },
    menu: {
      deleteWidget: '删除小部件',
      duplicateWidget: '复制小部件',
      renameWidget: '重命名小部件',
      distributeEqualWidth: '在此行中平均分配',
      download: '下载',
      csvFile: 'CSV 文件',
      excelFile: 'Excel 文件',
      repeatRowsRecommended: '重复行（建议）',
      mergeRows: '合并行',
    },
  },
  customWidgets: {
    registerPrompt: '未知的自定义小部件类型: {{customWidgetType}}。请注册此自定义小部件。',
  },
  narrativeWidget: {
    generate: '生成叙述',
    regenerate: '重新生成',
    retry: '重试生成',
    disclaimer: '内容由AI提供支持，因此可能会出现错误。',
    updatedAt: '更新时间：{{timestamp}}',
    copy: '复制到剪贴板',
    copied: '已复制',
    creditsUsed: '已使用 {{usagePercentage}}% 的 AI 积分。',
    aiContextHint: '为获得更佳效果，<br/>请添加<strong>AI 上下文</strong>',
    noDataTitle: '没有可用的仪表板数据',
    noDataDescription: '仪表板数据可用后，您可以生成叙述。',
    failedTitle: '无法生成叙述',
    failedDescription: '请稍后重试。如果问题仍然存在，请联系您的管理员。',
    widgetUnavailable: '该小部件已不可用。',
  },
  ai: {
    analyticsChatbot: '分析聊天机器人',
    dataTopics: '数据主题',
    chatbotDescription: '分析聊天机器人旨在帮助您使用自然语言与数据进行交互。',
    topicSelectPrompt: '选择您想要探索的主题:',
    preview: '预览',
    clearHistoryPrompt: '您要清除此聊天吗？',
    config: {
      inputPromptText: '提出问题或输入"/"获取建议',
      welcomeText: '欢迎使用分析助手！我可以帮助您探索数据并获得洞察。',
      suggestionsWelcomeText: '您可能遇到的一些问题:',
    },
    buttons: {
      insights: '洞察',
      correctResponse: '正确响应',
      incorrectResponse: '错误响应',
      clearChat: '清除聊天',
      refresh: '刷新',
      readMore: '显示更多',
      collapse: '折叠',
      yes: '是',
      no: '否',
      seeMore: '查看更多',
      generateNarrative: '生成 AI 叙述',
      hideNarrative: '隐藏 AI 叙述',
    },
    disclaimer: {
      poweredByAi: '内容由AI提供支持，因此可能会出现意外和错误。',
      rateRequest: '请评价响应，以便我们改进！',
    },
    errors: {
      chatUnavailable: '聊天不可用。请稍后再试。',
      fetchHistory: '出现问题，我们无法检索聊天线程。让我们重新开始！',
      recommendationsNotAvailable: '推荐目前不可用。请几分钟后再试。',
      insightsNotAvailable: '没有可用的洞察。',
      VectorDBEmptyResponseError: 'AI配置尚未准备好，请等待几分钟后重试。',
      LlmBadConfigurationError: 'LLM配置错误。请联系管理员更新LLM提供程序配置。',
      ChartTypeUnsupportedError: '请求的图表类型不受支持。',
      BlockedByLlmContentFiltering: '此问题被我们的内容管理策略阻止。请尝试提出不同的问题。',
      LlmContextLengthExceedsLimitError: '看起来您已达到消息长度限制，请清除此对话。',
      UserPromptExeedsLimitError: '提示超过限制。请重新表述您的问题并使用更短的提示。',
      unexpectedChatResponse: '糟糕，出现了问题。请稍后再试或尝试提出不同的问题。',
      unexpected: '糟糕，出现了问题。请稍后再试。',
      unknownResponse: '收到未知的responseType，原始响应=',
      invalidInput: '无效输入',
      noAvailableDataTopics: '提供的任何数据模型或透视都不可用',
      failedToFetchCreditBalance: '无法获取信用余额',
    },
    quota: {
      exceededErrorTitle: 'AI 响应当前不可用。',
      exceededErrorDescription: '您已达到公司的月度 AI 配额。配额将在下一个月度使用周期自动续期。',
      warningDescription: '您已使用公司月度 AI 配额的 {{usagePercentage}}%。',
    },
  },
  attribute: {
    datetimeName: {
      years: '{{columnName}}中的年份',
      quarters: '{{columnName}}中的季度',
      months: '{{columnName}}中的月份',
      weeks: '{{columnName}}中的周',
      days: '{{columnName}}中的天数',
      hours: '{{columnName}}中的小时',
      minutes: '{{columnName}}中的分钟',
    },
  },
  filterEditor: {
    buttons: {
      apply: '应用',
      cancel: '取消',
      selectAll: '全选',
      clearAll: '全部清除',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        '未显示所有值。向下滚动列表以加载其余值。您也可以使用下方的"不是"条件来排除特定值。',
    },
    labels: {
      includeAll: '包含全部（未应用筛选器）',
      allowMultiSelection: '允许列表的多选',
      from: '从',
      to: '到',
      includeCurrent: '包括当前',
      rankedBy: '排名依据',
      selectField: '选择字段',
    },
    placeholders: {
      selectFromList: '从列表中选择',
      enterEntry: '输入您的条目...',
      enterValue: '输入值...',
      select: '选择',
    },
    conditions: {
      exclude: '不是',
      contains: '包含',
      notContain: '不包含',
      startsWith: '以...开头',
      notStartsWith: '不以...开头',
      endsWith: '以...结尾',
      notEndsWith: '不以...结尾',
      equals: '等于',
      notEquals: '不等于',
      isEmpty: '为空',
      isNotEmpty: '不为空',
      lessThan: '小于',
      lessThanOrEqual: '小于或等于',
      greaterThan: '大于',
      greaterThanOrEqual: '大于或等于',
      isWithin: '在...范围内',
      between: '介于',
      top: '前',
      bottom: '后',
    },
    validationErrors: {
      invalidNumber: '仅数字',
      invalidNumericRange: '"到"必须大于"从"',
    },
    datetimeLevels: {
      /* Chinese has no grammatical number — CLDR only defines "other", but every locale's
       * dictionary must share the same key shape, so the other suffixes mirror it too. */
      year: '年',
      year_one: '年',
      year_few: '年',
      year_many: '年',
      year_other: '年',
      quarter: '季度',
      quarter_one: '季度',
      quarter_few: '季度',
      quarter_many: '季度',
      quarter_other: '季度',
      month: '月',
      month_one: '月',
      month_few: '月',
      month_many: '月',
      month_other: '月',
      week: '周',
      week_one: '周',
      week_few: '周',
      week_many: '周',
      week_other: '周',
      day: '日',
      day_one: '日',
      day_few: '日',
      day_many: '日',
      day_other: '日',
      aggrigatedHour: '小时（聚合）',
      aggrigatedMinutesRoundTo15: '15分钟（聚合）',
    },
    relativeTypes: {
      last: '最后',
      this: '这个',
      next: '下一个',
    },
    datetimePositions: {
      before: '之前',
      after: '之后',
    },
    description: {
      selectedCount_one: '已选择 {{count}} 项',
      selectedCount_few: '已选择 {{count}} 项',
      selectedCount_many: '已选择 {{count}} 项',
      selectedCount_other: '已选择 {{count}} 项',
      accordingToCondition: '根据条件',
      range: '从 {{from}} 到 {{to}}',
      showing: '显示:',
    },
  },
  dataBrowser: {
    addFilter: '添加筛选器',
    selectField: '选择字段',
    configureFilter: '配置筛选器',
    noResults: '无结果',
    searchPlaceholder: '搜索',
    more: '更多...',
    filter: '筛选',
    addMeasure: '添加度量',
    formula: '公式',
  },
  pivotTable: {
    grandTotal: '总计',
    subTotal: '{{value}}总计',
    limits: {
      baseNote:
        '如果由仪表板所有者设置，总计可能引用完整数据。如果可用，您可以使用筛选器显示更少的行和列。',
      rowsLimit: '数据透视表限制为{{recordsCount}}条记录',
      columnsLimit: '数据透视表限制为{{columnsCount}}列',
      columnsAndRowsLimit: '数据透视表限制为{{recordsCount}}条记录和{{columnsCount}}列',
    },
    headerFilter: {
      openFilter: '筛选 {{field}}',
      openFilteredFilter: '筛选 {{field}}，已筛选',
      lockedNote: '已被仪表板所有者锁定',
    },
  },
  dashboard: {
    toolbar: {
      undo: '撤销',
      redo: '重做',
      cancel: '取消',
      apply: '应用',
      editLayout: '编辑布局',
      viewMode: '切换到查看模式',
      showFilters: '显示筛选器',
      hideFilters: '隐藏筛选器',
      columns: '列',
      column: '列',
    },
    filtersPanel: {
      updateOnEveryChange: '在每次更改时更新',
    },
    updateBall: {
      caption: '更新',
    },
  },
  jumpToDashboard: {
    defaultCaption: '跳转到',
    jumpableTooltip: '此小部件可跳转',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: '第一个月',
      lastMonth: '最后一个月',
      previousMonth: '上一个月',
      nextMonth: '下一个月',
      previousGroup: '上一组',
      nextGroup: '下一组',
    },
  },
  filterTile: {
    menu: {
      lock: '锁定',
      unlock: '解锁',
      lockGroup: '锁定分组',
      unlockGroup: '解锁分组',
    },
    toggleSwitch: '启用/禁用筛选器',
    linkedToWidget: {
      label: '已关联到筛选器小部件',
      tooltip: '此筛选器无法从筛选器面板进行编辑。请直接在仪表板中更改其值。',
      infoAriaLabel: '关联筛选器小部件的信息',
    },
    convertToWidget: {
      menuItem: '添加到仪表板',
      dialog: {
        title: '添加到仪表板',
        confirm: '添加',
        question: '是否仍要添加？',
        stem: '无法配置具有相同设置的筛选器小部件。将此筛选器添加到仪表板会：',
        single: {
          makeRegular:
            '无法配置具有相同设置的筛选器小部件。将此筛选器添加到仪表板会将其转换为常规筛选器。',
          includeAll:
            '无法配置具有相同设置的筛选器小部件。将此筛选器添加到仪表板会将其转换为“全部包括”筛选器。',
        },
        changes: {
          makeRegular: '将其转换为常规筛选器',
          includeAll: '将其转换为“全部包括”筛选器',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: '指标图',
    },
    visualization: {
      label: '数据可视化',
    },
    pivotTable: {
      label: '数据透视表',
    },
    table: {
      label: '数据表',
      totalRows: '共 {{formattedCount}} 行',
      rowsRange: '第 {{start}}-{{end}} 行',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Sankey 图表有 {{stageCount}} 个阶段；超过 {{softLimit}} 个阶段往往会导致图表难以阅读。请减少类别列或加强筛选条件。',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: '较上年',
      vsPriorQuarter: '较上季度',
      vsPriorMonth: '较上月',
      vsPriorWeek: '较上周',
      vsPriorDay: '较前一日',
      vsPriorPeriod: '较上一周期',
      vsBaseline: '较{{label}}',
      withBaseline: '{{label}}（{{baseline}}）',
    },
    target: {
      ofGoal: '目标的{{percent}}（{{goalValue}}）',
      toGo: '还差{{value}}',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '已选择 {{count}} 个',
      latestOfSelected: '{{period}} · {{count}} 个中的最新',
    },
  },
  loadingOverlay: {
    label: '正在加载内容',
  },
  queryDefinition: {
    showMorePills: '再显示 {{count}} 项',
    showLess: '收起',
    connectorBy: '按',
    connectorWhere: '筛选',
    tooltipType: '类型',
    tooltipColumn: '列',
    tooltipFormula: '公式',
    filterPill: {
      customFilter: '自定义筛选器',
      empty: '为空',
      notEmpty: '不为空',
      not: '非 {{value}}',
      and: '且',
      or: '或',
      moreValues: '{{values}} +{{count}} 项',
      range: '{{from}} 至 {{to}}',
      fromToLatest: '{{from}} 至最晚日期',
      earliestTo: '最早日期至 {{to}}',
      dependentOn: '依赖于 {{parents}}',
      dependentFilter: '依赖筛选器',
      text: {
        contains: '包含 {{value}}',
        startsWith: '以 {{value}} 开头',
        endsWith: '以 {{value}} 结尾',
        doesntEqual: '不等于 {{value}}',
        doesntStartWith: '不以 {{value}} 开头',
        doesntContain: '不包含 {{value}}',
        doesntEndWith: '不以 {{value}} 结尾',
        like: '类似 {{value}}',
      },
      ranking: {
        top: '前 {{count}}',
        bottom: '后 {{count}}',
        by: '按{{measure}}排序的{{rank}}',
      },
      relative: {
        last: '过去 {{count}} {{unit}}',
        next: '未来 {{count}} {{unit}}',
        lastTo: '截至 {{date}} 的过去 {{count}} {{unit}}',
        nextFrom: '自 {{date}} 起的未来 {{count}} {{unit}}',
        includingCurrent: '{{period}}（含当前）',
        withOffset: '{{period}}，偏移 {{offset}}',
        today: '今天',
        thisWeek: '本周',
        thisMonth: '本月',
        thisQuarter: '本季度',
        thisYear: '今年',
      },
      units: {
        year_one: '年',
        year_few: '年',
        year_many: '年',
        year_other: '年',
        quarter_one: '季度',
        quarter_few: '季度',
        quarter_many: '季度',
        quarter_other: '季度',
        month_one: '个月',
        month_few: '个月',
        month_many: '个月',
        month_other: '个月',
        week_one: '周',
        week_few: '周',
        week_many: '周',
        week_other: '周',
        day_one: '天',
        day_few: '天',
        day_many: '天',
        day_other: '天',
        hour_one: '小时',
        hour_few: '小时',
        hour_many: '小时',
        hour_other: '小时',
        minute_one: '分钟',
        minute_few: '分钟',
        minute_many: '分钟',
        minute_other: '分钟',
      },
    },
  },
  measures: {
    countShort: '{{level}}数量',
    countDistinct: '唯一计数',
    count: '全部计数',
    average: '平均值',
    sum: '和值',
    min: '最小值',
    max: '最大值',
    stdev: '标准偏差',
    median: '中值',
    variance: '方差',
  },
  browser: {
    searchPlaceholder: '搜索',
    searchAriaLabel: '搜索',
    clearSearch: '清除搜索',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: '没有与“{{query}}”匹配的结果',
    noItems: '没有可显示的项目',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: '没有符合这些筛选条件的项目',
    clearFilters: '清除筛选条件',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: '搜索{{filter}}',
      searchPlaceholder: '搜索',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: '无匹配结果',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: '清除{{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: '排序方式',
    },
    nothingSelected: '未选择任何内容',
    selectedCount_one: '已选择 {{count}} 项',
    selectedCount_few: '已选择 {{count}} 项',
    selectedCount_many: '已选择 {{count}} 项',
    selectedCount_other: '已选择 {{count}} 项',
    /** Name of the checkbox of an item that has no title. */
    selectItem: '选择项目',
    clearSelection: '清除选择',
    confirmButton: '选择',
    cancelButton: '取消',
    list: {
      nameColumn: '名称',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: '选择本页全部',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: '已升序排列',
      sortedDescending: '已降序排列',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: '调整 {{column}} 列的宽度',
    },
    view: {
      label: '视图',
      grid: '网格视图',
      list: '列表视图',
    },
    pager: {
      label: '页面',
      rowsPerPage: '每页行数：',
      previous: '上一页',
      next: '下一页',
      /** Name of a page number button. */
      goToPage: '第 {{page}} 页',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '第 {{from}}–{{to}} 项，共 {{count}} 项',
      range_few: '第 {{from}}–{{to}} 项，共 {{count}} 项',
      range_many: '第 {{from}}–{{to}} 项，共 {{count}} 项',
      range_other: '第 {{from}}–{{to}} 项，共 {{count}} 项',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: '没有可显示的小部件',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: '没有符合这些筛选条件的小部件',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: '数据源',
        dashboard: '仪表板',
        widgetType: '小部件类型',
        chartType: '图表类型',
        owner: '作者',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: '最近',
        lastModified: '上次修改时间',
        name: '名称',
        dashboard: '仪表板',
        author: '作者',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: '图表',
        pivot: '数据透视表',
        text: '文本',
        filter: '筛选器',
        narrative: '叙述',
        custom: '自定义',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: '面积图',
        areamap: '面积地图',
        arearange: '面积范围图',
        bar: '条形图',
        boxplot: '箱线图',
        calendarHeatmap: '日历热力图',
        column: '柱形图',
        funnel: '漏斗图',
        indicator: '指标',
        kpi: 'KPI',
        line: '折线图',
        pie: '饼图',
        polar: '极坐标图',
        sankey: '桑基图',
        scatter: '散点图',
        scattermap: '散点地图',
        streamgraph: '河流图',
        sunburst: '旭日图',
        table: '表格',
        treemap: '树状图',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '第 {{from}}–{{to}} 个，共 {{count}} 个小部件',
      pageRange_few: '第 {{from}}–{{to}} 个，共 {{count}} 个小部件',
      pageRange_many: '第 {{from}}–{{to}} 个，共 {{count}} 个小部件',
      pageRange_other: '第 {{from}}–{{to}} 个，共 {{count}} 个小部件',
      selectedCount_one: '已选择 {{count}} 个小部件',
      selectedCount_few: '已选择 {{count}} 个小部件',
      selectedCount_many: '已选择 {{count}} 个小部件',
      selectedCount_other: '已选择 {{count}} 个小部件',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: '维度',
        measures: '度量',
        dashboard: '仪表板',
        dataSource: '数据源',
        author: '作者',
        lastModified: '修改时间',
      },
    },
  },
  measuresAgg: {
    countDistinct: '唯一',
    count: '数目',
    sum: '总计',
    average: '平均值',
    min: '最小值',
    max: '最大值',
    median: '中位数',
    variance: '方差',
    stdev: '标准差',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: '统计',
        text: '文本',
        math: '数学',
        datetime: '日期与时间',
        other: '其他',
      },
      args: {
        rExpression: 'R 表达式',
        aggregation: '聚合',
        condition: '条件',
        continuous: '连续',
        cumulative: '累计',
        dateField: '日期字段',
        decimalPlaces: '小数位数',
        degreesOfFreedom: '自由度',
        divisor: '除数',
        endDate: '结束日期',
        expression: '表达式',
        field: '字段',
        groupByField: '按字段分组',
        high: '上限',
        lambda: 'λ',
        length: '长度',
        low: '下限',
        mean: '平均',
        newString: '新字符串',
        numberOfDays: '天数',
        numberOfHours: '小时数',
        numberOfMinutes: '分钟数',
        numberOfMonths: '月数',
        numberOfPeriods: '周期数',
        numberOfQuarters: '季度数',
        numberOfSeconds: '秒数',
        numberOfYears: '年数',
        numericField: '数字字段',
        oldString: '旧字符串',
        ordering: '排序',
        power: '幂',
        rankType: '排名类型',
        recycle: '重用',
        result: '结果',
        standardDeviation: '标准偏差',
        startDate: '开始日期',
        startPosition: '起始位置',
        text: '文本',
        valueIfFalse: '为假时的值',
        valueIfTrue: '为真时的值',
      },
      AVG: {
        name: '平均值',
        description: '计算给定值的算术平均值。',
        forms: {
          '1': '从所有聚合的按字段分组的成员中返回聚合值的平均值。',
        },
      },
      CONTRIBUTION: {
        name: '贡献',
        description: '计算总计的百分比。',
      },
      CORREL: {
        name: '相关性',
        description: '返回两个数字字段的相关系数。',
        forms: {
          '1': '返回按另一个字段分组的两个数字字段的相关系数。',
        },
      },
      COUNT: {
        name: '计数',
        description: '计算给定值中唯一值的数量。',
        forms: {
          '1': '从所有聚合的按字段分组的成员中返回唯一聚合值的数量。',
        },
      },
      DUPCOUNT: {
        name: '全部计数',
        description: '返回给定项目列表中的实际项目数，包括重复项。',
      },
      COVARP: {
        name: '协方差 (总体)',
        description: '返回数字字段 A 和数字字段 B 的总体协方差。',
        forms: {
          '1': '返回两个聚合的总体协方差，分组依据为“按字段分组”。',
        },
      },
      COVAR: {
        name: '协方差 (样本)',
        description: '返回数字字段 A 和数字字段 B 的样本协方差。',
        forms: {
          '1': '返回两个所提供聚合的样本协方差，分组依据为“按字段分组”。',
        },
      },
      EXPONDIST: {
        name: '指数分布',
        description:
          '根据给定值和提供的分布参数 λ 返回指数分布。累计：TRUE = 累积分布函数，FALSE = 概率密度函数。',
      },
      INTERCEPT: {
        name: '截距',
        description: '通过提供的一系列 x 和 y 值返回线性回归线的截距。',
      },
      LARGEST: {
        name: '第 k 个最大值',
        description: '返回字段中第 k 个最大的值。',
      },
      MAX: {
        name: '最大值',
        description: '返回给定值中的最大值。',
        forms: {
          '1': '返回给定日期中最晚的日期。',
          '2': '从所有聚合的按字段分组的成员中返回最大的聚合值。',
        },
      },
      MEDIAN: {
        name: '中值',
        description: '计算给定值的中值。',
      },
      MIN: {
        name: '最小值',
        description: '返回给定值中的最小值。',
        forms: {
          '1': '返回给定日期中最早的日期。',
          '2': '从所有聚合的按字段分组的成员中返回最小的聚合值。',
        },
      },
      MODE: {
        name: '众数',
        description: '返回字段中最频繁出现的值。',
      },
      NORMDIST: {
        name: '正态分布',
        description:
          '根据给定值、所提供的分布平均值和标准偏差返回正态分布。累计：TRUE = 累积正态分布函数，FALSE = 正态概率密度函数。',
      },
      PERCENTILE: {
        name: '百分位',
        description:
          '从给定字段中返回第 k 个百分位数值。k 是 0 到 1 之间（包含 0 和 1）的任意数字。',
        forms: {
          '1': '返回按字段分组的所有成员上聚合值的第 k 个百分位数值。k 是 0 到 1 之间（包含 0 和 1）的任意数字。',
        },
      },
      POISSONDIST: {
        name: '泊松分布',
        description:
          '根据给定值和提供的分布平均值返回泊松分布。累计：TRUE = 累积分布函数，FALSE = 概率质量函数。',
      },
      QUARTILE: {
        name: '四分位',
        description:
          '从给定字段中返回第 k 个四分位数值。\nk = 0 会返回最小值。\nk = 1 会返回第一个四分位数值 (第 25 个百分位数值)。\nk = 2 会返回中值 (第 50 个百分位数值)。\nk = 3 会返回第三个四分位数值 (第 75 个百分位数值)。\nk = 4 会返回最大值。',
        forms: {
          '1': '从给定数字表达式中返回按字段分组的每个成员的第 k 个四分位数值。',
        },
      },
      RANK: {
        name: '排名',
        description:
          '返回值列表中某个值的排名。\n"ASC/DESC" - 可选。默认的排列顺序为升序。\n"排名类型" - 可选。默认的类型为标准竞争排名 ("1224" 排名)。也支持修改的竞争排名 ("1334" 排名)、密集排名 ("1223" 排名) 和顺序排名 ("1234" 排名)。',
        forms: {
          '1': '返回值列表中某个值的排名。\n"ASC/DESC" - 可选。默认的排列顺序为升序。\n"排名类型" - 可选。默认的类型为标准竞争排名 ("1224" 排名)。也支持修改的竞争排名 ("1334" 排名)、密集排名 ("1223" 排名) 和顺序排名 ("1234" 排名)。\n按字段分组 1、按字段分组 2、… - 排名的分区字段；每个字段也必须是小部件的维度。',
        },
      },
      SKEWP: {
        name: '偏度 (总体)',
        description:
          '返回总体中给定值分布的偏度。如果指定了按字段分组，则返回其所有成员上聚合的分布偏度。',
        forms: {
          '1': '返回总体中按字段分组的所有成员上聚合值分布的偏度。',
        },
      },
      SKEW: {
        name: '偏度 (样本)',
        description:
          '返回给定值分布的偏度 (样本)。如果指定了按字段分组，则返回其所有成员上聚合的分布偏度。',
        forms: {
          '1': '返回按字段分组的所有成员上聚合值分布的偏度。',
        },
      },
      SLOPE: {
        name: '斜率',
        description:
          '使用所提供的一系列 x 和 y 值，返回线性回归线的斜率。\n注意：“日期和时间”数据类型不受支持。请将这些类型转换为自定义数字字段。',
      },
      STDEVP: {
        name: '标准偏差 (总体)',
        description: '返回给定值的标准偏差 (总体)。',
      },
      STDEV: {
        name: '标准偏差 (样本)',
        description: '返回给定值的标准偏差 (样本)。',
      },
      TDIST: {
        name: 'T 分布',
        description:
          '根据给定值和提供的自由度数 (必须是 ≥ 1 的值) 返回学生的 T 分布。累计：TRUE = 累积分布函数，FALSE = 概率密度函数。',
      },
      VARP: {
        name: '方差 (总体)',
        description: '返回给定值的方差 (总体)。',
      },
      VAR: {
        name: '方差 (样本)',
        description: '返回给定值的方差 (样本)。',
      },
      CONCAT: {
        name: '连接',
        description: '将两个或多个单独的表达式合并为一个统一的表达式。',
      },
      CONTAINS: {
        name: '包含',
        description: '如果表达式包含文本，则返回 true。只能用作 IF 或 CASE WHEN 中的条件。',
      },
      ENDSWITH: {
        name: '结尾为',
        description: '如果表达式以文本结尾，则返回 true。只能用作 IF 或 CASE WHEN 中的条件。',
      },
      LEFT: {
        name: '左侧',
        description: '返回表达式最左侧的“长度”个字符。',
      },
      LENGTH: {
        name: '长度',
        description: '返回表达式的长度。',
      },
      LIKE: {
        name: '模式匹配',
        description:
          '如果表达式与文本中的模式匹配，则返回 true。使用 % 表示任意数量的字符，使用 _ 表示一个字符。只能用作 IF 或 CASE WHEN 中的条件。',
      },
      REPLACEALL: {
        name: '全部替换',
        description: '返回将表达式中所有旧字符串替换为新字符串后的结果。',
      },
      RIGHT: {
        name: '右侧',
        description: '返回表达式最右侧的“长度”个字符。',
      },
      STARTSWITH: {
        name: '开头为',
        description: '如果表达式以文本开头，则返回 true。只能用作 IF 或 CASE WHEN 中的条件。',
      },
      SUBSTRING: {
        name: '子字符串',
        description:
          '返回表达式中从起始位置开始的字符。省略长度时，返回直到末尾的所有字符。第一个字符位于位置 1。',
      },
      TOSTRING: {
        name: '转换为字符串',
        description: '将输入值转换为字符串格式。文本字段按原样返回。',
      },
      ABS: {
        name: '绝对值',
        description: '返回给定值的绝对值。',
      },
      ACOS: {
        name: '反余弦',
        description: '返回其余弦是给定数字表达式的角度 (以弧度为单位)。也称为反余弦。',
        note: 'ACOS 只接受 -1 到 1 之间的值，因此示例使用成本与收益之比，而不是总和。',
      },
      ASIN: {
        name: '反正弦',
        description: '返回其正弦是给定数字表达式的角度 (以弧度为单位)。也称为反正弦。',
        note: 'ASIN 只接受 -1 到 1 之间的值，因此示例使用成本与收益之比，而不是总和。',
      },
      ATAN: {
        name: '反正切',
        description: '返回其正切是给定数字表达式的角度 (以弧度为单位)。也称为反正切。',
      },
      CEILING: {
        name: '向上取整',
        description: '返回向上舍入到 "1" 的最接近倍数的数字。',
      },
      COS: {
        name: '余弦',
        description: '返回给定角度的三角余弦 (以弧度为单位)。',
      },
      COSH: {
        name: '双曲余弦',
        description: '返回给定值的双曲余弦。',
      },
      COT: {
        name: '余切',
        description: '返回给定角度的三角余切 (以弧度为单位)。',
      },
      EXP: {
        name: '指数',
        description: '返回给定值的指数值。',
      },
      FLOOR: {
        name: '向下取整',
        description: '返回向下舍入到 "1" 的最接近倍数的数字。',
      },
      LN: {
        name: '自然对数',
        description: '返回给定值以 e 为底的对数。',
      },
      LOG10: {
        name: 'Log10',
        description: '返回给定值以 10 为底的对数。',
      },
      MOD: {
        name: 'Mod',
        description: '返回某个数字除以除数之后的余数。',
      },
      POWER: {
        name: '幂',
        description: '返回将给定值自乘到所提供次幂的结果。',
      },
      QUOTIENT: {
        name: '商',
        description: '返回除法的整数部分。',
      },
      ROUND: {
        name: '舍入',
        description: '返回舍入到指定位数的数字。',
      },
      SIN: {
        name: '正弦',
        description: '返回给定角度的三角正弦 (以弧度为单位)。',
      },
      SINH: {
        name: '双曲正弦',
        description: '返回给定值的双曲正弦。',
      },
      SQRT: {
        name: '平方根',
        description: '返回给定值的平方根。',
      },
      SUM: {
        name: '和值',
        description: '计算给定值的总计。',
        forms: {
          '1': '从所有聚合的按字段分组的成员中返回聚合值的总计。',
        },
      },
      TAN: {
        name: '正切',
        description: '返回给定角度的三角正切 (以弧度为单位)。',
      },
      TANH: {
        name: 'Tanh',
        description: '返回给定值的双曲正切。',
      },
      ADDDAYS: {
        name: '加天数',
        description: '返回指定日期时间加上天数后的结果。',
      },
      ADDHOURS: {
        name: '加小时数',
        description: '返回指定日期时间加上小时数后的结果。',
      },
      ADDMINUTES: {
        name: '加分钟数',
        description: '返回指定日期时间加上分钟数后的结果。',
      },
      ADDMONTHS: {
        name: '加月数',
        description: '返回指定日期时间加上月数后的结果。',
      },
      ADDQUARTERS: {
        name: '加季度数',
        description: '返回指定日期时间加上季度数后的结果。',
      },
      ADDSECONDS: {
        name: '加秒数',
        description: '返回指定日期时间加上秒数后的结果。',
      },
      ADDYEARS: {
        name: '加年数',
        description: '返回指定日期时间加上年数后的结果。',
      },
      CURRENTDATE: {
        name: '当前日期',
        description: '返回今天的日期，时间设置为 00:00:00。不接受参数。',
      },
      DDIFF: {
        name: '天数差',
        description:
          '返回开始日期和结束日期之间的差值 (以天为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
        calculatedDimension: {
          description: '返回开始日期和结束日期之间的差值 (以天为单位)。',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          '计算此月数据和前一个月数据之间的差值。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: '计算当前时间周期与前一周期之间的差值。',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          '计算此季度数据和前一个季度数据之间的差值。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          '计算此周数据和前一周数据之间的差值。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          '计算此年份数据和前一年数据之间的差值。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      GETDAY: {
        name: '获取日',
        description: '返回表示指定日期时间中日的整数。',
      },
      GETHOUR: {
        name: '获取小时',
        description: '返回表示指定日期时间中小时的整数。',
      },
      GETMINUTE: {
        name: '获取分钟',
        description: '返回表示指定日期时间中分钟的整数。',
      },
      GETMONTH: {
        name: '获取月',
        description: '返回表示指定日期时间中月份的整数。',
      },
      GETQUARTER: {
        name: '获取季度',
        description: '返回表示指定日期时间中季度的整数。',
      },
      GETSECOND: {
        name: '获取秒',
        description: '返回表示指定日期时间中秒的整数。',
      },
      GETYEAR: {
        name: '获取年',
        description: '返回表示指定日期时间中年份的整数。',
      },
      GROWTH: {
        name: '增长',
        description:
          '计算随时间推移的增长。使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n例如:\n如果此月您的值是 12，而上一个月该值是 10，则此月的增长是 20% (0.2)。\n计算: (12 - 10) / 10 = 0.2。\n如果此年份您的值是 80，而去年该值是 100，则此年份的增长是 -20% (-0.2)。\n计算: (80 - 100) / 100 = -0.2。',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          '计算从上个月到当前月份的增长。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          '计算从上个季度到当前季度的增长。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          '计算从上一周到当前一周的增长。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description: '计算从去年到今年的增长。使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      GROWTHRATE: {
        name: '增长率',
        description:
          '计算随时间推移的增长率。使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n例如:\n如果此月您的值是 12，而上一个月该值是 10，则此月的增长率是 12/10 = 120% (1.2)。\n计算: 12 / 10 = 1.2。\n如果此年份您的值是 80，而去年该值是 100，则此年份的增长率是 80/100 = 80% (0.8)。\n计算: 80 / 100 = 0.8。',
      },
      HDIFF: {
        name: '小时差',
        description:
          '返回开始日期和结束日期之间的差值 (以小时为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
        calculatedDimension: {
          description: '返回开始日期和结束日期之间的差值 (以小时为单位)。',
        },
      },
      MNDIFF: {
        name: '分钟差',
        description:
          '返回开始日期和结束日期之间的差值 (以分钟为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
      },
      MDIFF: {
        name: '月份差',
        description:
          '返回开始日期和结束日期之间的差值 (以月为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
        calculatedDimension: {
          description: '返回开始日期和结束日期之间的差值 (以月为单位)。',
        },
      },
      MTDAVG: {
        name: '月初至今平均值',
        description:
          '返回从当月初到当前时间周期成分的累积平均值。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份，则返回 0。',
      },
      MTDSUM: {
        name: '月初至今和值',
        description:
          '返回从当月初到当前时间周期成分的累积总计。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份，则返回 0。',
      },
      NEXT: {
        name: '下一个',
        description:
          '返回日期字段中当前成分之后第“周期数”个周期的时间周期成分。\n此函数仅作为作用域函数使用，而不能单独使用。\n示例返回当前成分之后 2 个月的值。',
      },
      NOW: {
        name: '现在',
        description:
          '返回当前时间段的值。支持的时间段为日、月、季度或年。Now 函数接收日期维度及其级别，并返回该维度中与当前查询执行时间匹配的所有成员。\n注意: 此函数仅作为作用域函数使用，而不能单独使用。\n示例返回当天的值。',
      },
      PASTDAY: {
        name: '昨天',
        description: '计算过去 (之前) 一天的值。',
        forms: {
          '1': '返回过去 (之前) 一天的日期值。',
        },
      },
      PASTMONTH: {
        name: '上个月',
        description:
          '计算过去 (之前) 一个月相同周期的值。\n例如:\n如果您正在查看特定的一天，则会看到一个月前同一天的值。',
        forms: {
          '1': '返回过去 (之前) 一个月相同周期的日期值。',
        },
      },
      PASTQUARTER: {
        name: '上个季度',
        description:
          '计算过去 (之前) 一季度相同周期的值。\n例如:\n如果您正在查看特定的一天，则会看到一个季度前同一天的值。\n如果您正在查看特定的一个月，则会看到一个季度前同一个月的值。',
        forms: {
          '1': '返回过去 (之前) 一季度相同周期的日期值。',
        },
      },
      PASTWEEK: {
        name: '上一周',
        description: '计算过去 (之前) 一周相同周期的值。',
        forms: {
          '1': '返回过去 (之前) 一周相同周期的日期值。',
        },
      },
      PASTYEAR: {
        name: '去年',
        description:
          '计算过去 (之前) 一年相同周期的值。\n例如:\n如果您正在查看特定的一天，则会看到一年前同一天的值。\n如果您正在查看特定的一个月，则会看到一年前同一个月的值。',
        forms: {
          '1': '返回过去 (之前) 一年相同周期的日期值。',
        },
      },
      PREV: {
        name: '前一个',
        description:
          '返回日期字段中当前成分之前第“周期数”个周期的时间周期成分。此函数仅作为作用域函数使用，而不能单独使用。\n示例返回 2 个月前的值。',
      },
      QDIFF: {
        name: '季度差',
        description:
          '返回开始日期和结束日期之间的差值 (以季度为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
      },
      QTDAVG: {
        name: '季初至今平均值',
        description:
          '返回从本季度初到当前时间周期成分的累积平均值。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份，则返回 0。',
      },
      QTDSUM: {
        name: '季初至今和值',
        description:
          '返回从本季度初到当前时间周期成分的累积总计。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份，则返回 0。',
      },
      SDIFF: {
        name: '秒差',
        description:
          '返回开始日期和结束日期之间的差值 (以秒为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
      },
      TODATETIME: {
        name: '转换为日期时间',
        description:
          '将文本值转换为日期时间。\n接受的格式:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\n省略时间时，时间设置为 00:00:00。',
      },
      WTDAVG: {
        name: '周初至今平均值',
        description:
          '返回从这周初到当前时间周期成分的累积平均值。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份、季度或月份，则返回 0。',
      },
      WTDSUM: {
        name: '周初至今和值',
        description:
          '返回从这周初到当前时间周期成分的累积总计。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。\n如果有效的时间分辨率是年份、季度或月份，则返回 0。',
      },
      YDIFF: {
        name: '年份差',
        description:
          '返回开始日期和结束日期之间的差值 (以年为单位)。\n在度量中使用时，请用聚合（如 AVG）包裹它。',
        calculatedDimension: {
          description: '返回开始日期和结束日期之间的差值 (以年为单位)。',
        },
      },
      YTDAVG: {
        name: '年初至今平均值',
        description:
          '返回从今年初到当前时间周期成分的累积平均值。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      YTDSUM: {
        name: '年初至今和值',
        description:
          '返回从今年初到当前时间周期成分的累积总计。\n使用的时间维度通过小部件/仪表板中的时间分辨率确定。',
      },
      ALL: {
        name: '全部',
        description: '忽略在此维度上设置的作用域。',
        note: '示例读取所有国家/地区的销售额，无论 Country 筛选器包含哪些值。',
      },
      CASE: {
        name: 'CASE',
        description:
          '返回第一个计算结果为真的条件的结果。\n如果没有任何条件为真，则返回 ELSE 结果（如果已定义）。',
      },
      IF: {
        name: 'If',
        description: '条件为真时返回“为真时的值”，条件为假时返回“为假时的值”。支持嵌套条件语句。',
      },
      ISNULL: {
        name: 'IsNull',
        description: '如果表达式不含数据 (为空) 则返回真。可在写入条件语句时用作一个条件。',
        calculatedDimension: {
          description:
            '如果表达式为空 (Null) 则返回 true，有值则返回 false。仅可在 CASE WHEN 或 IF 语句的条件中使用。',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          '如果表达式有值则返回 true，为空 (Null) 则返回 false。仅可在 CASE WHEN 或 IF 语句的条件中使用。',
      },
      BETWEEN: {
        name: '介于',
        description:
          '如果表达式大于或等于下限且小于或等于上限，则返回 true，否则返回 false。包含两端。适用于数值字段和日期字段；如果下限大于上限，则返回 false。仅可在 CASE WHEN 或 IF 语句的条件中使用。',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          '从左到右检查，返回第一个有值 (不为 Null) 的表达式。如果全部为空 (Null)，则返回 Null。适用于数值、文本和日期字段；所有参数必须为同一类型。只有最后一个参数可以是常量值。',
      },
      ORDERING: {
        name: '排序',
        description: '返回每一行的位置（1、2、3…），如同这些行已按给定表达式升序排序。',
        note: '乘以 -1 可按降序排序；值相同时由下一个表达式决定顺序。所有表达式都必须经过聚合。主要用作 RDOUBLE 和 RINT 中的排序。',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          '将聚合发送到 R，对其运行 R 表达式，并为每一行返回一个小数。\n在 R 表达式中，args[[1]] 是第一个聚合，args[[2]] 是第二个，依此类推；代码必须为每一行返回一个值。排序（使用 ORDERING(…) 创建）会在行发送到 R 之前对其排序；可以省略。',
        forms: {
          '1': '重用：TRUE 会重用缓存的结果，FALSE 会重新运行 R 表达式；默认为 TRUE。R 表达式包含随机性时，请使用 FALSE。',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          '将聚合发送到 R，对其运行 R 表达式，并为每一行返回一个整数。\n在 R 表达式中，args[[1]] 是第一个聚合，args[[2]] 是第二个，依此类推；代码必须为每一行返回一个值。排序（使用 ORDERING(…) 创建）会在行发送到 R 之前对其排序；可以省略。',
        forms: {
          '1': '重用：TRUE 会重用缓存的结果，FALSE 会重新运行 R 表达式；默认为 TRUE。R 表达式包含随机性时，请使用 FALSE。',
        },
      },
      RSUM: {
        name: '累积和',
        description:
          '度量的累积总计：按小部件的当前排序顺序，每一行将其值与之前各行的值相加。\n当“行”中有两个或更多维度时，总计会按外层维度的每个值（例如每年）重新开始计算。',
        forms: {
          '1': '连续：TRUE 会在“行”中的所有维度上持续累加，而不是重新开始；默认为 FALSE。',
        },
      },
    },
    common: {
      cancel: '取消',
      close: '关闭',
      back: '返回',
      save: '保存',
      saving: '正在保存…',
      next: '下一步',
      ok: '确定',
      apply: '应用',
      delete: '删除',
      edit: '编辑',
      expand: '展开',
      collapse: '折叠',
      duplicate: '复制',
      manage: '管理',
      tryAgain: '重试',
      showMore: '显示更多',
      showLess: '收起',
      notSet: '未设置',
      noDescription: '无描述',
      untitled: '（无标题）',
      customFormula: '自定义公式',
    },
    editor: {
      levels: {
        formula: '公式',
        editFormula: '编辑公式',
        editDetails: '编辑详细信息',
        details: '详细信息',
        setup: '设置',
        createFormula: '创建公式',
        createNewFormula: '创建新公式',
        yourFormula: '您的公式',
        newFormula: '新公式',
        saveAsShared: '保存为共享公式',
        rankBy: '排名依据',
        filter: '{{name}} 筛选器',
      },
      titleBar: {
        backTo: '返回 {{name}}',
        backToFormula: '返回公式',
        backToYourFormula: '返回您的公式',
      },
      path: {
        flowName: '{{name}}：',
        folded: '中间层级',
        showFolded: '显示中间层级',
      },
      errors: {
        saveFailed: '无法保存公式。',
        duplicateFailed: '无法复制公式。',
        nameTaken: '已存在名为“{{name}}”的公式。',
      },
      placeholder: {
        measure: '开始输入表达式...',
        calculatedDimension: '例如：{{example}}',
      },
      loading: '正在加载公式编辑器',
      resizePreview: '调整结果预览的大小',
    },
    formulaCard: {
      toolbar: {
        title: '公式',
        undo: '撤销 (Ctrl+Z)',
        redo: '重做 (Ctrl+Y)',
        format: '格式化公式',
      },
      status: {
        valid: '有效',
        empty: '空公式',
        errorCount_one: '{{count}} 个错误',
        errorCount_few: '{{count}} 个错误',
        errorCount_many: '{{count}} 个错误',
        errorCount_other: '{{count}} 个错误',
        errorWithMore_one: '{{message}}（还有 {{count}} 个）',
        errorWithMore_few: '{{message}}（还有 {{count}} 个）',
        errorWithMore_many: '{{message}}（还有 {{count}} 个）',
        errorWithMore_other: '{{message}}（还有 {{count}} 个）',
        invalidFormula: '公式无效。',
      },
    },
    catalog: {
      tabs: {
        functions: '函数',
        columns: '列',
        sharedFormulas: '共享公式',
        sharedFormulasCompact: '公式',
      },
      functions: {
        search: '搜索函数',
        noMatch: '没有与 <query></query> 匹配的函数',
        noMatchHint: '搜索范围包括函数名称、关键字和分组。',
      },
      columns: {
        search: '搜索列',
        noMatch: '未找到列',
        aggregationsFor: '{{table}} {{column}} 的聚合',
      },
      shared: {
        search: '搜索共享公式',
        none: '尚无共享公式。',
        noMatch: '没有与 <query></query> 匹配的共享公式',
        editing: '正在编辑',
        manageFormula: '管理 {{name}}',
      },
    },
    functionCard: {
      previousForm: '上一种用法',
      nextForm: '下一种用法',
      formOf: '{{current}}/{{total}}',
      example: '示例',
    },
    preview: {
      title: '结果预览',
      placeholder: '输入公式以查看结果',
      queryError: '无法运行公式（请检查数据连接）',
      queryErrorReason: '无法运行公式：{{reason}}',
      noValues: '公式未返回任何值',
      valueCount_one: '{{count}} 个值',
      valueCount_few: '{{count}} 个值',
      valueCount_many: '{{count}} 个值',
      valueCount_other: '{{count}} 个值',
      pageRange: '第 {{from}}–{{to}} 个',
      pageRangeOf: '第 {{from}}–{{to}} 个，共 {{total}} 个',
      previousPage: '上一页',
      nextPage: '下一页',
    },
    ai: {
      prompt: {
        label: '描述要让 AI 生成的公式',
        placeholder: '描述您要计算的内容…',
        generate: '生成',
        generating: '正在生成…',
        generatingFrom: '正在根据“{{prompt}}”生成…',
        stop: '停止',
      },
      suggestion: {
        title: 'AI 建议',
        notInserted: '尚未插入 · 只读',
        accept: '接受',
        reject: '拒绝',
        rejectHint: '拒绝 — 恢复为提示之前的公式',
      },
      explain: {
        button: '解释',
        hint: '解释当前公式',
        hintEmpty: '请编写要解释的公式',
        title: '此公式的工作原理',
        busy: '正在解释…',
        close: '关闭解释',
      },
      errors: {
        requestFailed: 'AI 请求失败。',
        notConnected: '未连接到 Sisense 实例。',
        quotaExhausted: '此实例的 AI 使用配额已用尽。',
        serviceStatus: 'AI 服务返回了状态“{{status}}”。',
        emptyResponse: 'AI 服务返回了空响应。',
      },
    },
    engine: {
      completions: '自动补全',
      selectionDeleted: '已删除所选内容',
    },
    token: {
      name: {
        label: '重命名此标记',
        hint: '此标记显示的名称。它所指向的对象不会改变。',
      },
      rename: '重命名',
      detach: '解除关联',
      table: '表',
      column: '列',
      aggregation: {
        label: '聚合',
        hint: '此标记读取该列的方式。更改它不会更改公式。',
      },
      filter: {
        label: '筛选器',
        add: '添加筛选器',
        edit: '编辑筛选器',
        remove: '移除筛选器',
      },
    },
    columns: {
      ungroupedTable: '列',
      aggregationGroup: {
        continuous: '连续',
        aggregated: '聚合',
      },
      aggregation: {
        allItems: '全部项目',
        sum: '和值',
        countAll: '全部计数',
        countUnique: '唯一计数',
        min: '最小值',
        max: '最大值',
        average: '平均值',
        median: '中值',
        variance: '方差',
        standardDeviation: '标准偏差',
        years: '年',
        quarters: '季度',
        months: '月',
        weeks: '周',
        days: '日',
        countOfYears: '年数',
        countOfQuarters: '季度数',
        countOfMonths: '月数',
        countOfWeeks: '周数',
        countOfDays: '天数',
        time: '时间',
        everyMinute: '每分钟',
        roundTo15Min: '按 15 分钟取整',
        roundTo30Min: '按 30 分钟取整',
        hours: '小时',
      },
    },
    filter: {
      scope: '仅筛选 <name>{{name}}</name> 在此公式中读取的数据；公式的其余部分不受筛选。',
      waitingForRanking: '选择 {{name}} 的排名依据后即可应用。',
      appliesToTokenOnly: '仅应用于此标记',
      rankedBy: {
        editFormula: '编辑排名公式',
        byFormula: '按上方公式对 {{name}} 进行排名 — 选择字段将替换该公式',
        byField: '按您选择的字段对 {{name}} 进行排名 — 使用“更多…”选择其他聚合，使用 fx 创建公式',
      },
    },
    validation: {
      unclosedBracket: '未闭合的方括号',
      unmatchedBracket: '不匹配的“]”',
      unmatchedParenthesis: '不匹配的“)”',
      unclosedParenthesis: '未闭合的圆括号',
      unknownFunction: '未知函数“{{name}}”',
      notInMeasure: '{{name}} 在度量中不可用',
      notInCalculatedDimension: '{{name}} 在计算维度中不可用',
      unknownColumn: '未知列 [{{name}}]',
      bareColumn: '{{name}} 是列。请写作 [{{name}}]。',
    },
    sharedFormulas: {
      fields: {
        name: '名称',
        formula: '公式',
        description: '描述',
        aiContext: 'AI 上下文',
        optional: '（可选）',
      },
      save: {
        namePlaceholder: '例如：收入同比增长率',
        descriptionPlaceholder: '描述此公式计算的内容以及何时使用…',
        aiContextPlaceholder: '告诉 AI 功能此公式的含义、注意事项以及何时应优先使用…',
        nameRequired: '名称为必填项。',
        nameTooShort_one: '请至少输入 {{count}} 个字符。',
        nameTooShort_few: '请至少输入 {{count}} 个字符。',
        nameTooShort_many: '请至少输入 {{count}} 个字符。',
        nameTooShort_other: '请至少输入 {{count}} 个字符。',
        nameTooLong_one: '请最多输入 {{count}} 个字符。',
        nameTooLong_few: '请最多输入 {{count}} 个字符。',
        nameTooLong_many: '请最多输入 {{count}} 个字符。',
        nameTooLong_other: '请最多输入 {{count}} 个字符。',
        nameTaken: '{{dataSource}} 中已存在名为“{{name}}”的公式。',
        charactersLeft_one: '还剩 {{count}} 个字符',
        charactersLeft_few: '还剩 {{count}} 个字符',
        charactersLeft_many: '还剩 {{count}} 个字符',
        charactersLeft_other: '还剩 {{count}} 个字符',
        charactersOver_one: '超出限制 {{count}} 个字符',
        charactersOver_few: '超出限制 {{count}} 个字符',
        charactersOver_many: '超出限制 {{count}} 个字符',
        charactersOver_other: '超出限制 {{count}} 个字符',
      },
      setup: {
        type: '类型',
        measure: '度量',
        measureLine: '跨多行计算 — 例如总计、平均值、计数。',
        calculatedDimension: '计算维度',
        calculatedDimensionLine: '针对每一行计算 — 用于分组或筛选的值。',
        example: '示例',
        dataSource: '数据源',
        searchPlaceholder: '搜索数据源',
        dataSources: '数据源列表',
        loading: '正在加载数据源',
        loadFailed: '无法加载数据源。',
        noDataSources: '没有可用于创建公式的数据源。请让管理员与您共享一个数据源。',
        noMatch: '没有与“{{query}}”匹配的数据源。',
        live: '实时',
      },
      manage: {
        label: '管理 {{name}}',
        editFormula: '编辑共享公式',
        details: '详细信息',
        editDetails: '编辑详细信息',
        deleteFormula: '删除公式',
        duplicating: '正在复制…',
      },
      modified: {
        on: '修改于 {{date}}',
      },
      usedIn: {
        title: '使用位置',
        titleWithTotal: '使用位置（{{total}}）',
        dashboard: '仪表板',
        widget: '小部件',
        sharedFormula: '共享公式',
        alert: '警报',
        open: '在新标签页中打开 {{name}}',
        loading: '正在加载引用',
        loadFailed: '无法加载引用此公式的内容。',
        notUsed: '尚未使用。',
        alerts: '警报',
        hiddenFormulas_one: '另有 {{count}} 个无权访问的公式',
        hiddenFormulas_few: '另有 {{count}} 个无权访问的公式',
        hiddenFormulas_many: '另有 {{count}} 个无权访问的公式',
        hiddenFormulas_other: '另有 {{count}} 个无权访问的公式',
        hiddenDashboards_one: '另有 {{count}} 个无权访问的仪表板',
        hiddenDashboards_few: '另有 {{count}} 个无权访问的仪表板',
        hiddenDashboards_many: '另有 {{count}} 个无权访问的仪表板',
        hiddenDashboards_other: '另有 {{count}} 个无权访问的仪表板',
        hiddenAlerts_one: '另有 {{count}} 个无权访问的警报',
        hiddenAlerts_few: '另有 {{count}} 个无权访问的警报',
        hiddenAlerts_many: '另有 {{count}} 个无权访问的警报',
        hiddenAlerts_other: '另有 {{count}} 个无权访问的警报',
      },
      delete: {
        title: '删除共享公式',
        checking: '正在检查使用位置…',
        body: '<name></name> 将从库中移除。此操作无法撤销。',
        notUsed: '未被任何仪表板、小部件、警报或其他共享公式使用。',
        usageUnknown: '无法检查使用位置。所有使用它的位置都将保留其当前定义的副本。',
        deleting: '正在删除…',
        failed: '无法删除公式。请重试。',
      },
      duplicate: {
        copyName: '{{name}} 的副本',
        copyNameNumbered: '{{name}} 的副本 ({{number}})',
      },
      off: {
        message: '共享公式已关闭。请让您的 Sisense 管理员开启共享公式。',
      },
      errors: {
        noConnection: '共享公式需要连接到 Sisense 实例和数据源。',
        turnedOff: '此 Sisense 实例已关闭共享公式。',
      },
    },
    usage: {
      dashboards_one: '{{count}} 个仪表板',
      dashboards_few: '{{count}} 个仪表板',
      dashboards_many: '{{count}} 个仪表板',
      dashboards_other: '{{count}} 个仪表板',
      widgets_one: '{{count}} 个小部件',
      widgets_few: '{{count}} 个小部件',
      widgets_many: '{{count}} 个小部件',
      widgets_other: '{{count}} 个小部件',
      formulas_one: '{{count}} 个其他共享公式',
      formulas_few: '{{count}} 个其他共享公式',
      formulas_many: '{{count}} 个其他共享公式',
      formulas_other: '{{count}} 个其他共享公式',
      alerts_one: '{{count}} 个警报',
      alerts_few: '{{count}} 个警报',
      alerts_many: '{{count}} 个警报',
      alerts_other: '{{count}} 个警报',
      listNext: '{{list}}、{{item}}',
      listLast: '{{list}}和 {{item}}',
      usedInKeepsCopy:
        '此公式已在 {{groups}} 中使用。每个位置都将保留其当前定义的副本，并且不再接收此公式的更新。',
      reach_one: '更改将应用于使用它的 {{count}} 个位置',
      reach_few: '更改将应用于使用它的 {{count}} 个位置',
      reach_many: '更改将应用于使用它的 {{count}} 个位置',
      reach_other: '更改将应用于使用它的 {{count}} 个位置',
      reachUnknown: '更改将应用于所有使用它的位置',
    },
  },
};

export default [
  {
    language: 'zh-CN',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
