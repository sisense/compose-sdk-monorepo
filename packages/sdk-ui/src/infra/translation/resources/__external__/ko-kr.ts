/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Korean language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisense 컨텍스트가 초기화되지 않았습니다',
    restApiNotReady: 'REST API가 초기화되지 않았습니다',
    componentRenderError: '구성 요소를 렌더링할 수 없습니다',
    sisenseContextNoAuthentication: '인증 방법이 지정되지 않았습니다',
    pivotQueryHttpNotSupported:
      '이 버전의 Sisense에서는 HTTP로 피벗 테이블 데이터를 불러올 수 없습니다',
    sisenseClient: {
      disposed: 'Sisense 클라이언트가 종료되었습니다',
      incompatible:
        'Sisense 클라이언트는 Compose SDK {{clientVersion}}에서 생성되었지만 공급자의 버전은 {{version}}입니다',
      urlMismatch:
        'url 속성({{- url}})이 Sisense 클라이언트의 URL({{- clientUrl}})과 일치하지 않습니다',
    },
    chartNoSisenseContext:
      '차트의 Sisense 컨텍스트를 찾을 수 없습니다. 수정하려면 구성 요소를 Sisense 컨텍스트 공급자로 래핑하거나 props를 통해 기존 데이터 세트를 제공하세요.',
    widgetByIdNoSisenseContext:
      '대시보드 위젯의 Sisense 컨텍스트를 찾을 수 없습니다. 수정하려면 구성 요소를 Sisense 컨텍스트 공급자로 래핑하세요.',
    widgetByIdInvalidIdentifier:
      '대시보드 {{dashboardOid}}에서 위젯 {{widgetOid}}를 검색하지 못했습니다. ' +
      '대시보드 위젯이 존재하고 액세스 가능한지 확인하세요.',
    dashboardWidgetsInvalidIdentifiers:
      '대시보드 {{dashboardOid}}에서 대시보드 위젯을 검색하지 못했습니다. ' +
      '대시보드가 존재하고 액세스 가능한지 확인하세요.',
    dashboardWidgetQuery: {
      widgetNotFound: '위젯 {{widgetId}}이(가) 대시보드에 없습니다',
      unsupportedWidgetType:
        '{{widgetType}} 유형의 위젯 {{widgetId}}에는 쿼리가 없습니다. 쿼리는 차트와 피벗 테이블에만 있습니다',
    },
    executeQueryNoSisenseContext:
      '쿼리 실행을 위한 Sisense 컨텍스트를 찾을 수 없습니다. 수정하려면 구성 요소를 Sisense 컨텍스트 공급자로 래핑하세요.',
    executeQueryNoDataSource: '쿼리를 실행할 dataSource가 제공되지 않았습니다',
    dataOptions: {
      noDimensionsAndMeasures:
        '차원이나 측정값을 찾을 수 없습니다. 데이터 옵션에는 최소한 하나의 차원 또는 측정값이 있어야 합니다.',
      attributeNotFound: '데이터에서 속성 "{{attributeName}}"을(를) 찾을 수 없습니다',
      measureNotFound: '데이터에서 측정값 "{{measureName}}"을(를) 찾을 수 없습니다',
      filterAttributeNotFound: '데이터에서 필터 속성 "{{attributeName}}"을(를) 찾을 수 없습니다',
      highlightAttributeNotFound:
        '데이터에서 강조 표시 속성 "{{attributeName}}"을(를) 찾을 수 없습니다',
    },
    optionsTranslation: {
      invalidStyleOptions: "'{{chartType}}' 차트의 스타일 옵션이 잘못되었습니다",
      invalidInternalDataOptions:
        "'{{chartType}}' 차트의 데이터 옵션이 올바르게 변환되지 않았습니다",
    },
    themeNotFound: '연결된 Sisense 환경에서 oid {{themeOid}}의 테마를 찾을 수 없습니다',
    paletteNotFound: "연결된 Sisense 환경에서 팔레트 '{{paletteName}}'을(를) 찾을 수 없습니다",
    chartTypeNotSupported: '차트 유형 {{chartType}}은(는) 지원되지 않습니다',
    tableNoColumns: "테이블 데이터 옵션에는 'columns' 배열이 있어야 합니다",
    unsupportedWidgetType: '지원되지 않는 위젯 유형의 props를 추출할 수 없습니다 - {{widgetType}}',
    dashboardInvalidIdentifier:
      '대시보드 {{dashboardOid}}를 검색하지 못했습니다. 대시보드가 존재하고 현재 사용자가 액세스할 수 있는지 확인하세요.',
    sharedFormula: {
      identifierExpected:
        '공유 수식을 검색하지 못했습니다. oid 또는 name과 datasource를 모두 제공하세요. ' +
        '제공된 값: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'oid {{oid}}로 공유 수식을 가져오지 못했습니다',
      failedToFetchByName:
        'name {{name}} 및 dataSource {{dataSource}}로 공유 수식을 가져오지 못했습니다',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: 불완전한 속성({{prop}})으로 인해 위젯을 DTO로 변환할 수 없습니다',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: 유형 {{chartType}}의 위젯 저장은 지원되지 않습니다',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: 피벗 위젯은 메서드 {{methodName}}에서 지원되지 않습니다',
      textWidgetNotSupported:
        'WidgetModelTranslator: 텍스트 위젯은 메서드 {{methodName}}에서 지원되지 않습니다',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: 테이블 위젯만 메서드 {{methodName}}에서 지원됩니다',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: 피벗 위젯만 메서드 {{methodName}}에서 지원됩니다',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: 텍스트 위젯만 메서드 {{methodName}}에서 지원됩니다',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: 사용자 지정 위젯만 메서드 {{methodName}}에서 지원됩니다',
      unsupportedWidgetType: '지원되지 않는 위젯 유형: {{widgetType}}',
      unsupportedFusionWidgetType: '지원되지 않는 Fusion 위젯 유형: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      '필터 관계에 제공된 필터에서 찾을 수 없는 필터 {{filterGuid}}가 포함되어 있습니다',
    invalidFilterType: '잘못된 필터 유형입니다. 예상: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "이 데이터 소스에서는 날짜/시간 수준 'seconds'가 지원되지 않습니다",
    missingMenuRoot: '초기화된 메뉴 루트가 없습니다',
    missingModalRoot: '초기화된 모달 루트가 없습니다',
    missingDataSource:
      "'dataSource' 값이 없습니다. 명시적으로 제공하거나 Sisense 컨텍스트 공급자에서 'defaultDataSource'를 지정해야 합니다.",
    incorrectOnDataReadyHandler: "'onDataReady' 핸들러는 유효한 데이터 개체를 반환해야 합니다",
    emptyModel: '빈 모델',
    missingMetadata: '메타데이터가 없습니다',
    missingModelTitle: '모델 제목이 없습니다',
    httpClientNotFound: 'HttpClient를 찾을 수 없습니다.',
    serverSettingsNotLoaded: '서버 설정을 로드하지 못했습니다',
    requiredColumnMissing: '필수 열이 없습니다. {{hint}}',
    unexpectedChartType: '예상치 못한 차트 유형: {{chartType}}',
    noRowNumColumn: '데이터에 row num 열이 없습니다: {{columnName}}',
    tickIntervalCalculationFailed:
      '눈금 간격을 계산할 수 없습니다. 날짜/시간 세분성을 지정해 보세요.',
    polarChartDesignOptionsExpected: '극좌표 차트에는 극좌표 차트용 디자인 옵션이 필요합니다',
    polarChartDesignOptionsNotExpected:
      '극좌표가 아닌 차트에는 극좌표 차트용 디자인 옵션이 필요하지 않습니다',
    indicatorInvalidRelativeSize: '표시기 차트의 상대 크기 옵션이 잘못되었습니다',
    unsupportedMapType: '지원되지 않는 맵 유형: {{mapType}}',
    mapLoadingFailed: '맵 로드에 실패했습니다',
    cascadingFilterOriginalNotFound:
      '계단식 필터 재조립 중 오류가 발생했습니다. 원래 계단식 필터를 찾을 수 없습니다',
    dashboardLoadFailed: '대시보드 로드에 실패했습니다. {{error}}',
    widgetLoadFailed: '위젯 로드에 실패했습니다. {{error}}',
    failedToAddWidget: '대시보드에 위젯을 추가하지 못했습니다',
    widgetEmptyResponse: 'oid {{widgetOid}}의 위젯에 대한 빈 응답',
    dateFilterIncorrectOperator: '잘못된 연산자: {{operator}}',
    synchronizedFilterInvalidProps:
      '`useSynchronizedFilter` 훅은 [non-null `filterFromProps`] 또는 [`createEmptyFilter` 함수] 중 하나 이상을 사용해야 합니다',
    unexpectedCacheValue: '예상치 못한 캐시 값',
    notAMembersFilter: '필터가 MembersFilter가 아닙니다',
    drilldownNoInitialDimension:
      '사용자 지정 구성 요소와 함께 드릴다운을 사용하려면 초기 차원을 지정해야 합니다',
    otherWidgetTypesNotSupported: '다른 위젯 유형은 아직 지원되지 않습니다',
    dataBrowser: {
      dimensionNotFound: 'id {{dimensionId}}의 차원을 찾을 수 없습니다',
      attributeNotFound: 'id {{attributeId}}의 속성을 찾을 수 없습니다',
    },
    addFilterPopover: {
      noDataSources:
        '사용 가능한 데이터 소스가 없습니다. 위젯에서 `dataSource`를 정의하거나 대시보드 수준에서 `defaultDataSource`를 정의해 보세요.',
    },
    tabberInvalidConfiguration: 'Tabber 위젯 구성이 잘못되었습니다',
  },
  notifications: {
    dismiss: '알림 닫기',
    auth: {
      sessionExpiredTitle: '세션 만료',
      sessionExpiredMessage: '세션이 만료되었습니다. 계속하려면 다시 로그인하세요.',
      authenticationFailedTitle: '인증 실패',
      authenticationFailedMessage: '제공된 자격 증명이 Sisense 인스턴스에서 거부되었습니다.',
    },
    permission: {
      forbiddenTitle: '접근 거부',
      forbiddenMessage: '이 데이터에 접근할 권한이 없습니다.',
    },
    network: {
      unreachableTitle: '연결 문제',
      unreachableMessage: 'Sisense 인스턴스에 연결할 수 없습니다.',
    },
    server: {
      errorTitle: '서버 오류',
      errorMessage: 'Sisense 인스턴스가 오류를 반환했습니다. 나중에 다시 시도하세요.',
    },
    general: {
      requestFailedTitle: '요청 실패',
      requestFailedMessage: 'Sisense 인스턴스에 대한 요청이 실패했습니다.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: '결과 없음',
  filters: '필터',
  cancel: '취소',
  includeAll: '모두 포함',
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
    displayModePrefix: '모든 항목',
    equals: '{{val}}과(와) 같음',
    notEquals: '{{val}}과(와) 같지 않음',
    lessThan: '{{val}}보다 작음',
    lessThanOrEqual: '{{val}}보다 작거나 같음',
    greaterThan: '{{val}}보다 큼',
    greaterThanOrEqual: '{{val}}보다 크거나 같음',
    between: '{{valA}}과(와) {{valB}} 사이',
    notBetween: '{{valA}}과(와) {{valB}} 사이가 아님',
    top: '{{valB}} 기준 상위 {{valA}}',
    bottom: '{{valB}} 기준 하위 {{valA}}',
    is: '{{val}}입니다',
    isNot: '{{val}}이(가) 아닙니다',
    contains: '{{val}} 포함',
    notContains: `{{val}} 포함하지 않음`,
    startsWith: '{{val}}로 시작',
    notStartsWith: `{{val}}로 시작하지 않음`,
    endsWith: '{{val}}로 끝남',
    notEndsWith: `{{val}}로 끝나지 않음`,
    like: '{{val}}과(와) 유사',
    byMeasure: '측정값별',
    by: '별',
  },
  dateFilter: {
    last: '지난',
    next: '다음',
    from: '시작',
    to: '종료',
    count: '카운트',
    select: '선택',
    today: '오늘',
    days: '일',
    weeks: '주',
    months: '월',
    quarters: '분기',
    years: '연',
    earliestDate: '가장 빠른 날짜',
    latestDate: '가장 늦은 날짜',
    todayOutOfRange: '오늘은 사용 가능한 날짜 범위를 벗어났습니다',
    dateRange: {
      fromTo: '{{from}}부터 {{to}}까지',
      from: '{{val}}부터',
      to: '{{val}}까지',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: '수염',
      box: '상자',
      min: '최소',
      median: '중앙값',
      max: '최대',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: '전체의',
      of: '의',
    },
  },
  advanced: {
    tooltip: {
      min: '하한',
      max: '상한',
      forecastValue: '예측 값',
      forecast: '예측',
      trend: '추세',
      trendLocalValue: '로컬 값',
      confidenceInterval: '신뢰 구간',
      trendType: '유형',
      trendDataKey: '추세 데이터',
      trendData: {
        min: '최소',
        max: '최대',
        median: '중앙값',
        average: '평균',
      },
    },
  },
  arearange: {
    tooltip: {
      min: '최소',
      max: '최대',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: '필터 설정',
    },
    switch: {
      disable: '사용 중지하려면 클릭하세요',
      enable: '사용 설정하려면 클릭하세요',
    },
    lock: {
      locked: '잠김',
      lock: '필터 잠금',
      unlock: '필터 잠금 해제',
    },
    dateRange: {
      from: '시작',
      to: '종료',
      invertedFrom: '종료일보다 이전이어야 합니다',
      invertedTo: '시작일보다 이후여야 합니다',
    },
    numberRange: {
      minimum: '최소',
      maximum: '최대',
      notSet: '설정 안 됨',
      clear: '{{field}} 지우기',
    },
    rank: {
      rankedBy: '순위 기준: {{- field}}',
      rankedByLabel: '순위 기준:',
      topBy: '상위 {{valA}} 기준:',
      bottomBy: '하위 {{valA}} 기준:',
      chooseRankedBy: '순위를 매길 필드를 선택하세요: 필터 설정 › 순위 기준',
      direction: '순위 방향',
      count: '멤버 수',
    },
    selectedCount: '{{count}}개 선택됨',
    allExceptCount: '{{count}}개 제외한 모두',
    setupTitle: '필터 위젯 설정',
    setupSubtitle: '차원을 설정하고 필터 작동 방식을 구성하세요',
    emptySetup: '필터 설정',
    conditionUnsupported: '조건은 텍스트, 숫자 및 날짜 필드에서 사용할 수 있습니다',
    dateCondition: {
      onOrBefore: '당일 또는 이전',
      onOrAfter: '당일 또는 이후',
      includingCurrent: '현재 포함',
      includingCurrentLabel: '현재 포함',
      countMin: '1 이상의 정수를 입력하세요',
      /**
       * Korean is postpositional — the date comes before the operator (이전/이후 etc.),
       *  the opposite of English word order.
       */
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}}{{- grain}}',
        // Front-loaded, like the date shape: 현재 포함 지난 3일, not 지난 3일 현재 포함.
        relativeIncludingCurrent: '{{- includingCurrent}} {{- operator}} {{- count}}{{- grain}}',
        date: '{{- date}} {{- operator}}',
      },
    },
    conditionNotRepresentable: '이 조건은 여기에서 편집할 수 없습니다',
    controls: {
      findInList: '목록에서 찾기',
      enterValue: '값 입력...',
      noMatches: '일치하는 항목 없음',
      clearSelection: '선택 지우기',
      overflowCount: '+{{count}}',
      select: '선택',
      selectDateLevel: '날짜 수준 선택',
      selectCondition: '조건 선택',
      selectConnector: 'AND/OR 선택',
      addCondition: '+ 조건 추가',
      fillOrRemoveCondition: '입력하거나 조건을 제거하세요',
      rangeOrderError: '두 번째 값은 첫 번째 값보다 커야 합니다',
      betweenMin: '최솟값',
      betweenMax: '최댓값',
      increaseCount: '증가',
      decreaseCount: '감소',
      selectValues: '{{level}} 선택',
      clear: '지우기',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: '값 옵션',
      moreValues_one: '값 {{count}}개 더 보기',
      moreValues_few: '값 {{count}}개 더 보기',
      moreValues_many: '값 {{count}}개 더 보기',
      moreValues_other: '값 {{count}}개 더 보기',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: '기간 옵션',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '기간 {{count}}개 더 보기',
      moreFrames_few: '기간 {{count}}개 더 보기',
      moreFrames_many: '기간 {{count}}개 더 보기',
      moreFrames_other: '기간 {{count}}개 더 보기',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        '사용 가능한 기간이 없습니다. 다른 필터에서 이미 이 날짜 수준을 사용하고 있습니다.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: '오늘',
        yesterday: '어제',
        tomorrow: '내일',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: '이번 주',
          month: '이번 달',
          quarter: '이번 분기',
          year: '올해',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: '지난주',
          week_few: '지난 {{count}}주',
          week_many: '지난 {{count}}주',
          week_other: '지난 {{count}}주',
          month_one: '지난달',
          month_few: '지난 {{count}}개월',
          month_many: '지난 {{count}}개월',
          month_other: '지난 {{count}}개월',
          quarter_one: '지난 분기',
          quarter_few: '지난 {{count}}분기',
          quarter_many: '지난 {{count}}분기',
          quarter_other: '지난 {{count}}분기',
          year_one: '작년',
          year_few: '지난 {{count}}년',
          year_many: '지난 {{count}}년',
          year_other: '지난 {{count}}년',
          day_few: '지난 {{count}}일',
          day_many: '지난 {{count}}일',
          day_other: '지난 {{count}}일',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: '다음 주',
          week_few: '다음 {{count}}주',
          week_many: '다음 {{count}}주',
          week_other: '다음 {{count}}주',
          month_one: '다음 달',
          month_few: '다음 {{count}}개월',
          month_many: '다음 {{count}}개월',
          month_other: '다음 {{count}}개월',
          quarter_one: '다음 분기',
          quarter_few: '다음 {{count}}분기',
          quarter_many: '다음 {{count}}분기',
          quarter_other: '다음 {{count}}분기',
          year_one: '내년',
          year_few: '다음 {{count}}년',
          year_many: '다음 {{count}}년',
          year_other: '다음 {{count}}년',
          day_few: '다음 {{count}}일',
          day_many: '다음 {{count}}일',
          day_other: '다음 {{count}}일',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: '이번 주 및 지난주',
          month: '이번 달 및 지난달',
          quarter: '이번 분기 및 지난 분기',
          year: '올해 및 작년',
        },
        thisAndNext: {
          week: '이번 주 및 다음 주',
          month: '이번 달 및 다음 달',
          quarter: '이번 분기 및 다음 분기',
          year: '올해 및 내년',
        },
      },
    },
    calendar: {
      selectDates: '날짜 선택',
      multipleDaysHint: '여러 날짜를 선택할 수 있습니다',
      formatError: '{{- format}} 형식을 따르세요',
      nonexistent: '존재하지 않는 날짜입니다',
      chooseDate: '날짜 선택',
      chooseDates: '날짜 선택',
      previousMonth: '이전 달',
      nextMonth: '다음 달',
      previousYear: '이전 해',
      nextYear: '다음 해',
      openCalendar: '캘린더 열기',
      clearDate: '날짜 지우기',
    },
  },
  unsupportedFilterMessage: '지원되지 않는 필터(데이터 쿼리에 적용됨)',
  unsupportedFilter: '지원되지 않는 필터 {{filter}}',
  commonFilter: {
    clearSelectionButton: '선택 항목 지우기',
    selectMenuItem: '선택',
    unselectMenuItem: '선택 취소',
  },
  customFilterTileMessage: '사용자 지정 필터로 필터링됨',
  filterRelations: {
    and: '및',
    or: '또는',
    andOrFormulaApplied: 'AND/OR 수식 적용됨',
  },
  drilldown: {
    drillMenuItem: '드릴',
    breadcrumbsAllSuffix: '모두',
    breadcrumbsPrev: '이전',
    breadcrumbsNext: '다음',
    popover: {
      members: '구성원',
      table: '테이블',
      column: '열',
    },
  },
  widgetHeader: {
    addTitle: '제목 추가',
    info: {
      details: '위젯 세부 정보',
      tooltip: '클릭하여 전체 세부 정보 보기',
    },
    chartTableToggle: {
      switchToTable: '테이블로 전환',
      switchToChart: '차트로 전환',
    },
    menu: {
      deleteWidget: '위젯 삭제',
      duplicateWidget: '위젯 복제',
      renameWidget: '위젯 이름 바꾸기',
      distributeEqualWidth: '이 행에 균등하게 분배',
      download: '다운로드',
      csvFile: 'CSV 파일',
      excelFile: 'Excel 파일',
      repeatRowsRecommended: '행 반복(추천됨)',
      mergeRows: '행 병합',
    },
  },
  customWidgets: {
    registerPrompt:
      '알 수 없는 사용자 지정 위젯 유형: {{customWidgetType}}. 이 사용자 지정 위젯을 등록하세요.',
  },
  narrativeWidget: {
    generate: '내러티브 생성',
    regenerate: '다시 생성',
    retry: '생성 다시 시도',
    disclaimer: '콘텐츠는 AI로 구동되므로 오류가 발생할 수 있습니다.',
    updatedAt: '업데이트: {{timestamp}}',
    copy: '클립보드에 복사',
    copied: '복사됨',
    creditsUsed: 'AI 크레딧의 {{usagePercentage}}%가 사용되었습니다.',
    aiContextHint: '성능 향상을 위해<br/><strong>AI 컨텍스트</strong>를 추가하세요',
    noDataTitle: '사용 가능한 대시보드 데이터가 없습니다',
    noDataDescription: '대시보드 데이터가 사용 가능해지면 내러티브를 생성할 수 있습니다.',
    failedTitle: '내러티브를 생성할 수 없습니다',
    failedDescription: '나중에 다시 시도하세요. 문제가 지속되면 관리자에게 문의하세요.',
    widgetUnavailable: '이 위젯은 더 이상 사용할 수 없습니다.',
  },
  ai: {
    analyticsChatbot: '분석 챗봇',
    dataTopics: '데이터 주제',
    chatbotDescription:
      '분석 챗봇은 자연어를 사용하여 데이터와 상호 작용하는 데 도움이 되도록 설계되었습니다.',
    topicSelectPrompt: '탐색하려는 주제를 선택하세요:',
    preview: '미리 보기',
    clearHistoryPrompt: '이 채팅을 지우시겠습니까?',
    config: {
      inputPromptText: '질문을 하거나 "/"를 입력하여 아이디어 얻기',
      welcomeText:
        '분석 도우미에 오신 것을 환영합니다! 데이터를 탐색하고 인사이트를 얻는 데 도움을 드릴 수 있습니다.',
      suggestionsWelcomeText: '가질 수 있는 몇 가지 질문:',
    },
    buttons: {
      insights: '인사이트',
      correctResponse: '올바른 응답',
      incorrectResponse: '잘못된 응답',
      clearChat: '채팅 지우기',
      refresh: '새로 고침',
      readMore: '더 보기',
      collapse: '접기',
      yes: '예',
      no: '아니오',
      seeMore: '더 보기',
      generateNarrative: 'AI 내러티브 생성',
      hideNarrative: 'AI 내러티브 숨기기',
    },
    disclaimer: {
      poweredByAi: '콘텐츠는 AI로 구동되므로 예상치 못한 결과와 오류가 발생할 수 있습니다.',
      rateRequest: '개선할 수 있도록 응답을 평가해 주세요!',
    },
    errors: {
      chatUnavailable: '채팅을 사용할 수 없습니다. 나중에 다시 시도하세요.',
      fetchHistory:
        '문제가 발생하여 채팅 스레드를 검색할 수 없습니다. 처음부터 다시 시작하겠습니다!',
      recommendationsNotAvailable:
        '권장 사항을 현재 사용할 수 없습니다. 몇 분 후에 다시 시도하세요.',
      insightsNotAvailable: '사용 가능한 인사이트가 없습니다.',
      VectorDBEmptyResponseError: 'AI 구성이 준비되지 않았습니다. 몇 분 기다린 후 다시 시도하세요.',
      LlmBadConfigurationError:
        'LLM 구성이 잘못되었습니다. 관리자에게 문의하여 LLM 공급자 구성을 업데이트하세요.',
      ChartTypeUnsupportedError: '요청한 차트 유형은 지원되지 않습니다.',
      BlockedByLlmContentFiltering:
        '이 질문은 콘텐츠 관리 정책에 의해 차단되었습니다. 다른 질문을 시도하세요.',
      LlmContextLengthExceedsLimitError:
        '메시지 길이 제한에 도달한 것 같습니다. 이 대화를 지우세요.',
      UserPromptExeedsLimitError:
        '프롬프트가 제한을 초과했습니다. 질문을 다시 작성하고 더 짧은 프롬프트를 사용하세요.',
      unexpectedChatResponse: '문제가 발생했습니다. 나중에 다시 시도하거나 다른 질문을 시도하세요.',
      unexpected: '문제가 발생했습니다. 나중에 다시 시도하세요.',
      unknownResponse: '알 수 없는 responseType을 받았습니다. 원시 응답=',
      invalidInput: '잘못된 입력',
      noAvailableDataTopics: '제공된 데이터 모델 또는 관점 중 사용 가능한 것이 없습니다',
      failedToFetchCreditBalance: '크레딧 잔액을 가져오지 못했습니다',
    },
    quota: {
      exceededErrorTitle: 'AI 응답을 현재 사용할 수 없습니다.',
      exceededErrorDescription:
        '회사 월간 AI 할당량에 도달했습니다. 할당량은 다음 월간 사용 주기에 자동으로 갱신됩니다.',
      warningDescription: '회사 월간 AI 할당량의 {{usagePercentage}}%를 사용했습니다.',
    },
  },
  attribute: {
    datetimeName: {
      years: '{{columnName}}의 연도',
      quarters: '{{columnName}}의 분기',
      months: '{{columnName}}의 월',
      weeks: '{{columnName}}의 주',
      days: '{{columnName}}의 일',
      hours: '{{columnName}}의 시간',
      minutes: '{{columnName}}의 분',
    },
  },
  filterEditor: {
    buttons: {
      apply: '적용',
      cancel: '취소',
      selectAll: '모두 선택',
      clearAll: '모두 지우기',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        '모든 값이 표시되지 않았습니다. 목록을 아래로 스크롤하여 나머지 값을 불러오세요. 아래의 "아님" 조건을 사용하여 특정 값을 제생할 수도 있습니다.',
    },
    labels: {
      includeAll: '모두 포함(필터 적용 안 함)',
      allowMultiSelection: '목록에 대해 다중 선택 허용',
      from: '시작',
      to: '종료',
      includeCurrent: '현재 포함',
      rankedBy: '순위 기준',
      selectField: '필드 선택',
    },
    placeholders: {
      selectFromList: '목록에서 선택',
      enterEntry: '항목 입력...',
      enterValue: '값 입력...',
      select: '선택',
    },
    conditions: {
      exclude: '아님',
      contains: '포함',
      notContain: '포함하지 않음',
      startsWith: '로 시작',
      notStartsWith: '로 시작하지 않음',
      endsWith: '로 끝남',
      notEndsWith: '로 끝나지 않음',
      equals: '같음',
      notEquals: '같지 않음',
      isEmpty: '비어 있음',
      isNotEmpty: '비어 있지 않음',
      lessThan: '보다 작음',
      lessThanOrEqual: '보다 작거나 같음',
      greaterThan: '보다 큼',
      greaterThanOrEqual: '보다 크거나 같음',
      isWithin: '내부에 있음',
      between: '사이',
      top: '상위',
      bottom: '하위',
    },
    validationErrors: {
      invalidNumber: '숫자만',
      invalidNumericRange: '"종료"는 "시작"보다 커야 합니다',
    },
    datetimeLevels: {
      /* Korean has no grammatical number — CLDR only defines "other", but every locale's
       * dictionary must share the same key shape, so the other suffixes mirror it too. */
      year: '년',
      year_one: '년',
      year_few: '년',
      year_many: '년',
      year_other: '년',
      quarter: '분기',
      quarter_one: '분기',
      quarter_few: '분기',
      quarter_many: '분기',
      quarter_other: '분기',
      month: '월',
      month_one: '월',
      month_few: '월',
      month_many: '월',
      month_other: '월',
      week: '주',
      week_one: '주',
      week_few: '주',
      week_many: '주',
      week_other: '주',
      day: '일',
      day_one: '일',
      day_few: '일',
      day_many: '일',
      day_other: '일',
      aggrigatedHour: '시간(집계)',
      aggrigatedMinutesRoundTo15: '15분(집계)',
    },
    relativeTypes: {
      last: '마지막',
      this: '이번',
      next: '다음',
    },
    datetimePositions: {
      before: '이전',
      after: '이후',
    },
    description: {
      selectedCount_one: '{{count}}개 선택됨',
      selectedCount_few: '{{count}}개 선택됨',
      selectedCount_many: '{{count}}개 선택됨',
      selectedCount_other: '{{count}}개 선택됨',
      accordingToCondition: '조건에 따름',
      range: '{{from}}부터 {{to}}까지',
      showing: '표시:',
    },
  },
  dataBrowser: {
    addFilter: '필터 추가',
    selectField: '필드 선택',
    configureFilter: '필터 구성',
    noResults: '결과 없음',
    searchPlaceholder: '검색',
    more: '더보기...',
    filter: '필터',
    addMeasure: '측정값 추가',
    formula: '수식',
  },
  pivotTable: {
    grandTotal: '총계',
    subTotal: '{{value}} 합계',
    limits: {
      baseNote:
        '합계는 대시보드 소유자가 설정한 경우 전체 데이터를 참조할 수 있습니다. 사용 가능한 경우 필터를 사용하여 표시할 행과 열을 줄일 수 있습니다.',
      rowsLimit: '피벗 테이블은 {{recordsCount}}개 레코드로 제한됩니다',
      columnsLimit: '피벗 테이블은 {{columnsCount}}개 열로 제한됩니다',
      columnsAndRowsLimit:
        '피벗 테이블은 {{recordsCount}}개 레코드와 {{columnsCount}}개 열로 제한됩니다',
    },
    headerFilter: {
      openFilter: '{{field}} 필터',
      openFilteredFilter: '{{field}} 필터링, 필터 적용됨',
      lockedNote: '대시보드 소유자가 잠금',
    },
  },
  dashboard: {
    toolbar: {
      undo: '실행 취소',
      redo: '다시 실행',
      cancel: '취소',
      apply: '적용',
      editLayout: '레이아웃 편집',
      viewMode: '보기 모드로 전환',
      showFilters: '필터 표시',
      hideFilters: '필터 숨기기',
      columns: '열',
      column: '열',
    },
    filtersPanel: {
      updateOnEveryChange: '변경시마다 업데이트',
    },
    updateBall: {
      caption: '업데이트',
    },
  },
  jumpToDashboard: {
    defaultCaption: '이동',
    jumpableTooltip: '이 위젯은 이동 가능합니다',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: '첫 번째 월',
      lastMonth: '마지막 월',
      previousMonth: '이전 월',
      nextMonth: '다음 월',
      previousGroup: '이전 그룹',
      nextGroup: '다음 그룹',
    },
  },
  filterTile: {
    menu: {
      lock: '잠금',
      unlock: '잠금 해제',
      lockGroup: '그룹 잠금',
      unlockGroup: '그룹 잠금 해제',
    },
    toggleSwitch: '필터 활성화/비활성화',
    linkedToWidget: {
      label: '필터 위젯에 연결됨',
      tooltip: '이 필터는 필터 패널에서 편집할 수 없습니다. 대시보드에서 직접 값을 변경하세요.',
      infoAriaLabel: '필터 위젯 연결 정보',
    },
    convertToWidget: {
      menuItem: '대시보드에 추가',
      dialog: {
        title: '대시보드에 추가',
        confirm: '추가',
        question: '그래도 추가하시겠습니까?',
        stem: '동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 다음과 같이 됩니다.',
        single: {
          makeRegular:
            '동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 일반 필터로 변환됩니다.',
          includeAll:
            "동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 '모두 포함' 필터로 변환됩니다.",
        },
        changes: {
          makeRegular: '일반 필터로 변환됩니다',
          includeAll: "'모두 포함' 필터로 변환됩니다",
        },
      },
    },
  },
  chart: {
    indicator: {
      label: '지표 차트',
    },
    visualization: {
      label: '데이터 시각화',
    },
    pivotTable: {
      label: '피벗 테이블',
    },
    table: {
      label: '데이터 테이블',
      totalRows: '합계: {{formattedCount}}행',
      rowsRange: '{{start}}-{{end}}행',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Sankey 차트에 {{stageCount}}단계가 있습니다. {{softLimit}}을 넘으면 다이어그램이 읽기 어려워지는 경우가 많습니다. 카테고리 열을 줄이거나 필터를 강화하세요.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: '전년 대비',
      vsPriorQuarter: '전분기 대비',
      vsPriorMonth: '전월 대비',
      vsPriorWeek: '전주 대비',
      vsPriorDay: '전일 대비',
      vsPriorPeriod: '이전 기간 대비',
      vsBaseline: '{{label}} 대비',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '목표의 {{percent}} ({{goalValue}})',
      toGo: '{{value}} 남음',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}}개 선택됨',
      latestOfSelected: '{{period}} · {{count}}개 중 최신',
    },
  },
  loadingOverlay: {
    label: '콘텐츠 로드 중',
  },
  queryDefinition: {
    showMorePills: '{{count}}개 더 표시',
    showLess: '간단히 표시',
    connectorBy: '기준',
    connectorWhere: '조건',
    tooltipType: '유형',
    tooltipColumn: '열',
    tooltipFormula: '수식',
    filterPill: {
      customFilter: '사용자 지정 필터',
      empty: '비어 있음',
      notEmpty: '비어 있지 않음',
      not: '{{value}} 제외',
      and: '및',
      or: '또는',
      moreValues: '{{values}} 외 {{count}}개',
      range: '{{from}} ~ {{to}}',
      fromToLatest: '{{from}} ~ 가장 늦은 날짜',
      earliestTo: '가장 이른 날짜 ~ {{to}}',
      dependentOn: '{{parents}}에 종속',
      dependentFilter: '종속 필터',
      text: {
        contains: '{{value}} 포함',
        startsWith: '{{value}}(으)로 시작',
        endsWith: '{{value}}(으)로 끝남',
        doesntEqual: '{{value}}와(과) 같지 않음',
        doesntStartWith: '{{value}}(으)로 시작하지 않음',
        doesntContain: '{{value}} 포함하지 않음',
        doesntEndWith: '{{value}}(으)로 끝나지 않음',
        like: '{{value}}와(과) 유사',
      },
      ranking: {
        top: '상위 {{count}}',
        bottom: '하위 {{count}}',
        by: '{{measure}} 기준 {{rank}}',
      },
      relative: {
        last: '지난 {{count}}{{unit}}',
        next: '다음 {{count}}{{unit}}',
        lastTo: '{{date}}까지 지난 {{count}}{{unit}}',
        nextFrom: '{{date}}부터 다음 {{count}}{{unit}}',
        includingCurrent: '{{period}}(현재 포함)',
        withOffset: '{{period}}, 오프셋 {{offset}}',
        today: '오늘',
        thisWeek: '이번 주',
        thisMonth: '이번 달',
        thisQuarter: '이번 분기',
        thisYear: '올해',
      },
      units: {
        year_one: '년',
        year_few: '년',
        year_many: '년',
        year_other: '년',
        quarter_one: '분기',
        quarter_few: '분기',
        quarter_many: '분기',
        quarter_other: '분기',
        month_one: '개월',
        month_few: '개월',
        month_many: '개월',
        month_other: '개월',
        week_one: '주',
        week_few: '주',
        week_many: '주',
        week_other: '주',
        day_one: '일',
        day_few: '일',
        day_many: '일',
        day_other: '일',
        hour_one: '시간',
        hour_few: '시간',
        hour_many: '시간',
        hour_other: '시간',
        minute_one: '분',
        minute_few: '분',
        minute_many: '분',
        minute_other: '분',
      },
    },
  },
  measures: {
    countShort: '{{level}} 개수',
    countDistinct: '고유 카운트',
    count: '모두 카운트',
    average: '평균',
    sum: '합',
    min: '최소',
    max: '최대',
    stdev: '표준 편차',
    median: '중앙값',
    variance: '분산',
  },
  browser: {
    searchPlaceholder: '검색',
    searchAriaLabel: '검색',
    clearSearch: '검색 지우기',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: '“{{query}}”과(와) 일치하는 항목이 없습니다',
    noItems: '표시할 항목이 없습니다',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: '이 필터와 일치하는 항목이 없습니다',
    clearFilters: '필터 지우기',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: '{{filter}} 검색',
      searchPlaceholder: '검색',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: '일치하는 항목 없음',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: '{{filter}} 지우기',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: '정렬 기준',
    },
    nothingSelected: '선택한 항목 없음',
    selectedCount_one: '{{count}}개 선택됨',
    selectedCount_few: '{{count}}개 선택됨',
    selectedCount_many: '{{count}}개 선택됨',
    selectedCount_other: '{{count}}개 선택됨',
    /** Name of the checkbox of an item that has no title. */
    selectItem: '항목 선택',
    clearSelection: '선택 해제',
    confirmButton: '선택',
    cancelButton: '취소',
    list: {
      nameColumn: '이름',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: '이 페이지의 모든 항목 선택',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: '오름차순 정렬됨',
      sortedDescending: '내림차순 정렬됨',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: '{{column}} 열 너비 조정',
    },
    view: {
      label: '보기',
      grid: '그리드 보기',
      list: '목록 보기',
    },
    pager: {
      label: '페이지',
      rowsPerPage: '페이지당 행 수:',
      previous: '이전',
      next: '다음',
      /** Name of a page number button. */
      goToPage: '{{page}}페이지',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{count}}개 중 {{from}}–{{to}}',
      range_few: '{{count}}개 중 {{from}}–{{to}}',
      range_many: '{{count}}개 중 {{from}}–{{to}}',
      range_other: '{{count}}개 중 {{from}}–{{to}}',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: '표시할 위젯이 없습니다',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: '이 필터와 일치하는 위젯이 없습니다',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: '데이터 소스',
        dashboard: '대시보드',
        widgetType: '위젯 유형',
        chartType: '차트 유형',
        owner: '작성자',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: '최근',
        lastModified: '마지막 수정',
        name: '이름',
        dashboard: '대시보드',
        author: '작성자',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: '차트',
        pivot: '피벗 테이블',
        text: '텍스트',
        filter: '필터',
        narrative: '내러티브',
        custom: '사용자 지정',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: '영역',
        areamap: '영역 지도',
        arearange: '영역 범위',
        bar: '가로 막대',
        boxplot: '상자 그림',
        calendarHeatmap: '캘린더 히트맵',
        column: '세로 막대',
        funnel: '깔때기',
        indicator: '지표',
        kpi: 'KPI',
        line: '꺾은선',
        pie: '원형',
        polar: '극좌표',
        sankey: '생키',
        scatter: '분산형',
        scattermap: '분산형 지도',
        streamgraph: '스트림그래프',
        sunburst: '선버스트',
        table: '테이블',
        treemap: '트리맵',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '위젯 {{count}}개 중 {{from}}–{{to}}',
      pageRange_few: '위젯 {{count}}개 중 {{from}}–{{to}}',
      pageRange_many: '위젯 {{count}}개 중 {{from}}–{{to}}',
      pageRange_other: '위젯 {{count}}개 중 {{from}}–{{to}}',
      selectedCount_one: '위젯 {{count}}개 선택됨',
      selectedCount_few: '위젯 {{count}}개 선택됨',
      selectedCount_many: '위젯 {{count}}개 선택됨',
      selectedCount_other: '위젯 {{count}}개 선택됨',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: '차원',
        measures: '측정값',
        dashboard: '대시보드',
        dataSource: '데이터 소스',
        author: '작성자',
        lastModified: '수정일',
      },
    },
  },
  measuresAgg: {
    countDistinct: '고유 개수',
    count: '개수',
    sum: '총',
    average: '평균',
    min: '최소',
    max: '최대',
    median: '중앙값',
    variance: '분산',
    stdev: '표준 편차',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: '통계',
        text: '텍스트',
        math: '수학',
        datetime: '날짜 및 시간',
        other: '기타',
      },
      args: {
        rExpression: 'R 식',
        aggregation: '집계',
        condition: '조건',
        continuous: '연속',
        cumulative: '누적',
        dateField: '날짜 필드',
        decimalPlaces: '소수 자릿수',
        degreesOfFreedom: '자유도',
        divisor: '제수',
        endDate: '종료 날짜',
        expression: '식',
        field: '필드',
        groupByField: '필드별로 그룹화',
        high: '상한',
        lambda: '람다',
        length: '길이',
        low: '하한',
        mean: '평균',
        newString: '새 문자열',
        numberOfDays: '일 수',
        numberOfHours: '시간 수',
        numberOfMinutes: '분 수',
        numberOfMonths: '개월 수',
        numberOfPeriods: '기간 수',
        numberOfQuarters: '분기 수',
        numberOfSeconds: '초 수',
        numberOfYears: '연 수',
        numericField: '숫자 필드',
        oldString: '이전 문자열',
        ordering: '순서 지정',
        power: '거듭제곱',
        rankType: '순위 유형',
        recycle: '재활용',
        result: '결과',
        standardDeviation: '표준 편차',
        startDate: '시작 날짜',
        startPosition: '시작 위치',
        text: '텍스트',
        valueIfFalse: '거짓인 경우 값',
        valueIfTrue: '참인 경우 값',
      },
      AVG: {
        name: '평균',
        description: '주어진 값의 평균을 계산합니다.',
        forms: {
          '1': '집계된 모든 "필드별로 그룹화" 구성원에서 집계 값의 평균을 반환합니다.',
        },
      },
      CONTRIBUTION: {
        name: '기여',
        description: '총계의 백분율을 계산합니다.',
      },
      CORREL: {
        name: '상관 관계',
        description: '두 숫자 필드의 상관 계수를 반환합니다.',
        forms: {
          '1': '다른 필드별로 그룹화된 두 숫자 필드의 상관 계수를 반환합니다.',
        },
      },
      COUNT: {
        name: '카운트',
        description: '주어진 값 내에서 고유한 값의 수를 계산합니다.',
        forms: {
          '1': '집계된 모든 "필드별로 그룹화" 구성원에서 고유한 집계 값의 수를 반환합니다.',
        },
      },
      DUPCOUNT: {
        name: '모두 카운트',
        description: '중복 항목을 포함하여 주어진 항목 목록의 실제 항목 카운트를 반환합니다.',
      },
      COVARP: {
        name: '공분산(모집단)',
        description: '숫자 필드 A 및 숫자 필드 B의 모집단 공분산을 반환합니다.',
        forms: {
          '1': '"필드별로 그룹화"에 따라 그룹화된, 두 집계의 모집단 공분산을 반환합니다.',
        },
      },
      COVAR: {
        name: '공분산(표본)',
        description: '숫자 필드 A 및 숫자 필드 B의 표본 공분산을 반환합니다.',
        forms: {
          '1': '"필드별로 그룹화"에 따라 그룹화된, 제공된 두 집계의 표본 공분산을 반환합니다.',
        },
      },
      EXPONDIST: {
        name: '지수 분포',
        description:
          '주어진 값 및 제공된 분포 매개변수 람다에 대한 지수 분포를 반환합니다. 누적: TRUE = 누적 분포 함수, FALSE = 확률 밀도 함수.',
      },
      INTERCEPT: {
        name: '절편',
        description: '제공된 일련의 x 및 y 값을 통해 선형 회귀선의 절편을 반환합니다.',
      },
      LARGEST: {
        name: '가장 큰 값',
        description: '필드에서 k번째로 큰 값을 반환합니다.',
      },
      MAX: {
        name: '최대값',
        description: '주어진 값 중 최대값을 반환합니다.',
        forms: {
          '1': '주어진 날짜 중 가장 늦은 날짜를 반환합니다.',
          '2': '집계된 모든 "필드별로 그룹화" 구성원에서 최대 집계 값을 반환합니다.',
        },
      },
      MEDIAN: {
        name: '중앙값',
        description: '주어진 값의 중앙값을 계산합니다.',
      },
      MIN: {
        name: '최소값',
        description: '주어진 값 중 최소값을 반환합니다.',
        forms: {
          '1': '주어진 날짜 중 가장 이른 날짜를 반환합니다.',
          '2': '집계된 모든 "필드별로 그룹화" 구성원에서 최소 집계 값을 반환합니다.',
        },
      },
      MODE: {
        name: '최빈값',
        description: '필드에서 가장 자주 발생하는 값을 반환합니다.',
      },
      NORMDIST: {
        name: '정규 분포',
        description:
          '주어진 값, 제공된 분포 평균 및 표준 편차에 대한 정규 분포를 반환합니다. 누적: TRUE = 누적 정규 분포 함수, FALSE = 정규 확률 밀도 함수.',
      },
      PERCENTILE: {
        name: '백분위수',
        description:
          '주어진 필드에서 k번째 백분위수 값을 반환합니다. k는 0~1(포함) 사이의 임의의 숫자입니다.',
        forms: {
          '1': '"필드별로 그룹화" 구성원에 대한 집계 값의 k번째 백분위수를 반환합니다. k는 0~1(포함) 사이의 임의의 숫자입니다.',
        },
      },
      POISSONDIST: {
        name: '포아송 분포',
        description:
          '주어진 값 및 제공된 분포 평균에 대한 포아송 분포를 반환합니다. 누적: TRUE = 누적 분포 함수, FALSE = 확률 질량 함수.',
      },
      QUARTILE: {
        name: '사분위수',
        description:
          '주어진 필드의 k번째 사분위수 값을 반환합니다.\nk = 0: 최소값을 반환합니다.\nk = 1: 제1사분위수(25번째 백분위수)를 반환합니다.\nk = 2: 중앙값(50번째 백분위수)을 반환합니다.\nk = 3: 제3사분위수(75번째 백분위수)를 반환합니다.\nk = 4: 최대값을 반환합니다.',
        forms: {
          '1': '주어진 숫자 식에서 "필드별로 그룹화" 구성원별로 k번째 사분위수 값을 반환합니다.',
        },
      },
      RANK: {
        name: '순위',
        description:
          '값의 목록에서 값의 순위를 반환합니다.\n"ASC/DESC" - 선택 사항. 기본적으로 정렬 순서는 오름차순입니다.\n"순위 유형" - 선택 사항. 기본적으로 유형은 표준 경쟁 순위("1224" 순위)입니다. 수정된 경쟁 순위("1334" 순위), 밀집된 순위("1223" 순위) 및 서수적 순위("1234" 순위)도 지원합니다.',
        forms: {
          '1': '값의 목록에서 값의 순위를 반환합니다.\n"ASC/DESC" - 선택 사항. 기본적으로 정렬 순서는 오름차순입니다.\n"순위 유형" - 선택 사항. 기본적으로 유형은 표준 경쟁 순위("1224" 순위)입니다. 수정된 경쟁 순위("1334" 순위), 밀집된 순위("1223" 순위) 및 서수적 순위("1234" 순위)도 지원합니다.\n"필드별로 그룹화 1", "필드별로 그룹화 2", … - 순위 파티션 필드입니다. 각 필드는 위젯의 차원이기도 해야 합니다.',
        },
      },
      SKEWP: {
        name: '왜도(모집단)',
        description:
          '모집단에서 주어진 값의 분포의 왜도를 반환합니다. "필드별로 그룹화"를 지정하면 그 구성원에 대한 집계 분포의 왜도를 반환합니다.',
        forms: {
          '1': '"필드별로 그룹화" 구성원에 대한 모집단의 집계 값 분포의 왜도를 반환합니다.',
        },
      },
      SKEW: {
        name: '왜도(표본)',
        description:
          '주어진 값(표본)의 분포의 왜도를 반환합니다. "필드별로 그룹화"를 지정하면 그 구성원에 대한 집계 분포의 왜도를 반환합니다.',
        forms: {
          '1': '"필드별로 그룹화" 구성원에 대한 집계 값 분포의 왜도를 반환합니다.',
        },
      },
      SLOPE: {
        name: '기울기',
        description:
          '제공된 일련의 x 및 y 값을 통해 선형 회귀선의 기울기를 반환합니다.\n참고: 날짜 및 시간 데이터 유형은 지원되지 않습니다. 이 유형을 사용자 정의 숫자 필드로 변환하세요.',
      },
      STDEVP: {
        name: '표준 편차(모집단)',
        description: '주어진 값(모집단)의 표준 편차를 반환합니다.',
      },
      STDEV: {
        name: '표준 편차(표본)',
        description: '주어진 값(표본)의 표준 편차를 반환합니다.',
      },
      TDIST: {
        name: 'T 분포',
        description:
          '주어진 값 및 제공된 자유도(≥ 1여야 함)에 대한 스튜던트 T-분포를 반환합니다. 누적: TRUE = 누적 분포 함수, FALSE = 확률 밀도 함수.',
      },
      VARP: {
        name: '분산(모집단)',
        description: '주어진 값(모집단)의 분산을 반환합니다.',
      },
      VAR: {
        name: '분산(표본)',
        description: '주어진 값(표본)의 분산을 반환합니다.',
      },
      CONCAT: {
        name: '연결',
        description: '두 개 이상의 개별 식을 하나의 통합된 식으로 병합합니다.',
      },
      CONTAINS: {
        name: '포함',
        description:
          '식에 텍스트가 포함되어 있으면 true를 반환합니다. IF 또는 CASE WHEN의 조건으로만 사용할 수 있습니다.',
      },
      ENDSWITH: {
        name: '끝 문자',
        description:
          '식이 텍스트로 끝나면 true를 반환합니다. IF 또는 CASE WHEN의 조건으로만 사용할 수 있습니다.',
      },
      LEFT: {
        name: '왼쪽',
        description: '식의 가장 왼쪽 문자를 길이만큼 반환합니다.',
      },
      LENGTH: {
        name: '길이',
        description: '식의 길이를 반환합니다.',
      },
      LIKE: {
        name: '패턴 일치',
        description:
          '식이 텍스트의 패턴과 일치하면 true를 반환합니다. 임의 개수의 문자에는 %를, 한 문자에는 _를 사용합니다. IF 또는 CASE WHEN의 조건으로만 사용할 수 있습니다.',
      },
      REPLACEALL: {
        name: '모두 바꾸기',
        description: '식에서 모든 이전 문자열을 새 문자열로 바꾼 결과를 반환합니다.',
      },
      RIGHT: {
        name: '오른쪽',
        description: '식의 가장 오른쪽 문자를 길이만큼 반환합니다.',
      },
      STARTSWITH: {
        name: '시작 문자',
        description:
          '식이 텍스트로 시작하면 true를 반환합니다. IF 또는 CASE WHEN의 조건으로만 사용할 수 있습니다.',
      },
      SUBSTRING: {
        name: '부분 문자열',
        description:
          '시작 위치에서 시작하는 식의 문자를 반환합니다. 길이를 생략하면 끝까지 모든 문자를 반환합니다. 첫 번째 문자의 위치는 1입니다.',
      },
      TOSTRING: {
        name: '문자열로 변환',
        description:
          '입력 값을 문자열 형식으로 변환합니다. 텍스트 필드는 변경되지 않고 반환됩니다.',
      },
      ABS: {
        name: '절대값',
        description: '주어진 값의 절대값을 계산합니다.',
      },
      ACOS: {
        name: 'Acos',
        description:
          '코사인이 주어진 숫자 식인 각도를 라디안 단위로 반환합니다. 아크코사인이라고도 합니다.',
        note: 'ACOS는 -1에서 1까지의 값만 받으므로 예에서는 합계 대신 수익 대비 비용의 비율을 사용합니다.',
      },
      ASIN: {
        name: 'Asin',
        description:
          '사인이 주어진 숫자 식인 각도를 라디안 단위로 반환합니다. 아크사인이라고도 합니다.',
        note: 'ASIN은 -1에서 1까지의 값만 받으므로 예에서는 합계 대신 수익 대비 비용의 비율을 사용합니다.',
      },
      ATAN: {
        name: 'Atan',
        description:
          '탄젠트가 주어진 숫자 식인 각도를 라디안 단위로 반환합니다. 아크탄젠트라고도 합니다.',
      },
      CEILING: {
        name: 'Ceiling',
        description: '가장 가까운 "1"의 배수로 올림한 숫자를 반환합니다.',
      },
      COS: {
        name: 'Cos',
        description: '주어진 각도의 삼각 코사인을 (라디안 단위로) 반환합니다.',
      },
      COSH: {
        name: 'Cosh',
        description: '주어진 값의 쌍곡선 코사인을 계산합니다.',
      },
      COT: {
        name: 'Cot',
        description: '주어진 각도의 삼각 코탄젠트를 (라디안 단위로) 반환합니다.',
      },
      EXP: {
        name: '지수',
        description: '주어진 값의 지수 값을 계산합니다.',
      },
      FLOOR: {
        name: '배수 내림',
        description: '가장 가까운 "1"의 배수로 내림한 숫자를 반환합니다.',
      },
      LN: {
        name: 'Ln',
        description: '주어진 값의 밑이 e인 로그를 반환합니다.',
      },
      LOG10: {
        name: 'Log10',
        description: '주어진 값의 밑이 10인 로그를 반환합니다.',
      },
      MOD: {
        name: 'Mod',
        description: '숫자를 제수로 나눈 후 나머지를 반환합니다.',
      },
      POWER: {
        name: '거듭제곱',
        description: '주어진 값을 거듭제곱한 값을 반환합니다.',
      },
      QUOTIENT: {
        name: '몫',
        description: '나눗셈의 정수 부분을 반환합니다.',
      },
      ROUND: {
        name: '반올림',
        description: '지정된 자릿수로 반올림한 숫자를 반환합니다.',
      },
      SIN: {
        name: 'Sin',
        description: '주어진 각도의 삼각 사인을 (라디안 단위로) 반환합니다.',
      },
      SINH: {
        name: 'Sinh',
        description: '주어진 값의 쌍곡선 사인을 계산합니다.',
      },
      SQRT: {
        name: '제곱근',
        description: '주어진 값의 제곱근을 반환합니다.',
      },
      SUM: {
        name: '합',
        description: '주어진 값의 총계를 계산합니다.',
        forms: {
          '1': '집계된 모든 "필드별로 그룹화" 구성원에서 집계 값의 총계를 반환합니다.',
        },
      },
      TAN: {
        name: 'Tan',
        description: '주어진 각도의 삼각 탄젠트를 (라디안 단위로) 반환합니다.',
      },
      TANH: {
        name: 'Tanh',
        description: '주어진 값의 쌍곡선 탄젠트를 계산합니다.',
      },
      ADDDAYS: {
        name: '일 더하기',
        description: '지정한 날짜/시간에 일 수를 더한 값을 반환합니다.',
      },
      ADDHOURS: {
        name: '시간 더하기',
        description: '지정한 날짜/시간에 시간 수를 더한 값을 반환합니다.',
      },
      ADDMINUTES: {
        name: '분 더하기',
        description: '지정한 날짜/시간에 분 수를 더한 값을 반환합니다.',
      },
      ADDMONTHS: {
        name: '월 더하기',
        description: '지정한 날짜/시간에 개월 수를 더한 값을 반환합니다.',
      },
      ADDQUARTERS: {
        name: '분기 더하기',
        description: '지정한 날짜/시간에 분기 수를 더한 값을 반환합니다.',
      },
      ADDSECONDS: {
        name: '초 더하기',
        description: '지정한 날짜/시간에 초 수를 더한 값을 반환합니다.',
      },
      ADDYEARS: {
        name: '연 더하기',
        description: '지정한 날짜/시간에 연 수를 더한 값을 반환합니다.',
      },
      CURRENTDATE: {
        name: '현재 날짜',
        description: '시간이 00:00:00으로 설정된 오늘 날짜를 반환합니다. 인수를 사용하지 않습니다.',
      },
      DDIFF: {
        name: '일 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 일 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
        calculatedDimension: {
          description: '시작 날짜 및 종료 날짜의 차이를 일 단위로 반환합니다.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          '이번 달의 데이터와 지난달의 데이터의 차이를 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: '현재 기간과 이전 기간 사이의 차이를 계산합니다.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          '이번 분기의 데이터와 지난 분기의 데이터의 차이를 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          '이번 주의 데이터와 지난주의 데이터의 차이를 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          '올해의 데이터와 지난해의 데이터의 차이를 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      GETDAY: {
        name: '일 가져오기',
        description: '지정한 날짜/시간의 일을 나타내는 정수를 반환합니다.',
      },
      GETHOUR: {
        name: '시간 가져오기',
        description: '지정한 날짜/시간의 시를 나타내는 정수를 반환합니다.',
      },
      GETMINUTE: {
        name: '분 가져오기',
        description: '지정한 날짜/시간의 분을 나타내는 정수를 반환합니다.',
      },
      GETMONTH: {
        name: '월 가져오기',
        description: '지정한 날짜/시간의 월을 나타내는 정수를 반환합니다.',
      },
      GETQUARTER: {
        name: '분기 가져오기',
        description: '지정한 날짜/시간의 분기를 나타내는 정수를 반환합니다.',
      },
      GETSECOND: {
        name: '초 가져오기',
        description: '지정한 날짜/시간의 초를 나타내는 정수를 반환합니다.',
      },
      GETYEAR: {
        name: '연 가져오기',
        description: '지정한 날짜/시간의 연도를 나타내는 정수를 반환합니다.',
      },
      GROWTH: {
        name: '성장',
        description:
          '시간 경과에 따른 성장 값을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n예:\n이번 달의 값이 12이고 지난 달에 값이 10이었던 경우 이번 달의 성장 값은 20%(0.2)입니다.\n계산: (12-10)/10 = 0.2.\n올해의 값이 80이고 지난해에 값이 100이었던 경우 올해의 성장 값은 -20%(-0.2)입니다.\n계산: (80 - 100)/100 = -0.2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          '지난달로부터 이번 달까지의 성장 값을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          '지난 분기로부터 이번 분기까지의 성장 값을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          '지난주로부터 이번 주까지의 성장 값을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          '지난해로부터 올해까지의 성장 값을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      GROWTHRATE: {
        name: '성장률',
        description:
          '시간 경과에 따른 성장률을 계산합니다. 사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n예:\n이번 달의 값이 12이고 지난 달에 값이 10이었던 경우 이번 달의 성장률은 12/10 = 120%(1.2)입니다.\n계산: 12/10 = 1.2.\n올해의 값이 80이고 지난해에 값이 100이었던 경우 올해의 성장률은 80/100 = 80%(0.8)입니다.\n계산: 80/100 = 0.8.',
      },
      HDIFF: {
        name: '시간 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 시간 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
        calculatedDimension: {
          description: '시작 날짜 및 종료 날짜의 차이를 시간 단위로 반환합니다.',
        },
      },
      MNDIFF: {
        name: '분 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 분 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
      },
      MDIFF: {
        name: '개월 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 개월 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
        calculatedDimension: {
          description: '시작 날짜 및 종료 날짜의 차이를 개월 단위로 반환합니다.',
        },
      },
      MTDAVG: {
        name: '월간 누적 평균',
        description:
          '월초부터 현재 기간 구성원까지의 누적 평균을 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도이면 0을 반환합니다.',
      },
      MTDSUM: {
        name: '월간 누적 합계',
        description:
          '월초부터 현재 기간 구성원까지의 누적 합계를 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도이면 0을 반환합니다.',
      },
      NEXT: {
        name: '다음',
        description:
          '현재 구성원으로부터 기간 수만큼 후인 날짜 필드의 기간 구성원을 반환합니다.\n이 함수는 범위 함수로만 작동하며 단독으로는 작동하지 않습니다.\n예에서는 현재 구성원으로부터 2개월 후의 값을 반환합니다.',
      },
      NOW: {
        name: '지금',
        description:
          '현재 기간의 값을 반환합니다. 일, 월, 분기 또는 연도를 지원합니다. Now 함수는 날짜 차원과 해당 수준을 받고 현재 쿼리 실행 시간과 일치하는 해당 차원의 모든 구성원을 반환합니다.\n참고: 이 함수는 범위 함수로만 작동하며 단독으로는 작동하지 않습니다.\n예에서는 현재 날짜의 값을 반환합니다.',
      },
      PASTDAY: {
        name: '전날',
        description: '어제의 값을 계산합니다.',
        forms: {
          '1': '전날의 날짜 값을 반환합니다.',
        },
      },
      PASTMONTH: {
        name: '지난달',
        description:
          '지난달 같은 기간의 값을 계산합니다.\n예:\n특정 날짜의 값을 확인하는 경우 지난달 같은 날의 값이 표시됩니다.',
        forms: {
          '1': '지난달 같은 기간의 날짜 값을 반환합니다.',
        },
      },
      PASTQUARTER: {
        name: '지난 분기',
        description:
          '지난 분기 같은 기간의 값을 계산합니다.\n예:\n특정 날짜의 값을 확인하는 경우 지난 분기 같은 날의 값이 표시됩니다.\n특정 달의 값을 확인하는 경우 지난 분기 같은 달의 값이 표시됩니다.',
        forms: {
          '1': '지난 분기 같은 기간의 날짜 값을 반환합니다.',
        },
      },
      PASTWEEK: {
        name: '지난주',
        description: '지난주 같은 기간의 값을 계산합니다.',
        forms: {
          '1': '지난주 같은 기간의 날짜 값을 반환합니다.',
        },
      },
      PASTYEAR: {
        name: '지난해',
        description:
          '지난해 같은 기간의 값을 계산합니다.\n예:\n특정 날짜의 값을 확인하는 경우 지난해 같은 날의 값이 표시됩니다.\n특정 달의 값을 확인하는 경우 지난해 같은 달의 값이 표시됩니다.',
        forms: {
          '1': '지난해 같은 기간의 날짜 값을 반환합니다.',
        },
      },
      PREV: {
        name: '이전',
        description:
          '현재 구성원으로부터 기간 수만큼 전인 날짜 필드의 기간 구성원을 반환합니다. 이 함수는 범위 함수로만 작동하며 단독으로는 작동하지 않습니다.\n예에서는 2개월 전의 값을 반환합니다.',
      },
      QDIFF: {
        name: '분기 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 분기 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
      },
      QTDAVG: {
        name: '분기 누적 평균',
        description:
          '분기초부터 현재 기간 구성원까지의 누적 평균을 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도이면 0을 반환합니다.',
      },
      QTDSUM: {
        name: '분기 누적 합계',
        description:
          '분기초부터 현재 기간 구성원까지의 누적 합계를 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도이면 0을 반환합니다.',
      },
      SDIFF: {
        name: '초 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 초 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
      },
      TODATETIME: {
        name: '날짜/시간으로 변환',
        description:
          '텍스트 값을 날짜/시간으로 변환합니다.\n허용되는 형식:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\n시간을 생략하면 00:00:00으로 설정됩니다.',
      },
      WTDAVG: {
        name: '주간 누적 평균',
        description:
          '주초부터 현재 기간 구성원까지의 누적 평균을 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도, 분기, 월이면 0을 반환합니다.',
      },
      WTDSUM: {
        name: '주간 누적 합계',
        description:
          '주초부터 현재 기간 구성원까지의 누적 합계를 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.\n활성 시간 분해도가 연도, 분기, 월이면 0을 반환합니다.',
      },
      YDIFF: {
        name: '연 차이',
        description:
          '시작 날짜 및 종료 날짜의 차이를 연 단위로 반환합니다.\n측정값에서는 AVG 등의 집계로 감싸세요.',
        calculatedDimension: {
          description: '시작 날짜 및 종료 날짜의 차이를 연 단위로 반환합니다.',
        },
      },
      YTDAVG: {
        name: '연간 누적 평균',
        description:
          '연초부터 현재 기간 구성원까지의 누적 평균을 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      YTDSUM: {
        name: '연간 누적 합계',
        description:
          '연초부터 현재 기간 구성원까지의 누적 합계를 반환합니다.\n사용될 시간 차원은 위젯/대시보드의 시간 분해도에 의해 결정됩니다.',
      },
      ALL: {
        name: '모두',
        description: '차원에 설정된 범위를 무시합니다.',
        note: '이 예에서는 Country 필터의 값과 관계없이 모든 국가의 매출을 읽습니다.',
      },
      CASE: {
        name: 'CASE',
        description:
          '참으로 평가된 첫 번째 조건의 결과를 반환합니다.\n참인 조건이 없으면 ELSE 결과가 정의된 경우 그 결과를 반환합니다.',
      },
      IF: {
        name: 'If',
        description:
          '조건이 참이면 "참인 경우 값"을, 조건이 거짓이면 "거짓인 경우 값"을 반환합니다. 중첩된 조건문이 지원됩니다.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          '식에 데이터가 포함되지 않은(Null) 경우 true를 반환합니다. 조건문을 작성할 때 조건으로 사용할 수 있습니다.',
        calculatedDimension: {
          description:
            '식이 비어 있으면(Null) true를, 값이 있으면 false를 반환합니다. CASE WHEN 또는 IF 문의 조건에서만 사용합니다.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          '식에 값이 있으면 true를, 비어 있으면(Null) false를 반환합니다. CASE WHEN 또는 IF 문의 조건에서만 사용합니다.',
      },
      BETWEEN: {
        name: '범위 내',
        description:
          '식이 하한 이상이고 상한 이하이면 true를, 그렇지 않으면 false를 반환합니다. 양 끝 값을 포함합니다. 숫자 및 날짜 필드에서 사용할 수 있으며, 하한이 상한보다 크면 false를 반환합니다. CASE WHEN 또는 IF 문의 조건에서만 사용합니다.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          '값이 있는(Null이 아닌) 첫 번째 식을 왼쪽에서 오른쪽 순서로 확인하여 반환합니다. 모두 비어 있으면(Null) Null을 반환합니다. 숫자, 텍스트 및 날짜 필드에서 사용할 수 있으며, 모든 인수는 같은 유형이어야 합니다. 마지막 인수만 상수 값일 수 있습니다.',
      },
      ORDERING: {
        name: '순서 지정',
        description:
          '행이 주어진 식에 따라 오름차순으로 정렬된 것처럼 각 행의 위치(1, 2, 3…)를 반환합니다.',
        note: '내림차순으로 정렬하려면 -1을 곱하세요. 값이 같으면 다음 식으로 순서를 정합니다. 모든 식이 집계되어야 합니다. 주로 RDOUBLE 및 RINT의 "순서 지정"으로 사용됩니다.',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          '집계를 R로 보내고, 집계에 대해 R 식을 실행한 다음, 각 행에 대해 실수 값을 반환합니다.\nR 식에서 args[[1]]은 첫 번째 집계, args[[2]]는 두 번째 집계이며, 이후도 마찬가지입니다. 코드는 행마다 하나의 값을 반환해야 합니다. ORDERING(…)으로 만든 "순서 지정"은 행이 R에 전달되기 전에 행을 정렬하며, 생략할 수 있습니다.',
        forms: {
          '1': '재활용: TRUE는 캐시된 결과를 재사용하고, FALSE는 R 식을 다시 실행합니다. 기본값은 TRUE입니다. R 식에 임의성이 포함된 경우 FALSE를 사용하세요.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          '집계를 R로 보내고, 집계에 대해 R 식을 실행한 다음, 각 행에 대해 정수 값을 반환합니다.\nR 식에서 args[[1]]은 첫 번째 집계, args[[2]]는 두 번째 집계이며, 이후도 마찬가지입니다. 코드는 행마다 하나의 값을 반환해야 합니다. ORDERING(…)으로 만든 "순서 지정"은 행이 R에 전달되기 전에 행을 정렬하며, 생략할 수 있습니다.',
        forms: {
          '1': '재활용: TRUE는 캐시된 결과를 재사용하고, FALSE는 R 식을 다시 실행합니다. 기본값은 TRUE입니다. R 식에 임의성이 포함된 경우 FALSE를 사용하세요.',
        },
      },
      RSUM: {
        name: '누적 합계',
        description:
          '측정값의 누적 합계: 위젯의 현재 정렬 순서에 따라 각 행의 값이 이전 행들의 값에 더해집니다.\n"행"에 차원이 두 개 이상 있으면 바깥쪽 차원의 값마다(예: 매년) 합계가 다시 시작됩니다.',
        forms: {
          '1': '연속: TRUE는 다시 시작하지 않고 "행"의 모든 차원에 걸쳐 합계를 계속 누적합니다. 기본값은 FALSE입니다.',
        },
      },
    },
    common: {
      cancel: '취소',
      close: '닫기',
      back: '뒤로',
      save: '저장',
      saving: '저장 중…',
      next: '다음',
      ok: '확인',
      apply: '적용',
      delete: '삭제',
      edit: '편집',
      expand: '펼치기',
      collapse: '접기',
      duplicate: '복제',
      manage: '관리',
      tryAgain: '다시 시도',
      showMore: '더 보기',
      showLess: '간단히 표시',
      notSet: '설정 안 됨',
      noDescription: '설명 없음',
      untitled: '(제목 없음)',
      customFormula: '사용자 지정 수식',
    },
    editor: {
      levels: {
        formula: '수식',
        editFormula: '수식 편집',
        editDetails: '세부 정보 편집',
        details: '세부 정보',
        setup: '설정',
        createFormula: '수식 만들기',
        createNewFormula: '새 수식 만들기',
        yourFormula: '내 수식',
        newFormula: '새 수식',
        saveAsShared: '공유 수식으로 저장',
        rankBy: '순위 기준',
        filter: '{{name}} 필터',
      },
      titleBar: {
        backTo: '{{name}}(으)로 돌아가기',
        backToFormula: '수식으로 돌아가기',
        backToYourFormula: '내 수식으로 돌아가기',
      },
      path: {
        flowName: '{{name}}:',
        folded: '중간 단계',
        showFolded: '중간 단계 표시',
      },
      errors: {
        saveFailed: '수식을 저장할 수 없습니다.',
        duplicateFailed: '수식을 복제할 수 없습니다.',
        nameTaken: '이름이 “{{name}}”인 수식이 이미 있습니다.',
      },
      placeholder: {
        measure: '표현식을 입력하세요...',
        calculatedDimension: '예: {{example}}',
      },
      loading: '수식 편집기 로드 중',
      resizePreview: '결과 미리 보기 크기 조정',
    },
    formulaCard: {
      toolbar: {
        title: '수식',
        undo: '실행 취소(Ctrl+Z)',
        redo: '다시 실행(Ctrl+Y)',
        format: '수식 서식 지정',
      },
      status: {
        valid: '유효함',
        empty: '빈 수식',
        errorCount_one: '오류 {{count}}개',
        errorCount_few: '오류 {{count}}개',
        errorCount_many: '오류 {{count}}개',
        errorCount_other: '오류 {{count}}개',
        errorWithMore_one: '{{message}} (외 {{count}}개)',
        errorWithMore_few: '{{message}} (외 {{count}}개)',
        errorWithMore_many: '{{message}} (외 {{count}}개)',
        errorWithMore_other: '{{message}} (외 {{count}}개)',
        invalidFormula: '잘못된 수식입니다.',
      },
    },
    catalog: {
      tabs: {
        functions: '함수',
        columns: '열',
        sharedFormulas: '공유 수식',
        sharedFormulasCompact: '수식',
      },
      functions: {
        search: '함수 검색',
        noMatch: '<query></query>에 해당하는 함수가 없습니다',
        noMatchHint: '함수 이름, 키워드, 그룹에서 검색합니다.',
      },
      columns: {
        search: '열 검색',
        noMatch: '열을 찾을 수 없음',
        aggregationsFor: '{{table}} {{column}}의 집계',
      },
      shared: {
        search: '공유 수식 검색',
        none: '아직 공유 수식이 없습니다.',
        noMatch: '<query></query>에 해당하는 공유 수식이 없습니다',
        editing: '편집 중',
        manageFormula: '{{name}} 관리',
      },
    },
    functionCard: {
      previousForm: '이전 구문',
      nextForm: '다음 구문',
      formOf: '{{current}}/{{total}}',
      example: '예시',
    },
    preview: {
      title: '결과 미리 보기',
      placeholder: '결과를 보려면 수식을 입력하세요',
      queryError: '수식을 실행할 수 없습니다(데이터 연결을 확인하세요)',
      queryErrorReason: '수식을 실행할 수 없습니다: {{reason}}',
      noValues: '수식이 값을 반환하지 않습니다',
      valueCount_one: '값 {{count}}개',
      valueCount_few: '값 {{count}}개',
      valueCount_many: '값 {{count}}개',
      valueCount_other: '값 {{count}}개',
      pageRange: '{{from}}~{{to}}',
      pageRangeOf: '{{total}}개 중 {{from}}~{{to}}',
      previousPage: '이전 페이지',
      nextPage: '다음 페이지',
    },
    ai: {
      prompt: {
        label: 'AI가 생성할 수식을 설명하세요',
        placeholder: '계산하려는 내용을 설명하세요…',
        generate: '생성',
        generating: '생성 중…',
        generatingFrom: '“{{prompt}}” 기반으로 생성 중…',
        stop: '중지',
      },
      suggestion: {
        title: 'AI 제안',
        notInserted: '아직 삽입되지 않음 · 읽기 전용',
        accept: '수락',
        reject: '거부',
        rejectHint: '거부 — 프롬프트 이전의 수식으로 복원',
      },
      explain: {
        button: '설명',
        hint: '현재 수식 설명',
        hintEmpty: '설명할 수식을 작성하세요',
        title: '이 수식의 작동 방식',
        busy: '설명하는 중…',
        close: '설명 닫기',
      },
      errors: {
        requestFailed: 'AI 요청이 실패했습니다.',
        notConnected: 'Sisense 인스턴스에 연결되어 있지 않습니다.',
        quotaExhausted: '이 인스턴스의 AI 사용 할당량이 소진되었습니다.',
        serviceStatus: 'AI 서비스가 "{{status}}" 상태를 반환했습니다.',
        emptyResponse: 'AI 서비스가 빈 응답을 반환했습니다.',
      },
    },
    engine: {
      completions: '자동 완성',
      selectionDeleted: '선택 영역 삭제됨',
    },
    token: {
      name: {
        label: '이 토큰 이름 바꾸기',
        hint: '이 토큰에 표시되는 이름입니다. 토큰이 가리키는 대상은 바뀌지 않습니다.',
      },
      rename: '이름 바꾸기',
      detach: '연결 해제',
      table: '테이블',
      column: '열',
      aggregation: {
        label: '집계',
        hint: '이 토큰이 열을 읽는 방식입니다. 변경해도 수식은 바뀌지 않습니다.',
      },
      filter: {
        label: '필터',
        add: '필터 추가',
        edit: '필터 편집',
        remove: '필터 제거',
      },
    },
    columns: {
      ungroupedTable: '열',
      aggregationGroup: {
        continuous: '연속',
        aggregated: '집계',
      },
      aggregation: {
        allItems: '모든 항목',
        sum: '합',
        countAll: '모두 카운트',
        countUnique: '고유 카운트',
        min: '최소',
        max: '최대',
        average: '평균',
        median: '중앙값',
        variance: '분산',
        standardDeviation: '표준 편차',
        years: '연도',
        quarters: '분기',
        months: '월',
        weeks: '주',
        days: '일',
        countOfYears: '연도 개수',
        countOfQuarters: '분기 개수',
        countOfMonths: '월 개수',
        countOfWeeks: '주 개수',
        countOfDays: '일 개수',
        time: '시간',
        everyMinute: '매분',
        roundTo15Min: '15분 단위로 반올림',
        roundTo30Min: '30분 단위로 반올림',
        hours: '시간 단위',
      },
    },
    filter: {
      scope:
        '<name>{{name}}</name> 토큰이 이 수식에서 읽는 값만 필터링하며, 수식의 나머지 부분은 필터링되지 않습니다.',
      waitingForRanking: '{{name}}의 순위 기준을 선택하면 적용할 수 있습니다.',
      appliesToTokenOnly: '이 토큰에만 적용됨',
      rankedBy: {
        editFormula: '순위 수식 편집',
        byFormula:
          '위 수식을 기준으로 {{name}}의 순위를 매깁니다 — 필드를 선택하면 이 수식이 대체됩니다',
        byField:
          '선택한 필드를 기준으로 {{name}}의 순위를 매깁니다 — 다른 집계는 더보기…, 수식은 fx를 사용하세요',
      },
    },
    validation: {
      unclosedBracket: '닫히지 않은 대괄호',
      unmatchedBracket: '짝이 맞지 않는 "]"',
      unmatchedParenthesis: '짝이 맞지 않는 ")"',
      unclosedParenthesis: '닫히지 않은 괄호',
      unknownFunction: '알 수 없는 함수 "{{name}}"',
      notInMeasure: '{{name}}은(는) 측정값에서 사용할 수 없습니다',
      notInCalculatedDimension: '{{name}}은(는) 계산된 차원에서 사용할 수 없습니다',
      unknownColumn: '알 수 없는 열 [{{name}}]',
      bareColumn: '{{name}}은(는) 열입니다. [{{name}}] 형식으로 작성하세요.',
    },
    sharedFormulas: {
      fields: {
        name: '이름',
        formula: '수식',
        description: '설명',
        aiContext: 'AI 컨텍스트',
        optional: '(선택 사항)',
      },
      save: {
        namePlaceholder: '예: 전년 대비 매출 성장률',
        descriptionPlaceholder: '이 수식이 무엇을 계산하고 언제 사용하는지 설명하세요…',
        aiContextPlaceholder:
          'AI 기능에 이 수식의 의미, 주의 사항, 우선 사용해야 하는 경우를 알려 주세요…',
        nameRequired: '이름은 필수입니다.',
        nameTooShort_one: '{{count}}자 이상 입력하세요.',
        nameTooShort_few: '{{count}}자 이상 입력하세요.',
        nameTooShort_many: '{{count}}자 이상 입력하세요.',
        nameTooShort_other: '{{count}}자 이상 입력하세요.',
        nameTooLong_one: '{{count}}자 이하로 입력하세요.',
        nameTooLong_few: '{{count}}자 이하로 입력하세요.',
        nameTooLong_many: '{{count}}자 이하로 입력하세요.',
        nameTooLong_other: '{{count}}자 이하로 입력하세요.',
        nameTaken: '{{dataSource}}에 이름이 “{{name}}”인 수식이 이미 있습니다.',
        charactersLeft_one: '{{count}}자 남음',
        charactersLeft_few: '{{count}}자 남음',
        charactersLeft_many: '{{count}}자 남음',
        charactersLeft_other: '{{count}}자 남음',
        charactersOver_one: '{{count}}자 초과',
        charactersOver_few: '{{count}}자 초과',
        charactersOver_many: '{{count}}자 초과',
        charactersOver_other: '{{count}}자 초과',
      },
      setup: {
        type: '유형',
        measure: '측정값',
        measureLine: '여러 행에 걸쳐 계산됩니다 — 합계, 평균, 개수 등.',
        calculatedDimension: '계산된 차원',
        calculatedDimensionLine: '각 행에 대해 계산됩니다 — 그룹화하거나 필터링할 때 사용할 값.',
        example: '예시',
        dataSource: '데이터 소스',
        searchPlaceholder: '데이터 소스 검색',
        dataSources: '데이터 소스 목록',
        loading: '데이터 소스 로드 중',
        loadFailed: '데이터 소스를 로드할 수 없습니다.',
        noDataSources:
          '수식을 작성할 수 있는 데이터 소스가 없습니다. 관리자에게 데이터 소스를 공유해 달라고 요청하세요.',
        noMatch: '“{{query}}”에 해당하는 데이터 소스가 없습니다.',
        live: '라이브',
      },
      manage: {
        label: '{{name}} 관리',
        editFormula: '공유 수식 편집',
        details: '세부 정보',
        editDetails: '세부 정보 편집',
        deleteFormula: '수식 삭제',
        duplicating: '복제 중…',
      },
      modified: {
        on: '수정일: {{date}}',
      },
      usedIn: {
        title: '사용 위치',
        titleWithTotal: '사용 위치({{total}})',
        dashboard: '대시보드',
        widget: '위젯',
        sharedFormula: '공유 수식',
        alert: '알림',
        open: '새 탭에서 {{name}} 열기',
        loading: '참조 로드 중',
        loadFailed: '이 수식을 참조하는 항목을 로드할 수 없습니다.',
        notUsed: '아직 사용되지 않습니다.',
        alerts: '알림',
        hiddenFormulas_one: '액세스할 수 없는 수식 {{count}}개',
        hiddenFormulas_few: '액세스할 수 없는 수식 {{count}}개',
        hiddenFormulas_many: '액세스할 수 없는 수식 {{count}}개',
        hiddenFormulas_other: '액세스할 수 없는 수식 {{count}}개',
        hiddenDashboards_one: '액세스할 수 없는 대시보드 {{count}}개',
        hiddenDashboards_few: '액세스할 수 없는 대시보드 {{count}}개',
        hiddenDashboards_many: '액세스할 수 없는 대시보드 {{count}}개',
        hiddenDashboards_other: '액세스할 수 없는 대시보드 {{count}}개',
        hiddenAlerts_one: '액세스할 수 없는 알림 {{count}}개',
        hiddenAlerts_few: '액세스할 수 없는 알림 {{count}}개',
        hiddenAlerts_many: '액세스할 수 없는 알림 {{count}}개',
        hiddenAlerts_other: '액세스할 수 없는 알림 {{count}}개',
      },
      delete: {
        title: '공유 수식 삭제',
        checking: '사용 위치 확인 중…',
        body: '<name></name> 수식이 라이브러리에서 제거됩니다. 이 작업은 실행 취소할 수 없습니다.',
        notUsed: '대시보드, 위젯, 알림 또는 다른 공유 수식에서 사용되지 않습니다.',
        usageUnknown:
          '사용 위치를 확인할 수 없습니다. 이 수식을 사용하는 모든 위치에는 현재 정의의 사본이 유지됩니다.',
        deleting: '삭제 중…',
        failed: '수식을 삭제할 수 없습니다. 다시 시도하세요.',
      },
      duplicate: {
        copyName: '{{name}}의 사본',
        copyNameNumbered: '{{name}}의 사본 ({{number}})',
      },
      off: {
        message: '공유 수식이 꺼져 있습니다. Sisense 관리자에게 켜 달라고 요청하세요.',
      },
      errors: {
        noConnection: '공유 수식을 사용하려면 Sisense 인스턴스와 데이터 소스에 연결해야 합니다.',
        turnedOff: '이 Sisense 인스턴스에서 공유 수식이 꺼져 있습니다.',
      },
    },
    usage: {
      dashboards_one: '대시보드 {{count}}개',
      dashboards_few: '대시보드 {{count}}개',
      dashboards_many: '대시보드 {{count}}개',
      dashboards_other: '대시보드 {{count}}개',
      widgets_one: '위젯 {{count}}개',
      widgets_few: '위젯 {{count}}개',
      widgets_many: '위젯 {{count}}개',
      widgets_other: '위젯 {{count}}개',
      formulas_one: '다른 공유 수식 {{count}}개',
      formulas_few: '다른 공유 수식 {{count}}개',
      formulas_many: '다른 공유 수식 {{count}}개',
      formulas_other: '다른 공유 수식 {{count}}개',
      alerts_one: '알림 {{count}}개',
      alerts_few: '알림 {{count}}개',
      alerts_many: '알림 {{count}}개',
      alerts_other: '알림 {{count}}개',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} 및 {{item}}',
      usedInKeepsCopy:
        '이 수식은 {{groups}}에서 사용됩니다. 각 위치에는 현재 정의의 사본이 유지되며 이 수식의 업데이트는 더 이상 반영되지 않습니다.',
      reach_one: '변경 사항은 이 수식을 사용하는 {{count}}개 위치에 적용됩니다',
      reach_few: '변경 사항은 이 수식을 사용하는 {{count}}개 위치에 적용됩니다',
      reach_many: '변경 사항은 이 수식을 사용하는 {{count}}개 위치에 적용됩니다',
      reach_other: '변경 사항은 이 수식을 사용하는 {{count}}개 위치에 적용됩니다',
      reachUnknown: '변경 사항은 이 수식이 사용되는 모든 위치에 적용됩니다',
    },
  },
};

export default [
  {
    language: 'ko-KR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
