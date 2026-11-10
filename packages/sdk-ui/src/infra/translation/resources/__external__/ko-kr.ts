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
    chartInvalidProps: '차트 유형에 대한 차트 props가 잘못되었습니다: {{chartType}}',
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
          unlock:
            '동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 잠금이 해제됩니다.',
          makeRegular:
            '동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 일반 필터로 변환됩니다.',
          includeAll:
            "동일한 설정의 필터 위젯은 구성할 수 없습니다. 이 필터를 대시보드에 추가하면 '모두 포함' 필터로 변환됩니다.",
        },
        changes: {
          unlock: '잠금이 해제됩니다',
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
};

export default [
  {
    language: 'ko-KR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
