/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys (a calendar `nextMonth` glyph label and a Time Frame frame name can hold
   the same word). Extracting them to constants would fragment the translations for a
   reviewer walking one section. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Russian language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Контекст Sisense не инициализирован',
    restApiNotReady: 'REST API не инициализирован',
    componentRenderError: 'Не удалось отобразить компонент',
    sisenseContextNoAuthentication: 'Метод аутентификации не указан',
    pivotQueryHttpNotSupported:
      'Эта версия Sisense не может загружать данные сводной таблицы по HTTP',
    sisenseClient: {
      disposed: 'Клиент Sisense закрыт',
      incompatible:
        'Клиент Sisense создан Compose SDK {{clientVersion}}, а провайдер использует {{version}}',
      urlMismatch: 'Свойство url ({{- url}}) не совпадает с URL клиента Sisense ({{- clientUrl}})',
    },
    chartNoSisenseContext:
      'Контекст Sisense для графика не найден. Чтобы исправить, оберните компонент провайдером контекста Sisense или предоставьте существующий набор данных через props.',
    widgetByIdNoSisenseContext:
      'Контекст Sisense для виджета панели не найден. Чтобы исправить, оберните компонент провайдером контекста Sisense.',
    widgetByIdInvalidIdentifier:
      'Не удалось получить виджет {{widgetOid}} с панели {{dashboardOid}}. ' +
      'Убедитесь, что виджет панели существует и доступен.',
    dashboardWidgetsInvalidIdentifiers:
      'Не удалось получить виджеты панели {{dashboardOid}}. ' +
      'Убедитесь, что панель существует и доступна.',
    dashboardWidgetQuery: {
      widgetNotFound: 'Виджета {{widgetId}} нет на панели',
      unsupportedWidgetType:
        'У виджета {{widgetId}} типа {{widgetType}} нет запроса: запрос есть только у диаграмм и сводных таблиц',
    },
    executeQueryNoSisenseContext:
      'Контекст Sisense для выполнения запроса не найден. Чтобы исправить, оберните компонент провайдером контекста Sisense.',
    executeQueryNoDataSource: 'Не предоставлен dataSource для выполнения запроса',
    dataOptions: {
      noDimensionsAndMeasures:
        'Не найдено ни измерений, ни показателей. Параметры данных должны содержать хотя бы одно измерение или показатель.',
      attributeNotFound: 'Атрибут "{{attributeName}}" не найден в данных',
      measureNotFound: 'Показатель "{{measureName}}" не найден в данных',
      filterAttributeNotFound: 'Атрибут фильтра "{{attributeName}}" не найден в данных',
      highlightAttributeNotFound: 'Атрибут выделения "{{attributeName}}" не найден в данных',
    },
    optionsTranslation: {
      invalidStyleOptions: "Недопустимые параметры стиля для графика '{{chartType}}'",
      invalidInternalDataOptions:
        "Параметры данных неправильно преобразованы для графика '{{chartType}}'",
    },
    themeNotFound: 'Тема с oid {{themeOid}} не найдена в подключенной среде Sisense',
    paletteNotFound: "Палитра '{{paletteName}}' не найдена в подключенной среде Sisense",
    chartTypeNotSupported: 'Тип графика {{chartType}} не поддерживается',
    tableNoColumns: "Параметры данных таблицы должны содержать массив 'columns'",
    unsupportedWidgetType:
      'Не удалось извлечь props для неподдерживаемого типа виджета - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Не удалось получить панель {{dashboardOid}}. Убедитесь, что панель существует и доступна текущему пользователю.',
    sharedFormula: {
      identifierExpected:
        'Не удалось получить общую формулу. Укажите oid или name и datasource. ' +
        'Предоставленные значения: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Не удалось получить общую формулу по oid {{oid}}',
      failedToFetchByName:
        'Не удалось получить общую формулу по name {{name}} и dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: Виджет не может быть преобразован в DTO из-за неполного свойства ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Сохранение виджета типа {{chartType}} не поддерживается',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Сводный виджет не поддерживается для метода {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: Текстовый виджет не поддерживается для метода {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Только табличный виджет поддерживается для метода {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Только сводный виджет поддерживается для метода {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Только текстовый виджет поддерживается для метода {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Только пользовательский виджет поддерживается для метода {{methodName}}',
      unsupportedWidgetType: 'Неподдерживаемый тип виджета: {{widgetType}}',
      unsupportedFusionWidgetType: 'Неподдерживаемый тип виджета Fusion: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'Связь фильтров содержит фильтр {{filterGuid}}, который не был найден в предоставленных фильтрах',
    invalidFilterType: 'Недопустимый тип фильтра. Ожидается: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Уровень даты/времени 'seconds' не поддерживается для этого источника данных",
    missingMenuRoot: 'Отсутствует инициализированный корень меню',
    missingModalRoot: 'Отсутствует инициализированный корень модального окна',
    missingDataSource:
      "Отсутствует значение 'dataSource'. Оно должно быть предоставлено явно, или в провайдере контекста Sisense должен быть указан 'defaultDataSource'.",
    incorrectOnDataReadyHandler:
      "Обработчик 'onDataReady' должен возвращать допустимый объект данных",
    emptyModel: 'Пустая модель',
    missingMetadata: 'Отсутствуют метаданные',
    missingModelTitle: 'Отсутствует заголовок модели',
    httpClientNotFound: 'HttpClient не найден.',
    serverSettingsNotLoaded: 'Не удалось загрузить настройки сервера',
    requiredColumnMissing: 'Отсутствует обязательный столбец. {{hint}}',
    unexpectedChartType: 'Неожиданный тип графика: {{chartType}}',
    noRowNumColumn: 'В данных отсутствует столбец row num: {{columnName}}',
    tickIntervalCalculationFailed:
      'Не удалось вычислить интервал делений. Попробуйте указать детализацию даты/времени.',
    polarChartDesignOptionsExpected:
      'Для полярной диаграммы ожидаются параметры оформления полярной диаграммы',
    polarChartDesignOptionsNotExpected:
      'Параметры оформления полярной диаграммы не ожидаются для неполярной диаграммы',
    indicatorInvalidRelativeSize:
      'Недопустимые параметры относительного размера для графика индикатора',
    unsupportedMapType: 'Неподдерживаемый тип карты: {{mapType}}',
    mapLoadingFailed: 'Не удалось загрузить карту',
    cascadingFilterOriginalNotFound:
      'Ошибка при пересборке каскадных фильтров. Исходный каскадный фильтр не найден',
    dashboardLoadFailed: 'Не удалось загрузить панель. {{error}}',
    widgetLoadFailed: 'Не удалось загрузить виджет. {{error}}',
    failedToAddWidget: 'Не удалось добавить виджет на панель',
    widgetEmptyResponse: 'Пустой ответ для виджета с oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Неправильный оператор: {{operator}}',
    synchronizedFilterInvalidProps:
      'Хук `useSynchronizedFilter` должен использовать хотя бы один из [non-null `filterFromProps`] или [функция `createEmptyFilter`]',
    unexpectedCacheValue: 'Неожиданное значение кэша',
    notAMembersFilter: 'Фильтр не является MembersFilter',
    drilldownNoInitialDimension:
      'Начальное измерение должно быть указано для использования детализации с пользовательскими компонентами',
    otherWidgetTypesNotSupported: 'Другие типы виджетов пока не поддерживаются',
    dataBrowser: {
      dimensionNotFound: 'Измерение с id {{dimensionId}} не найдено',
      attributeNotFound: 'Атрибут с id {{attributeId}} не найден',
    },
    addFilterPopover: {
      noDataSources:
        'Нет доступных источников данных. Попробуйте определить `dataSource` в виджетах или `defaultDataSource` на уровне панели.',
    },
    tabberInvalidConfiguration: 'Конфигурация виджета Tabber недопустима',
  },
  notifications: {
    dismiss: 'Закрыть уведомление',
    auth: {
      sessionExpiredTitle: 'Сессия истекла',
      sessionExpiredMessage: 'Ваша сессия истекла. Войдите снова, чтобы продолжить.',
      authenticationFailedTitle: 'Ошибка аутентификации',
      authenticationFailedMessage: 'Указанные учетные данные были отклонены экземпляром Sisense.',
    },
    permission: {
      forbiddenTitle: 'Доступ запрещен',
      forbiddenMessage: 'У вас нет разрешения на доступ к этим данным.',
    },
    network: {
      unreachableTitle: 'Проблема с подключением',
      unreachableMessage: 'Не удалось подключиться к экземпляру Sisense.',
    },
    server: {
      errorTitle: 'Ошибка сервера',
      errorMessage: 'Экземпляр Sisense вернул ошибку. Повторите попытку позже.',
    },
    general: {
      requestFailedTitle: 'Запрос не выполнен',
      requestFailedMessage: 'Запрос к экземпляру Sisense не выполнен.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Нет результатов',
  filters: 'Фильтры',
  cancel: 'Отмена',
  includeAll: 'Включить все',
  formatting: {
    number: {
      abbreviations: {
        thousand: 'тыс.',
        million: 'млн',
        billion: 'млрд',
        trillion: 'трлн',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'Все элементы',
    equals: 'Равно {{val}}',
    notEquals: 'Не равно {{val}}',
    lessThan: 'Меньше {{val}}',
    lessThanOrEqual: 'Меньше или равно {{val}}',
    greaterThan: 'Больше {{val}}',
    greaterThanOrEqual: 'Больше или равно {{val}}',
    between: 'Между {{valA}} и {{valB}}',
    notBetween: 'Не между {{valA}} и {{valB}}',
    top: 'Топ {{valA}} по {{valB}}',
    bottom: 'Последние {{valA}} по {{valB}}',
    is: 'Равно {{val}}',
    isNot: 'Не равно {{val}}',
    contains: 'Содержит {{val}}',
    notContains: `Не содержит {{val}}`,
    startsWith: 'Начинается с {{val}}',
    notStartsWith: `Не начинается с {{val}}`,
    endsWith: 'Заканчивается на {{val}}',
    notEndsWith: `Не заканчивается на {{val}}`,
    like: 'Похоже на {{val}}',
    byMeasure: 'По показателю',
    by: 'по',
  },
  dateFilter: {
    last: 'Последние',
    next: 'Следующий',
    from: 'От',
    to: 'До',
    count: 'Количество',
    select: 'Выбрать',
    today: 'Сегодня',
    days: 'Дни',
    weeks: 'Недели',
    months: 'Месяцы',
    quarters: 'Кварталы',
    years: 'Годы',
    earliestDate: 'Самая ранняя дата',
    latestDate: 'Последняя дата',
    todayOutOfRange: 'Сегодня находится вне доступного диапазона дат',
    dateRange: {
      fromTo: '{{from}} по {{to}}',
      from: 'С {{val}}',
      to: 'По {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Усы',
      box: 'Ящик',
      min: 'Минимум',
      median: 'Медиана',
      max: 'Максимум',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'от общего числа',
      of: 'из',
    },
  },
  advanced: {
    tooltip: {
      min: 'Нижняя граница',
      max: 'Верхняя граница',
      forecastValue: 'Прогнозное значение',
      forecast: 'Прогноз',
      trend: 'Тренд',
      trendLocalValue: 'Локальное значение',
      confidenceInterval: 'Доверительный интервал',
      trendType: 'Тип',
      trendDataKey: 'Данные тренда',
      trendData: {
        min: 'Минимум',
        max: 'Максимум',
        median: 'Медиана',
        average: 'Среднее',
      },
    },
  },
  arearange: {
    tooltip: {
      min: 'Минимум',
      max: 'Максимум',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'Установить фильтр',
    },
    switch: {
      disable: 'Нажмите, чтобы отключить',
      enable: 'Нажмите, чтобы включить',
    },
    lock: {
      locked: 'Заблокировано',
      lock: 'Заблокировать фильтр',
      unlock: 'Разблокировать фильтр',
    },
    dateRange: {
      from: 'С',
      to: 'По',
      invertedFrom: 'Должно быть раньше конечной даты',
      invertedTo: 'Должно быть позже начальной даты',
    },
    numberRange: {
      minimum: 'Минимум',
      maximum: 'Максимум',
      notSet: 'Не задано',
      clear: 'Очистить {{field}}',
    },
    rank: {
      rankedBy: 'Ранжировано по {{- field}}',
      rankedByLabel: 'Ранжировано по:',
      topBy: 'Топ {{valA}} по:',
      bottomBy: 'Последние {{valA}} по:',
      chooseRankedBy:
        'Выберите поле для ранжирования в разделе: Настройки фильтра › Ранжировано по',
      direction: 'Направление ранжирования',
      count: 'Количество элементов',
    },
    selectedCount: 'Выбрано: {{count}}',
    allExceptCount: 'Все, кроме {{count}}',
    setupTitle: 'Настройте виджет фильтр',
    setupSubtitle: 'Выберите измерение и настройте работу фильтра',
    emptySetup: 'Настроить фильтр',
    conditionUnsupported: 'Условие доступно для текстовых, числовых и полей даты',
    dateCondition: {
      onOrBefore: 'До включительно',
      onOrAfter: 'После включительно',
      includingCurrent: 'включая текущий',
      includingCurrentLabel: 'Включая текущий',
      countMin: 'Введите целое число от 1',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        // "период" (masc.) instead of the bare grain noun (неделя/месяц/etc., mixed gender) so
        // "текущий" always agrees, instead of "включая текущий" clashing with a feminine/plural grain.
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}}, включая текущий период',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'Это условие нельзя редактировать здесь',
    controls: {
      findInList: 'Поиск в списке',
      enterValue: 'Введите значение...',
      noMatches: 'Нет совпадений',
      clearSelection: 'Очистить выбор',
      overflowCount: '+{{count}}',
      select: 'Выбрать',
      selectDateLevel: 'Выберите уровень даты',
      selectCondition: 'Выберите условие',
      selectConnector: 'Выберите И/ИЛИ',
      addCondition: '+ Добавить условие',
      fillOrRemoveCondition: 'Заполните или удалите условие',
      rangeOrderError: 'Второе значение должно быть больше первого',
      betweenMin: 'Минимум',
      betweenMax: 'Максимум',
      increaseCount: 'Увеличить',
      decreaseCount: 'Уменьшить',
      selectValues: 'Выберите {{level}}',
      clear: 'Очистить',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Варианты значений',
      moreValues_one: 'Ещё {{count}} значение',
      moreValues_few: 'Ещё {{count}} значения',
      moreValues_many: 'Ещё {{count}} значений',
      moreValues_other: 'Ещё {{count}} значения',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Варианты периода',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'Ещё {{count}} период',
      moreFrames_few: 'Ещё {{count}} периода',
      moreFrames_many: 'Ещё {{count}} периодов',
      moreFrames_other: 'Ещё {{count}} периода',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable: 'Нет доступных периодов. Другие фильтры уже используют эти уровни дат.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Сегодня',
        yesterday: 'Вчера',
        tomorrow: 'Завтра',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Эта неделя',
          month: 'Этот месяц',
          quarter: 'Этот квартал',
          year: 'Этот год',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         *
         * Russian requires four plural forms — `_one` (n=1, 21, 31 …), `_few` (n=2–4, 22–24 …),
         * `_many` (n=0, 5–20, 25–30 …) and `_other` (fractional) — and i18next does NOT fall
         * back to `_other` within the language if the CLDR-selected form is missing, so a
         * catalogue count of 6 (which selects `_many`) reaches English through the fallback
         * chain when only `_one`/`_other` are defined. Abbreviated units (нед., мес., кв., г.,
         * дн.) read grammatically for every form, so `_few`/`_many` reuse the `_other` text.
         */
        last: {
          week_one: 'Прошлая неделя',
          week_few: 'Последние {{count}} нед.',
          week_many: 'Последние {{count}} нед.',
          week_other: 'Последние {{count}} нед.',
          month_one: 'Прошлый месяц',
          month_few: 'Последние {{count}} мес.',
          month_many: 'Последние {{count}} мес.',
          month_other: 'Последние {{count}} мес.',
          quarter_one: 'Прошлый квартал',
          quarter_few: 'Последние {{count}} кв.',
          quarter_many: 'Последние {{count}} кв.',
          quarter_other: 'Последние {{count}} кв.',
          year_one: 'Прошлый год',
          year_few: 'Последние {{count}} г.',
          year_many: 'Последние {{count}} г.',
          year_other: 'Последние {{count}} г.',
          day_few: 'Последние {{count}} дн.',
          day_many: 'Последние {{count}} дн.',
          day_other: 'Последние {{count}} дн.',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Следующая неделя',
          week_few: 'Следующие {{count}} нед.',
          week_many: 'Следующие {{count}} нед.',
          week_other: 'Следующие {{count}} нед.',
          month_one: 'Следующий месяц',
          month_few: 'Следующие {{count}} мес.',
          month_many: 'Следующие {{count}} мес.',
          month_other: 'Следующие {{count}} мес.',
          quarter_one: 'Следующий квартал',
          quarter_few: 'Следующие {{count}} кв.',
          quarter_many: 'Следующие {{count}} кв.',
          quarter_other: 'Следующие {{count}} кв.',
          year_one: 'Следующий год',
          year_few: 'Следующие {{count}} г.',
          year_many: 'Следующие {{count}} г.',
          year_other: 'Следующие {{count}} г.',
          day_few: 'Следующие {{count}} дн.',
          day_many: 'Следующие {{count}} дн.',
          day_other: 'Следующие {{count}} дн.',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Эта и прошлая неделя',
          month: 'Этот и прошлый месяц',
          quarter: 'Этот и прошлый квартал',
          year: 'Этот и прошлый год',
        },
        thisAndNext: {
          week: 'Эта и следующая неделя',
          month: 'Этот и следующий месяц',
          quarter: 'Этот и следующий квартал',
          year: 'Этот и следующий год',
        },
      },
    },
    calendar: {
      selectDates: 'Выберите даты',
      multipleDaysHint: 'Можно выбрать несколько дней',
      formatError: 'Используйте формат {{- format}}',
      nonexistent: 'Такой даты не существует',
      chooseDate: 'Выбор даты',
      chooseDates: 'Выбор дат',
      previousMonth: 'Предыдущий месяц',
      nextMonth: 'Следующий месяц',
      previousYear: 'Предыдущий год',
      nextYear: 'Следующий год',
      openCalendar: 'Открыть календарь',
      clearDate: 'Очистить дату',
    },
  },
  unsupportedFilterMessage: 'Неподдерживаемый фильтр (применен к запросу данных)',
  unsupportedFilter: 'Неподдерживаемый фильтр {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Очистить выделение',
    selectMenuItem: 'Выбрать',
    unselectMenuItem: 'Отменить выбор',
  },
  customFilterTileMessage: 'отфильтровано пользовательским фильтром',
  filterRelations: {
    and: 'И',
    or: 'ИЛИ',
    andOrFormulaApplied: 'Применена формула И/ИЛИ',
  },
  drilldown: {
    drillMenuItem: 'Детализация',
    breadcrumbsAllSuffix: 'Все',
    breadcrumbsPrev: 'Назад',
    breadcrumbsNext: 'Следующий',
    popover: {
      members: 'Участники',
      table: 'Таблица',
      column: 'Столбец',
    },
  },
  widgetHeader: {
    addTitle: 'Добавить название',
    info: {
      details: 'Сведения о виджете',
      tooltip: 'Нажмите, чтобы просмотреть полные детали',
    },
    chartTableToggle: {
      switchToTable: 'Переключить на таблицу',
      switchToChart: 'Переключить на диаграмму',
    },
    menu: {
      deleteWidget: 'Удалить виджет',
      duplicateWidget: 'Дублировать виджет',
      renameWidget: 'Переименовать виджет',
      distributeEqualWidth: 'Распределить равномерно в этой строке',
      download: 'Загрузить',
      csvFile: 'Файл CSV',
      excelFile: 'Файл Excel',
      repeatRowsRecommended: 'Повторять строки (Рекомендуется)',
      mergeRows: 'Объединить строки',
    },
  },
  customWidgets: {
    registerPrompt:
      'Неизвестный тип пользовательского виджета: {{customWidgetType}}. Пожалуйста, зарегистрируйте этот пользовательский виджет.',
  },
  narrativeWidget: {
    generate: 'Создать нарратив',
    regenerate: 'Создать заново',
    retry: 'Повторить создание',
    disclaimer: 'Контент создан с помощью ИИ, поэтому возможны ошибки.',
    updatedAt: 'Обновлено {{timestamp}}',
    copy: 'Копировать в буфер обмена',
    copied: 'Скопировано',
    creditsUsed: 'Использовано {{usagePercentage}}% кредитов ИИ.',
    aiContextHint: 'Для лучшей работы<br/>добавьте <strong>Контекст ИИ</strong>',
    noDataTitle: 'Нет доступных данных панели',
    noDataDescription: 'Когда данные панели станут доступны, вы сможете создать нарратив.',
    failedTitle: 'Не удалось создать нарратив',
    failedDescription:
      'Повторите попытку позже. Если проблема не исчезнет, обратитесь к администратору.',
    widgetUnavailable: 'Виджет больше недоступен.',
  },
  ai: {
    analyticsChatbot: 'Аналитический чат-бот',
    dataTopics: 'Темы данных',
    chatbotDescription:
      'Аналитический чат-бот предназначен для помощи во взаимодействии с данными с использованием естественного языка.',
    topicSelectPrompt: 'Выберите тему, которую вы хотели бы изучить:',
    preview: 'Предварительный просмотр',
    clearHistoryPrompt: 'Вы хотите очистить этот чат?',
    config: {
      inputPromptText: 'Задайте вопрос или введите "/" для идей',
      welcomeText:
        'Добро пожаловать в Аналитический помощник! Я могу помочь вам изучить и получить информацию из ваших данных.',
      suggestionsWelcomeText: 'Некоторые вопросы, которые у вас могут возникнуть:',
    },
    buttons: {
      insights: 'Информация',
      correctResponse: 'Правильный ответ',
      incorrectResponse: 'Неправильный ответ',
      clearChat: 'Очистить чат',
      refresh: 'Обновить',
      readMore: 'Показать больше',
      collapse: 'Свернуть',
      yes: 'Да',
      no: 'Нет',
      seeMore: 'Смотреть больше',
      generateNarrative: 'Создать нарратив ИИ',
      hideNarrative: 'Скрыть нарратив ИИ',
    },
    disclaimer: {
      poweredByAi: 'Контент создан с помощью ИИ, поэтому возможны сюрпризы и ошибки.',
      rateRequest: 'Пожалуйста, оцените ответы, чтобы мы могли улучшиться!',
    },
    errors: {
      chatUnavailable: 'Чат недоступен. Пожалуйста, попробуйте позже.',
      fetchHistory:
        'Что-то пошло не так, и мы не смогли получить ветку чата. Давайте начнем заново!',
      recommendationsNotAvailable:
        'Рекомендации сейчас недоступны. Попробуйте еще раз через несколько минут.',
      insightsNotAvailable: 'Нет доступной информации.',
      VectorDBEmptyResponseError:
        'Конфигурация ИИ еще не готова, подождите несколько минут и попробуйте снова.',
      LlmBadConfigurationError:
        'Конфигурация LLM неверна. Обратитесь к администратору, чтобы обновить конфигурацию провайдера LLM.',
      ChartTypeUnsupportedError: 'Запрошенный тип графика не поддерживается.',
      BlockedByLlmContentFiltering:
        'Этот вопрос заблокирован нашей политикой управления контентом. Пожалуйста, попробуйте задать другой вопрос.',
      LlmContextLengthExceedsLimitError:
        'Похоже, вы достигли лимита длины сообщения, пожалуйста, очистите этот разговор.',
      UserPromptExeedsLimitError:
        'Запрос превышает лимит. Переформулируйте свой вопрос и используйте более короткий запрос.',
      unexpectedChatResponse:
        'Упс, что-то пошло не так. Пожалуйста, попробуйте позже или попробуйте задать другой вопрос.',
      unexpected: 'Упс, что-то пошло не так. Пожалуйста, попробуйте позже.',
      unknownResponse: 'Получен неизвестный responseType, необработанный ответ=',
      invalidInput: 'Недопустимый ввод',
      noAvailableDataTopics: 'Ни одна из предоставленных моделей данных или перспектив недоступна',
      failedToFetchCreditBalance: 'Не удалось получить баланс кредитов',
    },
    quota: {
      exceededErrorTitle: 'Ответы ИИ в настоящее время недоступны.',
      exceededErrorDescription:
        'Вы достигли месячной квоты ИИ вашей компании. Квота будет автоматически обновлена в следующем месячном цикле использования.',
      warningDescription: 'Вы использовали {{usagePercentage}}% месячной квоты ИИ вашей компании.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Годы в {{columnName}}',
      quarters: 'Кварталы в {{columnName}}',
      months: 'Месяцы в {{columnName}}',
      weeks: 'Недели в {{columnName}}',
      days: 'Дни в {{columnName}}',
      hours: 'Часы в {{columnName}}',
      minutes: 'Минуты в {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Применить',
      cancel: 'Отмена',
      selectAll: 'Выбрать все',
      clearAll: 'Очистить все',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Отображаются не все значения. Прокрутите список вниз, чтобы загрузить остальные значения. Вы также можете использовать условие "Не является" ниже, чтобы исключить определенные значения.',
    },
    labels: {
      includeAll: 'Включить все (фильтр не применен)',
      allowMultiSelection: 'Разрешить множественный выбор для списков',
      from: 'С',
      to: 'По',
      includeCurrent: 'Включая текущий',
      rankedBy: 'Ранжировано по',
      selectField: 'Выберите поле',
    },
    placeholders: {
      selectFromList: 'Выбрать из списка',
      enterEntry: 'Введите запись...',
      enterValue: 'Введите значение...',
      select: 'Выбрать',
    },
    conditions: {
      exclude: 'Не является',
      contains: 'Содержит',
      notContain: 'Не содержит',
      startsWith: 'Начинается с',
      notStartsWith: 'Не начинается с',
      endsWith: 'Заканчивается на',
      notEndsWith: 'Не заканчивается на',
      equals: 'Равно',
      notEquals: 'Не равно',
      isEmpty: 'Пусто',
      isNotEmpty: 'Не пусто',
      lessThan: 'Меньше',
      lessThanOrEqual: 'Равно или меньше',
      greaterThan: 'Больше',
      greaterThanOrEqual: 'Равно или больше',
      isWithin: 'В пределах',
      between: 'Между',
      top: 'Топ',
      bottom: 'Последние',
    },
    validationErrors: {
      invalidNumber: 'Только числа',
      invalidNumericRange: '"По" должно быть больше, чем "С"',
    },
    datetimeLevels: {
      year: 'Год',
      /** CLDR ru: one (1, 21, 31…), few (2–4, 22–24…), many (0, 5–20, 25–30…). */
      year_one: 'Год',
      year_few: 'Года',
      year_many: 'Лет',
      year_other: 'Лет',
      quarter: 'Квартал',
      quarter_one: 'Квартал',
      quarter_few: 'Квартала',
      quarter_many: 'Кварталов',
      quarter_other: 'Кварталов',
      month: 'Месяц',
      month_one: 'Месяц',
      month_few: 'Месяца',
      month_many: 'Месяцев',
      month_other: 'Месяцев',
      week: 'Неделя',
      week_one: 'Неделя',
      week_few: 'Недели',
      week_many: 'Недель',
      week_other: 'Недель',
      day: 'День',
      day_one: 'День',
      day_few: 'Дня',
      day_many: 'Дней',
      day_other: 'Дней',
      aggrigatedHour: 'Час (агрегировано)',
      aggrigatedMinutesRoundTo15: '15 мин (агрегировано)',
    },
    relativeTypes: {
      last: 'Последний',
      this: 'Этот',
      next: 'Следующий',
    },
    datetimePositions: {
      before: 'До',
      after: 'После',
    },
    description: {
      selectedCount_one: 'Выбрано: {{count}}',
      selectedCount_few: 'Выбрано: {{count}}',
      selectedCount_many: 'Выбрано: {{count}}',
      selectedCount_other: 'Выбрано: {{count}}',
      accordingToCondition: 'В соответствии с условием',
      range: 'От {{from}} до {{to}}',
      showing: 'Показано:',
    },
  },
  dataBrowser: {
    addFilter: 'Добавить фильтр',
    selectField: 'Выбрать поле',
    configureFilter: 'Настроить фильтр',
    noResults: 'Нет результатов',
    searchPlaceholder: 'Поиск',
    more: 'Ещё...',
    filter: 'Фильтр',
    addMeasure: 'Добавить показатель',
    formula: 'Формула',
  },
  pivotTable: {
    grandTotal: 'Общий итог',
    subTotal: 'Итого {{value}}',
    limits: {
      baseNote:
        'Итоги могут относиться к полным данным, если они установлены владельцем панели. Если доступно, вы можете использовать фильтры для отображения меньшего количества строк и столбцов.',
      rowsLimit: 'Сводная таблица ограничена {{recordsCount}} записями',
      columnsLimit: 'Сводная таблица ограничена {{columnsCount}} столбцами',
      columnsAndRowsLimit:
        'Сводная таблица ограничена {{recordsCount}} записями и {{columnsCount}} столбцами',
    },
    headerFilter: {
      openFilter: 'Фильтровать {{field}}',
      openFilteredFilter: 'Фильтровать {{field}}, отфильтровано',
      lockedNote: 'Заблокировано владельцем панели',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Отменить',
      redo: 'Повторить',
      cancel: 'Отмена',
      apply: 'Применить',
      editLayout: 'Редактировать макет',
      viewMode: 'Переключиться в режим просмотра',
      showFilters: 'Показать фильтры',
      hideFilters: 'Скрыть фильтры',
      columns: 'Столбцы',
      column: 'Столбец',
    },
    filtersPanel: {
      updateOnEveryChange: 'Обновлять при каждом изменении',
    },
    updateBall: {
      caption: 'ОБНОВИТЬ',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Перейти к',
    jumpableTooltip: 'Этот виджет можно перейти',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Первый месяц',
      lastMonth: 'Последний месяц',
      previousMonth: 'Предыдущий месяц',
      nextMonth: 'Следующий месяц',
      previousGroup: 'Предыдущая группа',
      nextGroup: 'Следующая группа',
    },
  },
  filterTile: {
    menu: {
      lock: 'Блокировать',
      unlock: 'Разблокировать',
      lockGroup: 'Блокировать группу',
      unlockGroup: 'Разблокировать группу',
    },
    toggleSwitch: 'Включить/отключить фильтр',
    linkedToWidget: {
      label: 'Связано с виджетом фильтра',
      tooltip:
        'Этот фильтр нельзя изменить на панели фильтров. Изменяйте значения непосредственно на панели.',
      infoAriaLabel: 'Сведения о связи с виджетом фильтра',
    },
    convertToWidget: {
      menuItem: 'Добавить на панель',
      dialog: {
        title: 'Добавить на панель',
        confirm: 'Добавить',
        question: 'Всё равно добавить его?',
        stem: 'Виджет фильтра с такими же настройками настроить невозможно. При добавлении этого фильтра на панель:',
        single: {
          makeRegular:
            'Виджет фильтра с такими же настройками настроить невозможно. При добавлении этого фильтра на панель он будет преобразован в обычный фильтр.',
          includeAll:
            'Виджет фильтра с такими же настройками настроить невозможно. При добавлении этого фильтра на панель он будет преобразован в фильтр «Включить все».',
        },
        changes: {
          makeRegular: 'он будет преобразован в обычный фильтр',
          includeAll: 'он будет преобразован в фильтр «Включить все»',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Диаграмма показателя',
    },
    visualization: {
      label: 'Визуализация данных',
    },
    pivotTable: {
      label: 'Сводная таблица',
    },
    table: {
      label: 'Таблица данных',
      totalRows: 'Всего строк: {{formattedCount}}',
      rowsRange: 'Строки {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Диаграмма Sankey содержит {{stageCount}} этапов; больше {{softLimit}} часто делает диаграмму нечитаемой. Уменьшите число столбцов категории или ужесточите фильтры.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'к прошлому году',
      vsPriorQuarter: 'к прошлому кварталу',
      vsPriorMonth: 'к прошлому месяцу',
      vsPriorWeek: 'к прошлой неделе',
      vsPriorDay: 'к прошлому дню',
      vsPriorPeriod: 'к прошлому периоду',
      vsBaseline: 'по сравнению с {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} от цели ({{goalValue}})',
      toGo: 'осталось {{value}}',
    },
    percentFormat: '{{sign}}{{value}}\u00A0%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: 'Выбрано: {{count}}',
      latestOfSelected: '{{period}} · последний из {{count}}',
    },
  },
  loadingOverlay: {
    label: 'Загрузка содержимого',
  },
  queryDefinition: {
    showMorePills: 'Показать ещё {{count}}',
    showLess: 'Показать меньше',
    connectorBy: 'по',
    connectorWhere: 'где',
    tooltipType: 'Тип',
    tooltipColumn: 'Столбец',
    tooltipFormula: 'Формула',
    filterPill: {
      customFilter: 'пользовательский фильтр',
      empty: 'пусто',
      notEmpty: 'не пусто',
      not: 'не {{value}}',
      and: 'и',
      or: 'или',
      moreValues: '{{values}} +{{count}} ещё',
      range: '{{from}} – {{to}}',
      fromToLatest: '{{from}} – самая поздняя дата',
      earliestTo: 'самая ранняя дата – {{to}}',
      dependentOn: 'зависит от {{parents}}',
      dependentFilter: 'зависимый фильтр',
      text: {
        contains: 'содержит {{value}}',
        startsWith: 'начинается с {{value}}',
        endsWith: 'заканчивается на {{value}}',
        doesntEqual: 'не равно {{value}}',
        doesntStartWith: 'не начинается с {{value}}',
        doesntContain: 'не содержит {{value}}',
        doesntEndWith: 'не заканчивается на {{value}}',
        like: 'похоже на {{value}}',
      },
      ranking: {
        top: 'Топ {{count}}',
        bottom: 'Последние {{count}}',
        by: '{{rank}} по {{measure}}',
      },
      relative: {
        last: 'последние {{count}} {{unit}}',
        next: 'следующие {{count}} {{unit}}',
        lastTo: 'последние {{count}} {{unit}} до {{date}}',
        nextFrom: 'следующие {{count}} {{unit}} с {{date}}',
        includingCurrent: '{{period}}, включая текущий',
        withOffset: '{{period}}, смещение {{offset}}',
        today: 'сегодня',
        thisWeek: 'эта неделя',
        thisMonth: 'этот месяц',
        thisQuarter: 'этот квартал',
        thisYear: 'этот год',
      },
      units: {
        year_one: 'год',
        year_few: 'года',
        year_many: 'лет',
        year_other: 'года',
        quarter_one: 'квартал',
        quarter_few: 'квартала',
        quarter_many: 'кварталов',
        quarter_other: 'квартала',
        month_one: 'месяц',
        month_few: 'месяца',
        month_many: 'месяцев',
        month_other: 'месяца',
        week_one: 'неделя',
        week_few: 'недели',
        week_many: 'недель',
        week_other: 'недели',
        day_one: 'день',
        day_few: 'дня',
        day_many: 'дней',
        day_other: 'дня',
        hour_one: 'час',
        hour_few: 'часа',
        hour_many: 'часов',
        hour_other: 'часа',
        minute_one: 'минута',
        minute_few: 'минуты',
        minute_many: 'минут',
        minute_other: 'минуты',
      },
    },
  },
  measures: {
    countShort: 'Кол-во {{level}}',
    countDistinct: 'Подсчет уникальных',
    count: 'Подсчет всех',
    average: 'Среднее',
    sum: 'Сумма',
    min: 'Минимум',
    max: 'Максимум',
    stdev: 'Стандартное отклонение',
    median: 'Медиана',
    variance: 'Дисперсия',
  },
  browser: {
    searchPlaceholder: 'Поиск',
    searchAriaLabel: 'Поиск',
    clearSearch: 'Очистить поиск',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Ничего не найдено по запросу «{{query}}»',
    noItems: 'Нет элементов для отображения',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Нет элементов, подходящих под эти фильтры',
    clearFilters: 'Сбросить фильтры',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Поиск: {{filter}}',
      searchPlaceholder: 'Поиск',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Ничего не найдено',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Сбросить фильтр «{{filter}}»',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Сортировка',
    },
    nothingSelected: 'Ничего не выбрано',
    selectedCount_one: 'Выбран {{count}} элемент',
    selectedCount_few: 'Выбрано {{count}} элемента',
    selectedCount_many: 'Выбрано {{count}} элементов',
    selectedCount_other: 'Выбрано {{count}} элемента',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Выбрать элемент',
    clearSelection: 'Снять выделение',
    confirmButton: 'Выбрать',
    cancelButton: 'Отмена',
    list: {
      nameColumn: 'Название',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Выбрать все на этой странице',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'по возрастанию',
      sortedDescending: 'по убыванию',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Изменить ширину столбца «{{column}}»',
    },
    view: {
      label: 'Вид',
      grid: 'В виде сетки',
      list: 'В виде списка',
    },
    pager: {
      label: 'Страницы',
      rowsPerPage: 'Строк на странице:',
      previous: 'Назад',
      next: 'Далее',
      /** Name of a page number button. */
      goToPage: 'Страница {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} из {{count}} элемента',
      range_few: '{{from}}–{{to}} из {{count}} элементов',
      range_many: '{{from}}–{{to}} из {{count}} элементов',
      range_other: '{{from}}–{{to}} из {{count}} элемента',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Нет виджетов для отображения',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Нет виджетов, подходящих под эти фильтры',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Источник данных',
        dashboard: 'Панель',
        widgetType: 'Тип виджета',
        chartType: 'Тип диаграммы',
        owner: 'Автор',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Недавние',
        lastModified: 'Последнее изменение',
        name: 'Название',
        dashboard: 'Панель',
        author: 'Автор',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Диаграмма',
        pivot: 'Сводная таблица',
        text: 'Текст',
        filter: 'Фильтр',
        narrative: 'Повествование',
        custom: 'Пользовательский',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'С областями',
        areamap: 'Карта областей',
        arearange: 'Диапазон с областями',
        bar: 'Линейчатая',
        boxplot: 'Ящик с усами',
        calendarHeatmap: 'Календарная тепловая карта',
        column: 'Гистограмма',
        funnel: 'Воронка',
        indicator: 'Индикатор',
        kpi: 'KPI',
        line: 'График',
        pie: 'Круговая',
        polar: 'Полярная',
        sankey: 'Санкей',
        scatter: 'Точечная',
        scattermap: 'Точечная карта',
        streamgraph: 'Потоковая',
        sunburst: 'Солнечные лучи',
        table: 'Таблица',
        treemap: 'Древовидная карта',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} из {{count}} виджета',
      pageRange_few: '{{from}}–{{to}} из {{count}} виджетов',
      pageRange_many: '{{from}}–{{to}} из {{count}} виджетов',
      pageRange_other: '{{from}}–{{to}} из {{count}} виджета',
      selectedCount_one: 'Выбран {{count}} виджет',
      selectedCount_few: 'Выбрано {{count}} виджета',
      selectedCount_many: 'Выбрано {{count}} виджетов',
      selectedCount_other: 'Выбрано {{count}} виджета',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Измерения',
        measures: 'Меры',
        dashboard: 'Панель',
        dataSource: 'Источник данных',
        author: 'Автор',
        lastModified: 'Изменён',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# уникальных',
    count: 'Кол-во',
    sum: 'Итого',
    average: 'Среднее',
    min: 'Минимум',
    max: 'Максимум',
    median: 'Медиана',
    variance: 'Дисперсия',
    stdev: 'Стандартное отклонение',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Статистические',
        text: 'Текст',
        math: 'Математика',
        datetime: 'Дата и время',
        other: 'Прочее',
      },
      args: {
        rExpression: 'выражение R',
        aggregation: 'агрегат',
        condition: 'условие',
        continuous: 'непрерывное',
        cumulative: 'нарастающим итогом',
        dateField: 'поле даты',
        decimalPlaces: 'десятичные знаки',
        degreesOfFreedom: 'степени свободы',
        divisor: 'делитель',
        endDate: 'дата окончания',
        expression: 'выражение',
        field: 'поле',
        groupByField: 'группировать по полю',
        high: 'верхняя граница',
        lambda: 'лямбда',
        length: 'длина',
        low: 'нижняя граница',
        mean: 'среднее',
        newString: 'новая строка',
        numberOfDays: 'количество дней',
        numberOfHours: 'количество часов',
        numberOfMinutes: 'количество минут',
        numberOfMonths: 'количество месяцев',
        numberOfPeriods: 'количество периодов',
        numberOfQuarters: 'количество кварталов',
        numberOfSeconds: 'количество секунд',
        numberOfYears: 'количество лет',
        numericField: 'числовое поле',
        oldString: 'старая строка',
        ordering: 'порядок',
        power: 'степень',
        rankType: 'тип рейтинга',
        recycle: 'повторное использование',
        result: 'результат',
        standardDeviation: 'стандартное отклонение',
        startDate: 'дата начала',
        startPosition: 'начальная позиция',
        text: 'текст',
        valueIfFalse: 'значение если ложь',
        valueIfTrue: 'значение если истина',
      },
      AVG: {
        name: 'Среднее',
        description: 'Вычисляет среднее данных значений.',
        forms: {
          '1': 'Возвращает среднее значений агрегата всех агрегированных членов поля «группировать по полю».',
        },
      },
      CONTRIBUTION: {
        name: 'Вклад',
        description: 'Рассчитывает процент от общего итога.',
      },
      CORREL: {
        name: 'Корреляция',
        description: 'Возвращает коэффициент корреляции двух числовых полей.',
        forms: {
          '1': 'Возвращает коэффициент корреляции двух числовых полей, сгруппированных по другому полю.',
        },
      },
      COUNT: {
        name: 'Количество',
        description: 'Подсчитывает количество уникальных значений в рамках заданных значений.',
        forms: {
          '1': 'Возвращает количество уникальных значений агрегата всех агрегированных членов поля «группировать по полю».',
        },
      },
      DUPCOUNT: {
        name: 'Подсчет всех',
        description:
          'Возвращает фактическое количество элементов указанного списка, включающего дубликаты.',
      },
      COVARP: {
        name: 'Ковариация (совокупность)',
        description: 'Возвращает ковариацию совокупности числового поля A и числового поля B.',
        forms: {
          '1': 'Возвращает ковариацию совокупности двух агрегатов, сгруппированных по полю «группировать по полю».',
        },
      },
      COVAR: {
        name: 'Ковариация (образец)',
        description: 'Возвращает образец ковариации числового поля A и числового поля B.',
        forms: {
          '1': 'Возвращает образец ковариации двух представленных агрегатов, сгруппированных по полю «группировать по полю».',
        },
      },
      EXPONDIST: {
        name: 'Экспоненциальное распределение',
        description:
          'Возвращает экспоненциальное распределение для данного значения и лямбду для параметра указанного распределения. Нарастающим итогом: TRUE = кумулятивная функция распределения, FALSE = функция плотности вероятности.',
      },
      INTERCEPT: {
        name: 'Отрезок',
        description:
          'Возвращает отрезок прямой регрессии посредством указанных числовых рядов значений по осям x и y.',
      },
      LARGEST: {
        name: 'Самый крупный',
        description: 'Возвращает k-е наибольшее значение в поле.',
      },
      MAX: {
        name: 'Максимум',
        description: 'Возвращает максимальное значение среди заданных значений.',
        forms: {
          '1': 'Возвращает самую позднюю дату среди заданных дат.',
          '2': 'Возвращает максимальное значение агрегата всех агрегированных членов поля «группировать по полю».',
        },
      },
      MEDIAN: {
        name: 'Медиана',
        description: 'Вычисляет медиану указанных значений.',
      },
      MIN: {
        name: 'Минимум',
        description: 'Возвращает минимальное значение среди заданных значений.',
        forms: {
          '1': 'Возвращает самую раннюю дату среди заданных дат.',
          '2': 'Возвращает минимальное значение агрегата всех агрегированных членов поля «группировать по полю».',
        },
      },
      MODE: {
        name: 'Мода',
        description: 'Возвращает наиболее часто встречающееся значение в поле.',
      },
      NORMDIST: {
        name: 'Нормальное распределение',
        description:
          'Возвращает нормальное распределение для данного значения, указанного среднего распределения и стандартного отклонения. Нарастающим итогом: TRUE = кумулятивная нормальная функция распределения, FALSE = нормальная функция плотности вероятности.',
      },
      PERCENTILE: {
        name: 'Процентиль',
        description:
          'Возвращает значение k-го процентиля данного поля. k — любое число от 0 до 1 (включительно).',
        forms: {
          '1': 'Возвращает k-й процентиль значений агрегата по членам поля «группировать по полю». k — любое число от 0 до 1 (включительно).',
        },
      },
      POISSONDIST: {
        name: 'Распределение Пуассона',
        description:
          'Возвращает пуассоновское распределение для данного значения и среднее указанное распределение. Нарастающим итогом: TRUE = кумулятивная функция распределения, FALSE = массовая функция вероятности.',
      },
      QUARTILE: {
        name: 'Квартиль',
        description:
          'Возвращает k-й квартиль для данного поля.\nk = 0 возвращает минимальное значение.\nk = 1 возвращает первый квартиль (25-й процентиль).\nk = 2 возвращает значение медианы (50-й процентиль).\nk = 3 возвращает третий квартиль (75-й процентиль).\nk = 4 возвращает максимальное значение.',
        forms: {
          '1': 'Возвращает k-й квартиль данного числового выражения для каждого члена поля «группировать по полю».',
        },
      },
      RANK: {
        name: 'Рейтинг',
        description:
          'Возвращает ранг значения в списке значений.\n"ASC/DESC" — необязательно. По умолчанию сортировка выполняется по возрастанию.\n"тип рейтинга" — необязательно. По умолчанию используется стандартное соревновательное ранжирование (ранжирование "1224"). Также поддерживаются модифицированное соревновательное ранжирование (ранжирование "1334"), плотное ранжирование (ранжирование "1223") и порядковое ранжирование (ранжирование "1234").',
        forms: {
          '1': 'Возвращает ранг значения в списке значений.\n"ASC/DESC" — необязательно. По умолчанию сортировка выполняется по возрастанию.\n"тип рейтинга" — необязательно. По умолчанию используется стандартное соревновательное ранжирование (ранжирование "1224"). Также поддерживаются модифицированное соревновательное ранжирование (ранжирование "1334"), плотное ранжирование (ранжирование "1223") и порядковое ранжирование (ранжирование "1234").\n«группировать по полю 1», «группировать по полю 2», … — поля, по которым ранжирование разбивается на группы; каждое из них также должно быть измерением виджета.',
        },
      },
      SKEWP: {
        name: 'Асимметрия (совокупность)',
        description:
          'Возвращает асимметрию распределения данного значения в совокупности. С полем «группировать по полю» — асимметрию распределения агрегата по его членам.',
        forms: {
          '1': 'Возвращает асимметрию распределения значений агрегата по членам поля «группировать по полю» в совокупности.',
        },
      },
      SKEW: {
        name: 'Асимметрия (образец)',
        description:
          'Возвращает асимметрию распределения данного значения (образец). С полем «группировать по полю» — асимметрию распределения агрегата по его членам.',
        forms: {
          '1': 'Возвращает асимметрию распределения значений агрегата по членам поля «группировать по полю».',
        },
      },
      SLOPE: {
        name: 'Наклон',
        description:
          'Возвращает наклон усредняющей прямой через предоставленную серию значений x и y.\nПримечание: типы данных даты и времени не поддерживаются. Преобразуйте эти типы в пользовательские числовые поля.',
      },
      STDEVP: {
        name: 'Стандартное отклонение (совокупность)',
        description: 'Возвращает стандартное отклонение указанных значений (совокупность).',
      },
      STDEV: {
        name: 'Стандартное отклонение (образец)',
        description: 'Возвращает стандартное отклонение указанных значений (образец).',
      },
      TDIST: {
        name: 'Т-распределение',
        description:
          'Возвращает T-распределение для данного значения и указанное количество степеней свободы (должно быть ≥ 1). Нарастающим итогом: TRUE = кумулятивная функция распределения, FALSE = функция плотности вероятности.',
      },
      VARP: {
        name: 'Дисперсия (совокупность)',
        description: 'Возвращает дисперсию указанных значений (совокупность).',
      },
      VAR: {
        name: 'Дисперсия (образец)',
        description: 'Возвращает дисперсию указанных значений (образец).',
      },
      CONCAT: {
        name: 'Объединить',
        description: 'Объединяет два или более отдельных выражения в одно общее выражение.',
      },
      CONTAINS: {
        name: 'Содержит',
        description:
          'Возвращает true, если выражение содержит текст. Можно использовать только как условие в IF или CASE WHEN.',
      },
      ENDSWITH: {
        name: 'Заканчивается на',
        description:
          'Возвращает true, если выражение заканчивается на текст. Можно использовать только как условие в IF или CASE WHEN.',
      },
      LEFT: {
        name: 'Левые символы',
        description: 'Возвращает «длина» крайних левых символов выражения.',
      },
      LENGTH: {
        name: 'Длина',
        description: 'Возвращает длину выражения.',
      },
      LIKE: {
        name: 'Соответствует шаблону',
        description:
          'Возвращает true, если выражение соответствует шаблону в тексте. Используйте % для любого количества символов и _ для одного символа. Можно использовать только как условие в IF или CASE WHEN.',
      },
      REPLACEALL: {
        name: 'Заменить все',
        description:
          'Возвращает выражение, в котором все вхождения старой строки заменены на новую строку.',
      },
      RIGHT: {
        name: 'Правые символы',
        description: 'Возвращает «длина» крайних правых символов выражения.',
      },
      STARTSWITH: {
        name: 'Начинается с',
        description:
          'Возвращает true, если выражение начинается с текста. Можно использовать только как условие в IF или CASE WHEN.',
      },
      SUBSTRING: {
        name: 'Подстрока',
        description:
          'Возвращает символы выражения, начиная с начальной позиции. Если длина не указана, возвращаются все символы до конца. Первый символ находится в позиции 1.',
      },
      TOSTRING: {
        name: 'Преобразовать в строку',
        description:
          'Приводит входное значение к строковому формату. Текстовые поля возвращаются без изменений.',
      },
      ABS: {
        name: 'Абсолютное значение',
        description: 'Возвращает абсолютную величину заданного значения.',
      },
      ACOS: {
        name: 'Арккосинус',
        description:
          'Возвращает угол, в радианах, косинус которого равен заданному числовому выражению. Также называется арккосинусом.',
        note: 'ACOS принимает только значения от -1 до 1, поэтому в примере используется отношение расходов к выручке, а не сумма.',
      },
      ASIN: {
        name: 'Арксинус',
        description:
          'Возвращает угол, в радианах, синус которого равен заданному числовому выражению. Также называется арксинусом.',
        note: 'ASIN принимает только значения от -1 до 1, поэтому в примере используется отношение расходов к выручке, а не сумма.',
      },
      ATAN: {
        name: 'Арктангенс',
        description:
          'Возвращает угол, в радианах, тангенс которого равен заданному числовому выражению. Также называется арктангенсом.',
      },
      CEILING: {
        name: 'Верхний предел',
        description: 'Возвращает число, округленное вверх до ближайшего числа, кратного "1".',
      },
      COS: {
        name: 'Косинус',
        description: 'Возвращает тригонометрический косинус данного угла (в радианах).',
      },
      COSH: {
        name: 'Гиперболический косинус',
        description: 'Возвращает гиперболический косинус заданного значения.',
      },
      COT: {
        name: 'Котангенс',
        description: 'Возвращает тригонометрический котангенс данного угла (в радианах).',
      },
      EXP: {
        name: 'Экспоненциальная',
        description: 'Возвращает значение экспоненты для заданного значения.',
      },
      FLOOR: {
        name: 'Нижний предел',
        description: 'Возвращает число, округленное вниз до ближайшего числа, кратного "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Возвращает e-логарифм заданного значения.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Возвращает десятичный логарифм заданного значения.',
      },
      MOD: {
        name: 'Mod',
        description: 'Возвращает остаток, после того как число разделено на делитель.',
      },
      POWER: {
        name: 'Степень',
        description: 'Возвращает результаты данного значения, возведенного в указанную степень.',
      },
      QUOTIENT: {
        name: 'Частное',
        description: 'Возвращает целую часть деления.',
      },
      ROUND: {
        name: 'Округление',
        description: 'Возвращает число, округленное до указанного количества десятичных знаков.',
      },
      SIN: {
        name: 'Синус',
        description: 'Возвращает тригонометрический синус данного угла (в радианах).',
      },
      SINH: {
        name: 'Гиперболический синус',
        description: 'Возвращает гиперболический синус заданного значения.',
      },
      SQRT: {
        name: 'Квадратный корень',
        description: 'Возвращает квадратный корень из данного значения.',
      },
      SUM: {
        name: 'Сумма',
        description: 'Вычисляет сумму данных значений.',
        forms: {
          '1': 'Возвращает итоговую сумму значений агрегата всех агрегированных членов поля «группировать по полю».',
        },
      },
      TAN: {
        name: 'Тангенс',
        description: 'Возвращает тригонометрический тангенс данного угла (в радианах).',
      },
      TANH: {
        name: 'Tanh',
        description: 'Возвращает гиперболический тангенс заданного значения.',
      },
      ADDDAYS: {
        name: 'Добавить дни',
        description: 'Возвращает указанные дату и время, увеличенные на количество дней.',
      },
      ADDHOURS: {
        name: 'Добавить часы',
        description: 'Возвращает указанные дату и время, увеличенные на количество часов.',
      },
      ADDMINUTES: {
        name: 'Добавить минуты',
        description: 'Возвращает указанные дату и время, увеличенные на количество минут.',
      },
      ADDMONTHS: {
        name: 'Добавить месяцы',
        description: 'Возвращает указанные дату и время, увеличенные на количество месяцев.',
      },
      ADDQUARTERS: {
        name: 'Добавить кварталы',
        description: 'Возвращает указанные дату и время, увеличенные на количество кварталов.',
      },
      ADDSECONDS: {
        name: 'Добавить секунды',
        description: 'Возвращает указанные дату и время, увеличенные на количество секунд.',
      },
      ADDYEARS: {
        name: 'Добавить годы',
        description: 'Возвращает указанные дату и время, увеличенные на количество лет.',
      },
      CURRENTDATE: {
        name: 'Текущая дата',
        description: 'Возвращает текущую дату со временем 00:00:00. Не принимает аргументов.',
      },
      DDIFF: {
        name: 'Разница в днях',
        description:
          'Возвращает разницу между датой начала и датой окончания в днях.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
        calculatedDimension: {
          description: 'Возвращает разницу между датой начала и датой окончания в днях.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Вычисляет разницу между данными этого месяца и данными предыдущего месяца. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: 'Вычисляет разницу между текущим периодом времени и предыдущим периодом.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Вычисляет разницу между данными этого квартала и данными предыдущего квартала. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Вычисляет разницу между данными этой недели и данными предыдущей недели. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          'Вычисляет разницу между данными этого года и данными предыдущего года. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      GETDAY: {
        name: 'Получить день',
        description: 'Возвращает целое число, представляющее день указанных даты и времени.',
      },
      GETHOUR: {
        name: 'Получить час',
        description: 'Возвращает целое число, представляющее час указанных даты и времени.',
      },
      GETMINUTE: {
        name: 'Получить минуту',
        description: 'Возвращает целое число, представляющее минуту указанных даты и времени.',
      },
      GETMONTH: {
        name: 'Получить месяц',
        description: 'Возвращает целое число, представляющее месяц указанных даты и времени.',
      },
      GETQUARTER: {
        name: 'Получить квартал',
        description: 'Возвращает целое число, представляющее квартал указанных даты и времени.',
      },
      GETSECOND: {
        name: 'Получить секунду',
        description: 'Возвращает целое число, представляющее секунду указанных даты и времени.',
      },
      GETYEAR: {
        name: 'Получить год',
        description: 'Возвращает целое число, представляющее год указанных даты и времени.',
      },
      GROWTH: {
        name: 'Рост',
        description:
          'Вычисляет рост с течением времени. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nНапример:\nВ этом месяце значение равно 12, в прошлом месяце оно было равно 10, рост за этот месяц составил 20% (0,2).\nВычисление: (12 - 10) / 10 = 0,2.\nВ этом году значение равно 80, в прошлом году оно было равно 100, рост за этот год составил -20% (-0,2).\nВычисление: (80 - 100) / 100 = -0,2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Вычисляет рост с прошлого месяца по текущий месяц. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Вычисляет рост с прошлого квартала по текущий квартал. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Вычисляет рост с прошлой недели по текущую неделю. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Вычисляет рост с прошлого года по текущий год. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      GROWTHRATE: {
        name: 'Коэффициент роста',
        description:
          'Вычисляет коэффициент роста с течением времени. Используемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nНапример:\nВ этом месяце значение равно 12, в прошлом месяце оно было равно 10, коэффициент роста за этот месяц составил 12/10 = 120% (1,2).\nВычисление: 12 / 10 = 1,2.\nВ этом году значение равно 80, в прошлом году оно было равно 100, рост за этот год составил 80/100 = 80% (0,8).\nВычисление: 80 / 100 = 0,8.',
      },
      HDIFF: {
        name: 'Разница в часах',
        description:
          'Возвращает разницу между датой начала и датой окончания в часах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
        calculatedDimension: {
          description: 'Возвращает разницу между датой начала и датой окончания в часах.',
        },
      },
      MNDIFF: {
        name: 'Разница в минутах',
        description:
          'Возвращает разницу между датой начала и датой окончания в минутах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
      },
      MDIFF: {
        name: 'Разница в месяцах',
        description:
          'Возвращает разницу между датой начала и датой окончания в месяцах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
        calculatedDimension: {
          description: 'Возвращает разницу между датой начала и датой окончания в месяцах.',
        },
      },
      MTDAVG: {
        name: 'Среднее с начала месяца по сегодняшний день',
        description:
          'Возвращает скользящее среднее начиная с начала месяца до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы.',
      },
      MTDSUM: {
        name: 'Сумма с начала месяца по сегодняшний день',
        description:
          'Возвращает промежуточную сумму начиная с начала месяца до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы.',
      },
      NEXT: {
        name: 'Далее',
        description:
          'Возвращает участника периода времени в поле даты, который отстоит на количество периодов вперед от текущего участника.\nЭта функция работает только как функция области действия, а не самостоятельно.\nПример возвращает значение на 2 месяца вперед от текущего участника.',
      },
      NOW: {
        name: 'Сейчас',
        description:
          'Возвращает значение текущего периода времени. Поддерживает дни, месяцы, кварталы и годы. Функция «Сейчас» получает измерение даты и его уровень и возвращает всех членов в этом измерении, соответствующих текущему времени выполнения запроса.\nПримечание. Эта функция работает только как функция области действия, а не самостоятельно.\nПример возвращает значение для текущего дня.',
      },
      PASTDAY: {
        name: 'Прошлый день',
        description: 'Вычисляет значение для прошлого (предыдущего) дня.',
        forms: {
          '1': 'Возвращает значение даты для прошлого (предыдущего) дня.',
        },
      },
      PASTMONTH: {
        name: 'Прошлый месяц',
        description:
          'Вычисляет значение для того же периода прошлого (предыдущего) месяца.\nНапример:\nЕсли вы ищете конкретный день, вы увидите значение этого же дня один месяц назад.',
        forms: {
          '1': 'Возвращает значение даты для того же периода прошлого (предыдущего) месяца.',
        },
      },
      PASTQUARTER: {
        name: 'Прошлый квартал',
        description:
          'Вычисляет значение для того же периода прошлого (предыдущего) квартала.\nНапример:\nЕсли вы ищете конкретный день, вы увидите значение этого же дня один квартал назад.\nЕсли вы ищете конкретный месяц, вы увидите значение этого же месяца один квартал назад.',
        forms: {
          '1': 'Возвращает значение даты для того же периода прошлого (предыдущего) квартала.',
        },
      },
      PASTWEEK: {
        name: 'Прошлая неделя',
        description: 'Вычисляет значение для того же периода прошлой (предыдущей) недели.',
        forms: {
          '1': 'Возвращает значение даты для того же периода прошлой (предыдущей) недели.',
        },
      },
      PASTYEAR: {
        name: 'Прошлый год',
        description:
          'Вычисляет значение для того же периода прошлого (предыдущего) года.\nНапример:\nЕсли вы ищете конкретный день, вы увидите значение этого же дня один год назад.\nЕсли вы ищете конкретный месяц, вы увидите значение этого же месяца один год назад.',
        forms: {
          '1': 'Возвращает значение даты для того же периода прошлого (предыдущего) года.',
        },
      },
      PREV: {
        name: 'Назад',
        description:
          'Возвращает участника периода времени в поле даты, который отстоит на количество периодов назад от текущего участника. Эта функция работает только как функция области действия, а не самостоятельно.\nПример возвращает значение 2 месяца назад.',
      },
      QDIFF: {
        name: 'Разница в кварталах',
        description:
          'Возвращает разницу между датой начала и датой окончания в кварталах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
      },
      QTDAVG: {
        name: 'Среднее с начала квартала по сегодняшний день',
        description:
          'Возвращает скользящее среднее начиная с начала квартала до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы.',
      },
      QTDSUM: {
        name: 'Сумма с начала квартала по сегодняшний день',
        description:
          'Возвращает промежуточную сумму начиная с начала квартала до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы.',
      },
      SDIFF: {
        name: 'Разница в секундах',
        description:
          'Возвращает разницу между датой начала и датой окончания в секундах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
      },
      TODATETIME: {
        name: 'Преобразовать в дату и время',
        description:
          'Преобразует текстовое значение в дату и время.\nДопустимые форматы:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nЕсли время не указано, устанавливается значение 00:00:00.',
      },
      WTDAVG: {
        name: 'Среднее с начала недели по сегодняшний день',
        description:
          'Возвращает скользящее среднее начиная с начала недели до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы, кварталы или месяцы.',
      },
      WTDSUM: {
        name: 'Сумма с начала недели по сегодняшний день',
        description:
          'Возвращает промежуточную сумму начиная с начала недели до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.\nВозвращает 0, если активное разрешение времени — годы, кварталы или месяцы.',
      },
      YDIFF: {
        name: 'Разница в годах',
        description:
          'Возвращает разницу между датой начала и датой окончания в годах.\nПри использовании в мере оберните функцию в агрегат, например AVG.',
        calculatedDimension: {
          description: 'Возвращает разницу между датой начала и датой окончания в годах.',
        },
      },
      YTDAVG: {
        name: 'Среднее с начала года по сегодняшний день',
        description:
          'Возвращает скользящее среднее начиная с начала года до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      YTDSUM: {
        name: 'Сумма с начала года по сегодняшний день',
        description:
          'Возвращает промежуточную сумму начиная с начала года до участника текущего периода времени.\nИспользуемое измерение времени определяется разрешением времени в виджете или на дэшборде.',
      },
      ALL: {
        name: 'Все',
        description: 'Игнорирует область действия, заданную для измерения.',
        note: 'Пример считывает продажи по всем странам независимо от того, что выбрано в фильтре Country.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Возвращает результат первого условия, которое оценивается как истинное.\nЕсли ни одно условие не истинно, возвращается результат ELSE, если он задан.',
      },
      IF: {
        name: 'If',
        description:
          'Возвращает «значение если истина», если условие выполняется, и «значение если ложь», если условие не выполняется. Поддерживаются вложенные условные выражения.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          'Возвращает значение истины, если выражение не содержит данных (Null). Может использоваться в качестве условия при написании условных выражений.',
        calculatedDimension: {
          description:
            'Возвращает true, если выражение пустое (Null), и false, если у него есть значение. Используйте только в условии оператора CASE WHEN или IF.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'Возвращает true, если у выражения есть значение, и false, если оно пустое (Null). Используйте только в условии оператора CASE WHEN или IF.',
      },
      BETWEEN: {
        name: 'Между',
        description:
          'Возвращает true, если выражение больше или равно нижней границе и меньше или равно верхней границе, и false в противном случае. Обе границы включаются. Работает с числовыми полями и полями дат; возвращает false, если нижняя граница больше верхней. Используйте только в условии оператора CASE WHEN или IF.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Возвращает первое выражение, у которого есть значение (не Null), проверяя слева направо. Если все пусты (Null), возвращает Null. Работает с числовыми, текстовыми полями и полями дат; все аргументы должны быть одного типа. Константой может быть только последний аргумент.',
      },
      ORDERING: {
        name: 'Порядок',
        description:
          'Возвращает позицию каждой строки, 1, 2, 3…, как если бы строки были отсортированы в соответствии с данными выражениями по возрастанию.',
        note: 'Умножьте на -1 для сортировки по убыванию; при равенстве значений строки упорядочиваются по следующему выражению. Все выражения должны быть агрегированы. Чаще всего используется как «порядок» в RDOUBLE и RINT.',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          'Передает агрегаты в R, выполняет над ними выражение R и возвращает десятичное число для каждой строки.\nВ выражении R args[[1]] — первый агрегат, args[[2]] — второй и так далее; код должен возвращать одно значение на строку. Аргумент «порядок», созданный с помощью ORDERING(…), сортирует строки перед отправкой в R; его можно не указывать.',
        forms: {
          '1': 'повторное использование: TRUE использует кэшированный результат, FALSE снова выполняет выражение R; по умолчанию TRUE. Используйте FALSE, если выражение R содержит случайность.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          'Передает агрегаты в R, выполняет над ними выражение R и возвращает целое число для каждой строки.\nВ выражении R args[[1]] — первый агрегат, args[[2]] — второй и так далее; код должен возвращать одно значение на строку. Аргумент «порядок», созданный с помощью ORDERING(…), сортирует строки перед отправкой в R; его можно не указывать.',
        forms: {
          '1': 'повторное использование: TRUE использует кэшированный результат, FALSE снова выполняет выражение R; по умолчанию TRUE. Используйте FALSE, если выражение R содержит случайность.',
        },
      },
      RSUM: {
        name: 'Текущая сумма',
        description:
          'Промежуточная сумма меры: каждая строка прибавляет свое значение к сумме предыдущих строк в текущем порядке сортировки виджета.\nПри двух или более измерениях в «Строках» суммирование начинается заново для каждого значения внешнего измерения, например для каждого года.',
        forms: {
          '1': 'непрерывное: TRUE продолжает суммирование по всем измерениям в «Строках», не начиная заново; по умолчанию FALSE.',
        },
      },
    },
    common: {
      cancel: 'Отмена',
      close: 'Закрыть',
      back: 'Назад',
      save: 'Сохранить',
      saving: 'Сохранение…',
      next: 'Далее',
      ok: 'ОК',
      apply: 'Применить',
      delete: 'Удалить',
      edit: 'Изменить',
      expand: 'Развернуть',
      collapse: 'Свернуть',
      duplicate: 'Дублировать',
      manage: 'Управление',
      tryAgain: 'Повторить попытку',
      showMore: 'Показать больше',
      showLess: 'Показать меньше',
      notSet: 'Не задано',
      noDescription: 'Нет описания',
      untitled: '(Без названия)',
      customFormula: 'Пользовательская формула',
    },
    editor: {
      levels: {
        formula: 'Формула',
        editFormula: 'Изменить формулу',
        editDetails: 'Изменить сведения',
        details: 'Сведения',
        setup: 'Настройка',
        createFormula: 'Создать формулу',
        createNewFormula: 'Создать новую формулу',
        yourFormula: 'Ваша формула',
        newFormula: 'Новая формула',
        saveAsShared: 'Сохранить как общую',
        rankBy: 'Ранжировать по',
        filter: 'Фильтр «{{name}}»',
      },
      titleBar: {
        backTo: 'Назад: {{name}}',
        backToFormula: 'Назад к формуле',
        backToYourFormula: 'Назад к вашей формуле',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'Промежуточные уровни',
        showFolded: 'Показать промежуточные уровни',
      },
      errors: {
        saveFailed: 'Не удалось сохранить формулу.',
        duplicateFailed: 'Не удалось дублировать формулу.',
        nameTaken: 'Формула с названием «{{name}}» уже существует.',
      },
      placeholder: {
        measure: 'Начните вводить выражение...',
        calculatedDimension: 'Например, {{example}}',
      },
      loading: 'Загрузка редактора формул',
      resizePreview: 'Изменить размер предварительного просмотра результатов',
    },
    formulaCard: {
      toolbar: {
        title: 'Формула',
        undo: 'Отменить (Ctrl+Z)',
        redo: 'Повторить (Ctrl+Y)',
        format: 'Форматировать формулу',
      },
      status: {
        valid: 'Без ошибок',
        empty: 'Пустая формула',
        errorCount_one: '{{count}} ошибка',
        errorCount_few: '{{count}} ошибки',
        errorCount_many: '{{count}} ошибок',
        errorCount_other: '{{count}} ошибки',
        errorWithMore_one: '{{message}} (ещё {{count}} ошибка)',
        errorWithMore_few: '{{message}} (ещё {{count}} ошибки)',
        errorWithMore_many: '{{message}} (ещё {{count}} ошибок)',
        errorWithMore_other: '{{message}} (ещё {{count}} ошибки)',
        invalidFormula: 'Недопустимая формула.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Функции',
        columns: 'Столбцы',
        sharedFormulas: 'Общие формулы',
        sharedFormulasCompact: 'Формулы',
      },
      functions: {
        search: 'Поиск функций',
        noMatch: 'Нет функций по запросу <query></query>',
        noMatchHint: 'Поиск выполняется по названию функции, ключевому слову и группе.',
      },
      columns: {
        search: 'Поиск столбцов',
        noMatch: 'Столбцы не найдены',
        aggregationsFor: 'Агрегации для столбца {{column}} таблицы {{table}}',
      },
      shared: {
        search: 'Поиск общих формул',
        none: 'Общих формул пока нет.',
        noMatch: 'Нет общих формул по запросу <query></query>',
        editing: 'Редактируется',
        manageFormula: 'Управление формулой «{{name}}»',
      },
    },
    functionCard: {
      previousForm: 'Предыдущий вариант',
      nextForm: 'Следующий вариант',
      formOf: '{{current}} из {{total}}',
      example: 'Пример',
    },
    preview: {
      title: 'Предварительный просмотр результатов',
      placeholder: 'Введите формулу, чтобы увидеть результат',
      queryError: 'Не удалось выполнить формулу (проверьте подключение к данным)',
      queryErrorReason: 'Не удалось выполнить формулу: {{reason}}',
      noValues: 'Формула не возвращает значений',
      valueCount_one: '{{count}} значение',
      valueCount_few: '{{count}} значения',
      valueCount_many: '{{count}} значений',
      valueCount_other: '{{count}} значения',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} из {{total}}',
      previousPage: 'Предыдущая страница',
      nextPage: 'Следующая страница',
    },
    ai: {
      prompt: {
        label: 'Опишите формулу, которую должен создать ИИ',
        placeholder: 'Опишите, что нужно вычислить…',
        generate: 'Создать',
        generating: 'Создание…',
        generatingFrom: 'Создание по запросу «{{prompt}}»…',
        stop: 'Остановить',
      },
      suggestion: {
        title: 'Предложение ИИ',
        notInserted: 'Ещё не вставлено · только чтение',
        accept: 'Принять',
        reject: 'Отклонить',
        rejectHint: 'Отклонить — вернуть формулу, какой она была до запроса',
      },
      explain: {
        button: 'Объяснить',
        hint: 'Объяснить текущую формулу',
        hintEmpty: 'Введите формулу, чтобы получить объяснение',
        title: 'Как работает эта формула',
        busy: 'Подготовка объяснения…',
        close: 'Закрыть объяснение',
      },
      errors: {
        requestFailed: 'Запрос к ИИ не выполнен.',
        notConnected: 'Нет подключения к экземпляру Sisense.',
        quotaExhausted: 'Квота использования ИИ для этого экземпляра исчерпана.',
        serviceStatus: 'Сервис ИИ вернул статус "{{status}}".',
        emptyResponse: 'Сервис ИИ вернул пустой ответ.',
      },
    },
    engine: {
      completions: 'Варианты автодополнения',
      selectionDeleted: 'Выделенный фрагмент удалён',
    },
    token: {
      name: {
        label: 'Переименовать этот токен',
        hint: 'Имя, под которым отображается этот токен. То, на что он ссылается, не меняется.',
      },
      rename: 'Переименовать',
      detach: 'Отвязать',
      table: 'Таблица',
      column: 'Столбец',
      aggregation: {
        label: 'Агрегация',
        hint: 'Как этот токен читает столбец. Изменение агрегации не меняет формулу.',
      },
      filter: {
        label: 'Фильтр',
        add: 'Добавить фильтр',
        edit: 'Изменить фильтр',
        remove: 'Удалить фильтр',
      },
    },
    columns: {
      ungroupedTable: 'Столбцы',
      aggregationGroup: {
        continuous: 'Непрерывные',
        aggregated: 'Агрегированные',
      },
      aggregation: {
        allItems: 'Все элементы',
        sum: 'Сумма',
        countAll: 'Подсчет всех',
        countUnique: 'Подсчет уникальных',
        min: 'Минимум',
        max: 'Максимум',
        average: 'Среднее',
        median: 'Медиана',
        variance: 'Дисперсия',
        standardDeviation: 'Стандартное отклонение',
        years: 'Годы',
        quarters: 'Кварталы',
        months: 'Месяцы',
        weeks: 'Недели',
        days: 'Дни',
        countOfYears: 'Кол-во лет',
        countOfQuarters: 'Кол-во кварталов',
        countOfMonths: 'Кол-во месяцев',
        countOfWeeks: 'Кол-во недель',
        countOfDays: 'Кол-во дней',
        time: 'Время',
        everyMinute: 'Поминутно',
        roundTo15Min: 'Округлить до 15 мин',
        roundTo30Min: 'Округлить до 30 мин',
        hours: 'Часы',
      },
    },
    filter: {
      scope:
        'Фильтрует только то, что <name>{{name}}</name> читает в этой формуле; остальная часть формулы не фильтруется.',
      waitingForRanking: 'Чтобы применить фильтр, выберите, по чему ранжируется {{name}}.',
      appliesToTokenOnly: 'Применяется только к этому токену',
      rankedBy: {
        editFormula: 'Изменить формулу ранжирования',
        byFormula: '{{name}} ранжируется по формуле выше — выбранное поле заменит её',
        byField:
          '{{name}} ранжируется по выбранному полю — «Ещё…» для другой агрегации, fx для формулы',
      },
    },
    validation: {
      unclosedBracket: 'Незакрытая квадратная скобка',
      unmatchedBracket: 'Непарная скобка "]"',
      unmatchedParenthesis: 'Непарная скобка ")"',
      unclosedParenthesis: 'Незакрытая круглая скобка',
      unknownFunction: 'Неизвестная функция "{{name}}"',
      notInMeasure: 'Функция {{name}} недоступна в показателе',
      notInCalculatedDimension: 'Функция {{name}} недоступна в вычисляемом измерении',
      unknownColumn: 'Неизвестный столбец [{{name}}]',
      bareColumn: '{{name}} — это столбец. Запишите его как [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Название',
        formula: 'Формула',
        description: 'Описание',
        aiContext: 'Контекст ИИ',
        optional: '(необязательно)',
      },
      save: {
        namePlaceholder: 'Например, Рост выручки г/г',
        descriptionPlaceholder: 'Опишите, что вычисляет эта формула и когда её использовать…',
        aiContextPlaceholder:
          'Объясните функциям ИИ, что означает эта формула, какие у неё есть оговорки и когда её предпочесть…',
        nameRequired: 'Укажите название.',
        nameTooShort_one: 'Используйте не менее {{count}} символа.',
        nameTooShort_few: 'Используйте не менее {{count}} символов.',
        nameTooShort_many: 'Используйте не менее {{count}} символов.',
        nameTooShort_other: 'Используйте не менее {{count}} символа.',
        nameTooLong_one: 'Используйте не более {{count}} символа.',
        nameTooLong_few: 'Используйте не более {{count}} символов.',
        nameTooLong_many: 'Используйте не более {{count}} символов.',
        nameTooLong_other: 'Используйте не более {{count}} символа.',
        nameTaken:
          'Формула с названием «{{name}}» уже существует в источнике данных «{{dataSource}}».',
        charactersLeft_one: 'Остался {{count}} символ',
        charactersLeft_few: 'Осталось {{count}} символа',
        charactersLeft_many: 'Осталось {{count}} символов',
        charactersLeft_other: 'Осталось {{count}} символа',
        charactersOver_one: 'Лимит превышен на {{count}} символ',
        charactersOver_few: 'Лимит превышен на {{count}} символа',
        charactersOver_many: 'Лимит превышен на {{count}} символов',
        charactersOver_other: 'Лимит превышен на {{count}} символа',
      },
      setup: {
        type: 'Тип',
        measure: 'Показатель',
        measureLine: 'Вычисляется по многим строкам — итог, среднее, количество.',
        calculatedDimension: 'Вычисляемое измерение',
        calculatedDimensionLine:
          'Вычисляется для каждой строки — значение для группировки или фильтрации.',
        example: 'Пример',
        dataSource: 'Источник данных',
        searchPlaceholder: 'Поиск источников данных',
        dataSources: 'Источники данных',
        loading: 'Загрузка источников данных',
        loadFailed: 'Не удалось загрузить источники данных.',
        noDataSources:
          'Нет источников данных, на основе которых можно создать формулу. Попросите администратора предоставить вам доступ к одному из них.',
        noMatch: 'Нет источников данных по запросу «{{query}}».',
        live: 'Live',
      },
      manage: {
        label: 'Управление формулой «{{name}}»',
        editFormula: 'Изменить общую формулу',
        details: 'Сведения',
        editDetails: 'Изменить сведения',
        deleteFormula: 'Удалить формулу',
        duplicating: 'Дублирование…',
      },
      modified: {
        on: 'Изменено {{date}}',
      },
      usedIn: {
        title: 'Где используется',
        titleWithTotal: 'Где используется ({{total}})',
        dashboard: 'Панель',
        widget: 'Виджет',
        sharedFormula: 'Общая формула',
        alert: 'Оповещение',
        open: 'Открыть панель «{{name}}» в новой вкладке',
        loading: 'Загрузка мест использования',
        loadFailed: 'Не удалось загрузить места использования этой формулы.',
        notUsed: 'Пока не используется.',
        alerts: 'Оповещения',
        hiddenFormulas_one: 'Ещё {{count}} формула без доступа',
        hiddenFormulas_few: 'Ещё {{count}} формулы без доступа',
        hiddenFormulas_many: 'Ещё {{count}} формул без доступа',
        hiddenFormulas_other: 'Ещё {{count}} формулы без доступа',
        hiddenDashboards_one: 'Ещё {{count}} панель без доступа',
        hiddenDashboards_few: 'Ещё {{count}} панели без доступа',
        hiddenDashboards_many: 'Ещё {{count}} панелей без доступа',
        hiddenDashboards_other: 'Ещё {{count}} панели без доступа',
        hiddenAlerts_one: 'Ещё {{count}} оповещение без доступа',
        hiddenAlerts_few: 'Ещё {{count}} оповещения без доступа',
        hiddenAlerts_many: 'Ещё {{count}} оповещений без доступа',
        hiddenAlerts_other: 'Ещё {{count}} оповещения без доступа',
      },
      delete: {
        title: 'Удалить общую формулу',
        checking: 'Проверка мест использования…',
        body: 'Формула <name></name> будет удалена из библиотеки. Это действие нельзя отменить.',
        notUsed:
          'Не используется ни на одной панели, ни в одном виджете или оповещении, ни в другой общей формуле.',
        usageUnknown:
          'Не удалось проверить, где используется формула. Все объекты, в которых она используется, сохранят копию её текущего определения.',
        deleting: 'Удаление…',
        failed: 'Не удалось удалить формулу. Повторите попытку.',
      },
      duplicate: {
        copyName: 'Копия {{name}}',
        copyNameNumbered: 'Копия {{name}} ({{number}})',
      },
      off: {
        message: 'Общие формулы отключены. Попросите администратора Sisense включить их.',
      },
      errors: {
        noConnection:
          'Для общих формул требуется подключение к экземпляру Sisense и источник данных.',
        turnedOff: 'Общие формулы отключены в этом экземпляре Sisense.',
      },
    },
    usage: {
      dashboards_one: '{{count}} панель',
      dashboards_few: '{{count}} панели',
      dashboards_many: '{{count}} панелей',
      dashboards_other: '{{count}} панели',
      widgets_one: '{{count}} виджет',
      widgets_few: '{{count}} виджета',
      widgets_many: '{{count}} виджетов',
      widgets_other: '{{count}} виджета',
      formulas_one: '{{count}} другая общая формула',
      formulas_few: '{{count}} другие общие формулы',
      formulas_many: '{{count}} других общих формул',
      formulas_other: '{{count}} другой общей формулы',
      alerts_one: '{{count}} оповещение',
      alerts_few: '{{count}} оповещения',
      alerts_many: '{{count}} оповещений',
      alerts_other: '{{count}} оповещения',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} и {{item}}',
      // The groups follow a colon, so their counted nouns stay in the nominative.
      usedInKeepsCopy:
        'Формула используется в следующих объектах: {{groups}}. Каждый из них сохранит копию её текущего определения и больше не будет получать обновления этой формулы.',
      reach_one: 'Изменения затронут {{count}} место, где используется формула',
      reach_few: 'Изменения затронут все {{count}} места, где используется формула',
      reach_many: 'Изменения затронут все {{count}} мест, где используется формула',
      reach_other: 'Изменения затронут все {{count}} места, где используется формула',
      reachUnknown: 'Изменения затронут все места, где используется формула',
    },
  },
};

export default [
  {
    language: 'ru-RU',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
