/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Japanese language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisenseコンテキストが初期化されていません',
    restApiNotReady: 'REST APIが初期化されていません',
    componentRenderError: 'コンポーネントをレンダリングできません',
    sisenseContextNoAuthentication: '認証方法が指定されていません',
    pivotQueryHttpNotSupported:
      'このバージョンの Sisense では、ピボットテーブルのデータを HTTP で読み込めません',
    sisenseClient: {
      disposed: 'Sisense クライアントは破棄されています',
      incompatible:
        'Sisense クライアントは Compose SDK {{clientVersion}} で作成されましたが、プロバイダーは {{version}} です',
      urlMismatch:
        'url プロパティ ({{- url}}) が Sisense クライアントの URL ({{- clientUrl}}) と一致しません',
    },
    chartNoSisenseContext:
      'グラフのSisenseコンテキストが見つかりません。修正するには、コンポーネントをSisenseコンテキストプロバイダーでラップするか、props経由で既存のデータセットを提供してください。',
    widgetByIdNoSisenseContext:
      'ダッシュボードウィジェットのSisenseコンテキストが見つかりません。修正するには、コンポーネントをSisenseコンテキストプロバイダーでラップしてください。',
    widgetByIdInvalidIdentifier:
      'ダッシュボード{{dashboardOid}}からウィジェット{{widgetOid}}を取得できませんでした。 ' +
      'ダッシュボードウィジェットが存在し、アクセス可能であることを確認してください。',
    dashboardWidgetsInvalidIdentifiers:
      'ダッシュボード{{dashboardOid}}からダッシュボードウィジェットを取得できませんでした。 ' +
      'ダッシュボードが存在し、アクセス可能であることを確認してください。',
    dashboardWidgetQuery: {
      widgetNotFound: 'ウィジェット{{widgetId}}はダッシュボードにありません',
      unsupportedWidgetType:
        'タイプ{{widgetType}}のウィジェット{{widgetId}}にはクエリがありません。クエリがあるのはチャートとピボットテーブルのみです',
    },
    executeQueryNoSisenseContext:
      'クエリ実行のSisenseコンテキストが見つかりません。修正するには、コンポーネントをSisenseコンテキストプロバイダーでラップしてください。',
    executeQueryNoDataSource: 'クエリを実行するためのdataSourceが提供されていません',
    dataOptions: {
      noDimensionsAndMeasures:
        'ディメンションもメジャーも見つかりませんでした。データオプションには少なくとも1つのディメンションまたはメジャーが必要です。',
      attributeNotFound: 'データに属性"{{attributeName}}"が見つかりません',
      measureNotFound: 'データにメジャー"{{measureName}}"が見つかりません',
      filterAttributeNotFound: 'データにフィルター属性"{{attributeName}}"が見つかりません',
      highlightAttributeNotFound: 'データにハイライト属性"{{attributeName}}"が見つかりません',
    },
    optionsTranslation: {
      invalidStyleOptions: "'{{chartType}}'グラフのスタイルオプションが無効です",
      invalidInternalDataOptions:
        "'{{chartType}}'グラフのデータオプションが正しく変換されていません",
    },
    themeNotFound: '接続されたSisense環境にoid {{themeOid}}のテーマが見つかりません',
    paletteNotFound: "接続されたSisense環境にパレット'{{paletteName}}'が見つかりません",
    chartTypeNotSupported: 'グラフタイプ{{chartType}}はサポートされていません',
    tableNoColumns: "テーブルのデータオプションには 'columns' 配列が必要です",
    unsupportedWidgetType:
      'サポートされていないウィジェットタイプのプロップを抽出できません - {{widgetType}}',
    dashboardInvalidIdentifier:
      'ダッシュボード{{dashboardOid}}を取得できませんでした。ダッシュボードが存在し、現在のユーザーがアクセス可能であることを確認してください。',
    sharedFormula: {
      identifierExpected:
        '共有フォーミュラを取得できませんでした。oidまたはnameとdatasourceの両方を提供してください。 ' +
        '提供された値: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'oid {{oid}}で共有フォーミュラを取得できませんでした',
      failedToFetchByName:
        'name {{name}}とdataSource {{dataSource}}で共有フォーミュラを取得できませんでした',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: 不完全なプロパティ({{prop}})のため、ウィジェットをDTOに変換できません',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: タイプ{{chartType}}のウィジェットの保存はサポートされていません',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: ピボットウィジェットはメソッド{{methodName}}ではサポートされていません',
      textWidgetNotSupported:
        'WidgetModelTranslator: テキストウィジェットはメソッド{{methodName}}ではサポートされていません',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: テーブルウィジェットのみがメソッド{{methodName}}でサポートされています',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: ピボットウィジェットのみがメソッド{{methodName}}でサポートされています',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: テキストウィジェットのみがメソッド{{methodName}}でサポートされています',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: カスタムウィジェットのみがメソッド{{methodName}}でサポートされています',
      unsupportedWidgetType: 'サポートされていないウィジェットタイプ: {{widgetType}}',
      unsupportedFusionWidgetType: 'サポートされていないFusionウィジェットタイプ: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'フィルター関係に、提供されたフィルターで見つからなかったフィルター{{filterGuid}}が含まれています',
    invalidFilterType: '無効なフィルタータイプ。期待値: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "このデータソースでは、日時レベル'seconds'はサポートされていません",
    missingMenuRoot: '初期化されたメニュールートが見つかりません',
    missingModalRoot: '初期化されたモーダルルートが見つかりません',
    missingDataSource:
      "'dataSource'の値が見つかりません。明示的に提供するか、Sisenseコンテキストプロバイダーで'defaultDataSource'を指定する必要があります。",
    incorrectOnDataReadyHandler:
      "'onDataReady'ハンドラーは有効なデータオブジェクトを返す必要があります",
    emptyModel: '空のモデル',
    missingMetadata: 'メタデータが見つかりません',
    missingModelTitle: 'モデルタイトルが見つかりません',
    httpClientNotFound: 'HttpClientが見つかりません。',
    serverSettingsNotLoaded: 'サーバー設定の読み込みに失敗しました',
    requiredColumnMissing: '必要な列が見つかりません。{{hint}}',
    unexpectedChartType: '予期しないグラフタイプ: {{chartType}}',
    noRowNumColumn: 'データにrow num列がありません: {{columnName}}',
    tickIntervalCalculationFailed: 'ティック間隔を計算できません。日時粒度を指定してみてください。',
    polarChartDesignOptionsExpected: '極座標グラフには極座標グラフ用のデザインオプションが必要です',
    polarChartDesignOptionsNotExpected:
      '極座標以外のグラフには極座標グラフ用デザインオプションは不要です',
    indicatorInvalidRelativeSize: 'インジケーターグラフの相対サイズオプションが無効です',
    unsupportedMapType: 'サポートされていないマップタイプ: {{mapType}}',
    mapLoadingFailed: 'マップの読み込みに失敗しました',
    cascadingFilterOriginalNotFound:
      'カスケードフィルターの再組み立てでエラーが発生しました。元のカスケードフィルターが見つかりません',
    dashboardLoadFailed: 'ダッシュボードの読み込みに失敗しました。{{error}}',
    widgetLoadFailed: 'ウィジェットの読み込みに失敗しました。{{error}}',
    failedToAddWidget: 'ダッシュボードにウィジェットを追加できませんでした',
    widgetEmptyResponse: 'oid {{widgetOid}}のウィジェットに対する空の応答',
    dateFilterIncorrectOperator: '不正な演算子: {{operator}}',
    synchronizedFilterInvalidProps:
      '`useSynchronizedFilter`フックは、[non-null `filterFromProps`]または[`createEmptyFilter`関数]の少なくとも1つを取る必要があります',
    unexpectedCacheValue: '予期しないキャッシュ値',
    notAMembersFilter: 'フィルターはMembersFilterではありません',
    drilldownNoInitialDimension:
      'カスタムコンポーネントでドリルダウンを使用するには、初期ディメンションを指定する必要があります',
    otherWidgetTypesNotSupported: 'その他のウィジェットタイプはまだサポートされていません',
    dataBrowser: {
      dimensionNotFound: 'id {{dimensionId}}のディメンションが見つかりません',
      attributeNotFound: 'id {{attributeId}}の属性が見つかりません',
    },
    addFilterPopover: {
      noDataSources:
        'データソースが利用できません。ウィジェットで`dataSource`を定義するか、ダッシュボードレベルで`defaultDataSource`を定義してみてください。',
    },
    tabberInvalidConfiguration: 'Tabberウィジェットの設定が無効です',
  },
  notifications: {
    dismiss: '通知を閉じる',
    auth: {
      sessionExpiredTitle: 'セッションの期限切れ',
      sessionExpiredMessage:
        'セッションの有効期限が切れました。続行するには再度サインインしてください。',
      authenticationFailedTitle: '認証に失敗しました',
      authenticationFailedMessage:
        '指定された認証情報は Sisense インスタンスによって拒否されました。',
    },
    permission: {
      forbiddenTitle: 'アクセスが拒否されました',
      forbiddenMessage: 'このデータにアクセスする権限がありません。',
    },
    network: {
      unreachableTitle: '接続の問題',
      unreachableMessage: 'Sisense インスタンスに接続できませんでした。',
    },
    server: {
      errorTitle: 'サーバーエラー',
      errorMessage: 'Sisense インスタンスがエラーを返しました。後でもう一度お試しください。',
    },
    general: {
      requestFailedTitle: 'リクエストに失敗しました',
      requestFailedMessage: 'Sisense インスタンスへのリクエストが失敗しました。',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: '結果がありません',
  filters: 'フィルター',
  cancel: 'キャンセル',
  includeAll: 'すべて含める',
  formatting: {
    number: {
      abbreviations: {
        thousand: '(千)',
        million: '(百万)',
        billion: '(十億)',
        trillion: '(兆)',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'すべての項目',
    equals: '{{val}}に等しい',
    notEquals: '{{val}}に等しくない',
    lessThan: '{{val}}より小さい',
    lessThanOrEqual: '{{val}}以下',
    greaterThan: '{{val}}より大きい',
    greaterThanOrEqual: '{{val}}以上',
    between: '{{valA}}と{{valB}}の間',
    notBetween: '{{valA}}と{{valB}}の間ではない',
    top: '{{valB}}による上位{{valA}}',
    bottom: '{{valB}}による下位{{valA}}',
    is: '{{val}}です',
    isNot: '{{val}}ではありません',
    contains: '{{val}}を含む',
    notContains: `{{val}}を含まない`,
    startsWith: '{{val}}で始まる',
    notStartsWith: `{{val}}で始まらない`,
    endsWith: '{{val}}で終わる',
    notEndsWith: `{{val}}で終わらない`,
    like: '{{val}}に似ている',
    byMeasure: 'メジャー別',
    by: 'による',
  },
  dateFilter: {
    last: '過去',
    next: '次',
    from: '開始',
    to: '終了',
    count: 'カウント',
    select: '選択',
    today: '今日',
    days: '日',
    weeks: '週',
    months: '月',
    quarters: '四半期',
    years: '年',
    earliestDate: '最も早い日付',
    latestDate: '最も遅い日付',
    todayOutOfRange: '今日は利用可能な日付範囲外です',
    dateRange: {
      fromTo: '{{from}}から{{to}}まで',
      from: '{{val}}から',
      to: '{{val}}まで',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'ひげ',
      box: 'ボックス',
      min: '最小',
      median: '中央値',
      max: '最大',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: '合計の',
      of: 'の',
    },
  },
  advanced: {
    tooltip: {
      min: '下限',
      max: '上限',
      forecastValue: '予測値',
      forecast: '予測',
      trend: 'トレンド',
      trendLocalValue: 'ローカル値',
      confidenceInterval: '信頼区間',
      trendType: 'タイプ',
      trendDataKey: 'トレンドデータ',
      trendData: {
        min: '最小',
        max: '最大',
        median: '中央値',
        average: '平均',
      },
    },
  },
  arearange: {
    tooltip: {
      min: '最小',
      max: '最大',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'フィルターを設定',
    },
    switch: {
      disable: 'クリックして無効化',
      enable: 'クリックして有効化',
    },
    lock: {
      locked: 'ロック済み',
      lock: 'フィルターをロック',
      unlock: 'フィルターのロックを解除',
    },
    dateRange: {
      from: '開始',
      to: '終了',
      invertedFrom: '終了日より前の日付を入力してください',
      invertedTo: '開始日より後の日付を入力してください',
    },
    numberRange: {
      minimum: '最小',
      maximum: '最大',
      notSet: '未設定',
      clear: '{{field}}をクリア',
    },
    rank: {
      rankedBy: 'ランク付け基準: {{- field}}',
      rankedByLabel: 'ランク付け基準:',
      topBy: '上位{{valA}}の基準:',
      bottomBy: '下位{{valA}}の基準:',
      chooseRankedBy: 'ランク付けするフィールドを選択してください: フィルター設定 › ランク付け基準',
      direction: 'ランキングの方向',
      count: 'メンバー数',
    },
    selectedCount: '{{count}} 件選択',
    allExceptCount: '{{count}} 件を除くすべて',
    setupTitle: 'フィルターウィジェットを設定',
    setupSubtitle: 'ディメンションを設定し、フィルターの動作を構成します',
    emptySetup: 'フィルターを設定',
    conditionUnsupported: '条件はテキスト、数値、日付フィールドで利用できます',
    dateCondition: {
      onOrBefore: 'この日またはそれ以前',
      onOrAfter: 'この日またはそれ以降',
      includingCurrent: '現在を含む',
      includingCurrentLabel: '現在を含む',
      countMin: '1 以上の整数を入力してください',
      /**
       * Japanese is postpositional — the date comes before the operator (前/以前 etc.),
       *  the opposite of English word order; relative needs the attributive の.
       */
      summary: {
        current: '{{- operator}}{{- grain}}',
        relative: '{{- operator}}の{{- count}}{{- grain}}',
        // Front-loaded, like the date shape: 現在を含む過去の3日, not 過去の3日 現在を含む.
        relativeIncludingCurrent: '{{- includingCurrent}}{{- operator}}の{{- count}}{{- grain}}',
        date: '{{- date}}{{- operator}}',
      },
    },
    conditionNotRepresentable: 'この条件はここでは編集できません',
    controls: {
      findInList: 'リスト内を検索',
      enterValue: '値を入力...',
      noMatches: '一致する項目がありません',
      clearSelection: '選択をクリア',
      overflowCount: '+{{count}}',
      select: '選択',
      selectDateLevel: '日付レベルを選択',
      selectCondition: '条件を選択',
      selectConnector: 'AND/ORを選択',
      addCondition: '+ 条件を追加',
      fillOrRemoveCondition: '入力するか、条件を削除してください',
      rangeOrderError: '2つ目の値は1つ目より大きくする必要があります',
      betweenMin: '最小値',
      betweenMax: '最大値',
      increaseCount: '増やす',
      decreaseCount: '減らす',
      selectValues: '{{level}}を選択',
      clear: 'クリア',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: '値のオプション',
      moreValues_one: 'ほか {{count}} 件の値',
      moreValues_few: 'ほか {{count}} 件の値',
      moreValues_many: 'ほか {{count}} 件の値',
      moreValues_other: 'ほか {{count}} 件の値',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: '期間オプション',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'ほか {{count}} 件の期間',
      moreFrames_few: 'ほか {{count}} 件の期間',
      moreFrames_many: 'ほか {{count}} 件の期間',
      moreFrames_other: 'ほか {{count}} 件の期間',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        '使用できる期間がありません。他のフィルターがこれらの日付レベルをすでに使用しています。',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: '今日',
        yesterday: '昨日',
        tomorrow: '明日',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: '今週',
          month: '今月',
          quarter: '今四半期',
          year: '今年',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: '先週',
          week_few: '過去 {{count}} 週間',
          week_many: '過去 {{count}} 週間',
          week_other: '過去 {{count}} 週間',
          month_one: '先月',
          month_few: '過去 {{count}} か月',
          month_many: '過去 {{count}} か月',
          month_other: '過去 {{count}} か月',
          quarter_one: '前四半期',
          quarter_few: '過去 {{count}} 四半期',
          quarter_many: '過去 {{count}} 四半期',
          quarter_other: '過去 {{count}} 四半期',
          year_one: '昨年',
          year_few: '過去 {{count}} 年',
          year_many: '過去 {{count}} 年',
          year_other: '過去 {{count}} 年',
          day_few: '過去 {{count}} 日間',
          day_many: '過去 {{count}} 日間',
          day_other: '過去 {{count}} 日間',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: '来週',
          week_few: '今後 {{count}} 週間',
          week_many: '今後 {{count}} 週間',
          week_other: '今後 {{count}} 週間',
          month_one: '来月',
          month_few: '今後 {{count}} か月',
          month_many: '今後 {{count}} か月',
          month_other: '今後 {{count}} か月',
          quarter_one: '次の四半期',
          quarter_few: '今後 {{count}} 四半期',
          quarter_many: '今後 {{count}} 四半期',
          quarter_other: '今後 {{count}} 四半期',
          year_one: '来年',
          year_few: '今後 {{count}} 年',
          year_many: '今後 {{count}} 年',
          year_other: '今後 {{count}} 年',
          day_few: '今後 {{count}} 日間',
          day_many: '今後 {{count}} 日間',
          day_other: '今後 {{count}} 日間',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: '今週と先週',
          month: '今月と先月',
          quarter: '今四半期と前四半期',
          year: '今年と昨年',
        },
        thisAndNext: {
          week: '今週と来週',
          month: '今月と来月',
          quarter: '今四半期と次の四半期',
          year: '今年と来年',
        },
      },
    },
    calendar: {
      selectDates: '日付を選択',
      multipleDaysHint: '複数の日付を選択できます',
      formatError: '{{- format}} 形式で入力してください',
      nonexistent: 'この日付は存在しません',
      chooseDate: '日付の選択',
      chooseDates: '日付の選択',
      previousMonth: '前の月',
      nextMonth: '次の月',
      previousYear: '前の年',
      nextYear: '次の年',
      openCalendar: 'カレンダーを開く',
      clearDate: '日付をクリア',
    },
  },
  unsupportedFilterMessage: 'サポートされていないフィルター（データクエリに適用）',
  unsupportedFilter: 'サポートされていないフィルター{{filter}}',
  commonFilter: {
    clearSelectionButton: '選択範囲のクリア',
    selectMenuItem: '選択',
    unselectMenuItem: '選択解除',
  },
  customFilterTileMessage: 'カスタムフィルターでフィルタリング',
  filterRelations: {
    and: 'AND',
    or: 'OR',
    andOrFormulaApplied: 'AND/OR式が適用されました',
  },
  drilldown: {
    drillMenuItem: 'ドリル',
    breadcrumbsAllSuffix: 'すべて',
    breadcrumbsPrev: '前',
    breadcrumbsNext: '次へ',
    popover: {
      members: 'メンバー',
      table: 'テーブル',
      column: '列',
    },
  },
  widgetHeader: {
    addTitle: 'タイトルを追加',
    info: {
      details: 'ウィジェットの詳細',
      tooltip: 'クリックして詳細を表示',
    },
    chartTableToggle: {
      switchToTable: 'テーブルに切り替え',
      switchToChart: 'チャートに切り替え',
    },
    menu: {
      deleteWidget: 'ウィジェットの削除',
      duplicateWidget: 'ウィジェットの複製',
      renameWidget: 'ウィジェットの名前を変更',
      distributeEqualWidth: 'この行に均等に分配',
      download: 'ダウンロード',
      csvFile: 'CSV ファイル',
      excelFile: 'Excel ファイル',
      repeatRowsRecommended: '行を繰り返す（推奨）',
      mergeRows: '行を結合する',
    },
  },
  customWidgets: {
    registerPrompt:
      '不明なカスタムウィジェットタイプ: {{customWidgetType}}。このカスタムウィジェットを登録してください。',
  },
  narrativeWidget: {
    generate: 'ナレーションを生成',
    regenerate: '再生成',
    retry: '生成を再試行',
    disclaimer: 'コンテンツはAIによって提供されているため、エラーが発生する可能性があります。',
    updatedAt: '更新日時: {{timestamp}}',
    copy: 'クリップボードにコピー',
    copied: 'コピーしました',
    creditsUsed: 'AIクレジットの{{usagePercentage}}%が使用されました。',
    aiContextHint:
      'パフォーマンス向上のため、<br/><strong>AI コンテキスト</strong>を追加してください',
    noDataTitle: '利用可能なダッシュボードデータがありません',
    noDataDescription: 'ダッシュボードデータが利用可能になると、ナレーションを生成できます。',
    failedTitle: 'ナレーションを生成できません',
    failedDescription:
      'しばらくしてからもう一度お試しください。問題が解決しない場合は、管理者にお問い合わせください。',
    widgetUnavailable: 'このウィジェットは利用できなくなりました。',
  },
  ai: {
    analyticsChatbot: '分析チャットボット',
    dataTopics: 'データトピック',
    chatbotDescription:
      '分析チャットボットは、自然言語を使用してデータと対話するのに役立つように設計されています。',
    topicSelectPrompt: '探索したいトピックを選択してください:',
    preview: 'プレビュー',
    clearHistoryPrompt: 'このチャットをクリアしますか？',
    config: {
      inputPromptText: '質問をするか、"/"を入力してアイデアを得る',
      welcomeText: '分析アシスタントへようこそ！データを探索し、洞察を得るお手伝いをします。',
      suggestionsWelcomeText: 'よくある質問:',
    },
    buttons: {
      insights: '洞察',
      correctResponse: '正しい応答',
      incorrectResponse: '間違った応答',
      clearChat: 'チャットをクリア',
      refresh: '更新',
      readMore: 'さらに表示',
      collapse: '折りたたむ',
      yes: 'はい',
      no: 'いいえ',
      seeMore: 'もっと見る',
      generateNarrative: 'AIナレーションを生成',
      hideNarrative: 'AIナレーションを非表示',
    },
    disclaimer: {
      poweredByAi:
        'コンテンツはAIによって提供されているため、予期しない結果やエラーが発生する可能性があります。',
      rateRequest: '改善のため、応答を評価してください！',
    },
    errors: {
      chatUnavailable: 'チャットは利用できません。後でもう一度お試しください。',
      fetchHistory:
        '問題が発生し、チャットスレッドを取得できませんでした。最初からやり直しましょう！',
      recommendationsNotAvailable: '推奨事項は現在利用できません。数分後にもう一度お試しください。',
      insightsNotAvailable: '利用可能な洞察がありません。',
      VectorDBEmptyResponseError:
        'AI設定の準備ができていません。数分待ってからもう一度お試しください。',
      LlmBadConfigurationError:
        'LLM設定が間違っています。管理者に連絡してLLMプロバイダー設定を更新してください。',
      ChartTypeUnsupportedError: '要求されたグラフタイプはサポートされていません。',
      BlockedByLlmContentFiltering:
        'この質問はコンテンツ管理ポリシーによってブロックされています。別の質問をお試しください。',
      LlmContextLengthExceedsLimitError:
        'メッセージの長さ制限に達したようです。この会話をクリアしてください。',
      UserPromptExeedsLimitError:
        'プロンプトが制限を超えています。質問を言い換えて、より短いプロンプトを使用してください。',
      unexpectedChatResponse:
        '申し訳ございません。問題が発生しました。後でもう一度お試しください。または、別の質問をお試しください。',
      unexpected: '申し訳ございません。問題が発生しました。後でもう一度お試しください。',
      unknownResponse: '不明なresponseTypeを受信しました。生の応答=',
      invalidInput: '無効な入力',
      noAvailableDataTopics: '提供されたデータモデルまたはパースペクティブのいずれも利用できません',
      failedToFetchCreditBalance: 'クレジット残高の取得に失敗しました',
    },
    quota: {
      exceededErrorTitle: 'AIの応答は現在利用できません。',
      exceededErrorDescription:
        '会社の月次AIクォータに達しました。クォータは次の月次使用サイクルで自動的に更新されます。',
      warningDescription: '会社の月次AIクォータの{{usagePercentage}}%を使用しました。',
    },
  },
  attribute: {
    datetimeName: {
      years: '{{columnName}}の年',
      quarters: '{{columnName}}の四半期',
      months: '{{columnName}}の月',
      weeks: '{{columnName}}の週',
      days: '{{columnName}}の日',
      hours: '{{columnName}}の時間',
      minutes: '{{columnName}}の分',
    },
  },
  filterEditor: {
    buttons: {
      apply: '適用',
      cancel: 'キャンセル',
      selectAll: 'すべて選択',
      clearAll: 'すべてクリア',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'すべての値が表示されていません。リストを下にスクロールして残りの値を読み込んでください。下の「ではない」条件を使用して特定の値を除外することもできます。',
    },
    labels: {
      includeAll: 'すべて含める（フィルター適用なし）',
      allowMultiSelection: 'リストの複数選択を許可',
      from: '開始',
      to: '終了',
      includeCurrent: '現在を含む',
      rankedBy: 'ランク付け基準',
      selectField: 'フィールドを選択',
    },
    placeholders: {
      selectFromList: 'リストから選択',
      enterEntry: 'エントリを入力...',
      enterValue: '値を入力...',
      select: '選択',
    },
    conditions: {
      exclude: 'ではない',
      contains: '含む',
      notContain: '含まない',
      startsWith: 'で始まる',
      notStartsWith: 'で始まらない',
      endsWith: 'で終わる',
      notEndsWith: 'で終わらない',
      equals: '等しい',
      notEquals: '等しくない',
      isEmpty: '空です',
      isNotEmpty: '空ではありません',
      lessThan: 'より小さい',
      lessThanOrEqual: '以下',
      greaterThan: 'より大きい',
      greaterThanOrEqual: '以上',
      isWithin: '以内',
      between: '範囲',
      top: '上位',
      bottom: '下位',
    },
    validationErrors: {
      invalidNumber: '数字のみ',
      invalidNumericRange: '"終了"は"開始"より大きい必要があります',
    },
    datetimeLevels: {
      /* Japanese has no grammatical number — CLDR only defines "other", but every locale's
       * dictionary must share the same key shape, so the other suffixes mirror it too. */
      year: '年',
      year_one: '年',
      year_few: '年',
      year_many: '年',
      year_other: '年',
      quarter: '四半期',
      quarter_one: '四半期',
      quarter_few: '四半期',
      quarter_many: '四半期',
      quarter_other: '四半期',
      month: '月',
      month_one: '月',
      month_few: '月',
      month_many: '月',
      month_other: '月',
      week: '週',
      week_one: '週',
      week_few: '週',
      week_many: '週',
      week_other: '週',
      day: '日',
      day_one: '日',
      day_few: '日',
      day_many: '日',
      day_other: '日',
      aggrigatedHour: '時間（集計）',
      aggrigatedMinutesRoundTo15: '15分（集計）',
    },
    relativeTypes: {
      last: '最後',
      this: 'この',
      next: '次',
    },
    datetimePositions: {
      before: '前',
      after: '後',
    },
    description: {
      selectedCount_one: '{{count}} 件選択',
      selectedCount_few: '{{count}} 件選択',
      selectedCount_many: '{{count}} 件選択',
      selectedCount_other: '{{count}} 件選択',
      accordingToCondition: '条件に従う',
      range: '{{from}} から {{to}}',
      showing: '表示:',
    },
  },
  dataBrowser: {
    addFilter: 'フィルターを追加',
    selectField: 'フィールドを選択',
    configureFilter: 'フィルターを設定',
    noResults: '結果なし',
    searchPlaceholder: '検索',
    more: 'もっと...',
    filter: 'フィルター',
    addMeasure: 'メジャーを追加',
    formula: '数式',
  },
  pivotTable: {
    grandTotal: '総計',
    subTotal: '{{value}}合計',
    limits: {
      baseNote:
        '合計は、ダッシュボード所有者が設定した場合、完全なデータを参照する場合があります。利用可能な場合、フィルターを使用して表示する行と列を減らすことができます。',
      rowsLimit: 'ピボットテーブルは{{recordsCount}}レコードに制限されています',
      columnsLimit: 'ピボットテーブルは{{columnsCount}}列に制限されています',
      columnsAndRowsLimit:
        'ピボットテーブルは{{recordsCount}}レコードと{{columnsCount}}列に制限されています',
    },
    headerFilter: {
      openFilter: '{{field}} をフィルター',
      openFilteredFilter: '{{field}} をフィルター（フィルター適用中）',
      lockedNote: 'ダッシュボードの所有者によってロックされています',
    },
  },
  dashboard: {
    toolbar: {
      undo: '元に戻す',
      redo: 'やり直す',
      cancel: 'キャンセル',
      apply: '適用',
      editLayout: 'レイアウトを編集',
      viewMode: '表示モードに切り替え',
      showFilters: 'フィルターを表示',
      hideFilters: 'フィルターを非表示',
      columns: '列',
      column: '列',
    },
    filtersPanel: {
      updateOnEveryChange: '変更のたびに更新',
    },
    updateBall: {
      caption: '更新',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'ジャンプ',
    jumpableTooltip: 'このウィジェットはジャンプ可能です',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: '最初の月',
      lastMonth: '最後の月',
      previousMonth: '前の月',
      nextMonth: '次の月',
      previousGroup: '前のグループ',
      nextGroup: '次のグループ',
    },
  },
  filterTile: {
    menu: {
      lock: 'ロック',
      unlock: 'ロック解除',
      lockGroup: 'グループをロック',
      unlockGroup: 'グループをロック解除',
    },
    toggleSwitch: 'フィルターを有効/無効にする',
    linkedToWidget: {
      label: 'フィルターウィジェットにリンク済み',
      tooltip:
        'このフィルターはフィルターパネルから編集できません。ダッシュボードで直接値を変更してください。',
      infoAriaLabel: 'フィルターウィジェットへのリンクに関する情報',
    },
    convertToWidget: {
      menuItem: 'ダッシュボードに追加',
      dialog: {
        title: 'ダッシュボードに追加',
        confirm: '追加',
        question: 'それでも追加しますか？',
        stem: '同じ設定のフィルターウィジェットは構成できません。このフィルターをダッシュボードに追加すると、次のようになります。',
        single: {
          makeRegular:
            '同じ設定のフィルターウィジェットは構成できません。このフィルターをダッシュボードに追加すると、通常のフィルターに変換されます。',
          includeAll:
            '同じ設定のフィルターウィジェットは構成できません。このフィルターをダッシュボードに追加すると、「すべて含める」フィルターに変換されます。',
        },
        changes: {
          makeRegular: '通常のフィルターに変換されます',
          includeAll: '「すべて含める」フィルターに変換されます',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'インジケーターチャート',
    },
    visualization: {
      label: 'データの可視化',
    },
    pivotTable: {
      label: 'ピボットテーブル',
    },
    table: {
      label: 'データテーブル',
      totalRows: '合計: {{formattedCount}} 行',
      rowsRange: '{{start}}〜{{end}}行',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'サンキー図のステージ数は{{stageCount}}です。{{softLimit}}を超えると図が読みにくくなることがよくあります。カテゴリ列を減らすか、フィルターを厳しくしてください。',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: '前年比',
      vsPriorQuarter: '前四半期比',
      vsPriorMonth: '前月比',
      vsPriorWeek: '前週比',
      vsPriorDay: '前日比',
      vsPriorPeriod: '前期比',
      vsBaseline: '{{label}}比',
      withBaseline: '{{label}}（{{baseline}}）',
    },
    target: {
      ofGoal: '目標の{{percent}}（{{goalValue}}）',
      toGo: '残り{{value}}',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} 件選択',
      latestOfSelected: '{{period}} · {{count}} 件中の最新',
    },
  },
  loadingOverlay: {
    label: 'コンテンツを読み込み中',
  },
  queryDefinition: {
    showMorePills: 'あと{{count}}件を表示',
    showLess: '表示を減らす',
    connectorBy: '別',
    connectorWhere: '条件',
    tooltipType: 'タイプ',
    tooltipColumn: '列',
    tooltipFormula: '数式',
    filterPill: {
      customFilter: 'カスタムフィルター',
      empty: '空',
      notEmpty: '空ではない',
      not: '{{value}}以外',
      and: 'かつ',
      or: 'または',
      moreValues: '{{values}} 他{{count}}件',
      range: '{{from}}～{{to}}',
      fromToLatest: '{{from}}～最も遅い日付',
      earliestTo: '最も早い日付～{{to}}',
      dependentOn: '{{parents}}に依存',
      dependentFilter: '依存フィルター',
      text: {
        contains: '{{value}}を含む',
        startsWith: '{{value}}で始まる',
        endsWith: '{{value}}で終わる',
        doesntEqual: '{{value}}と等しくない',
        doesntStartWith: '{{value}}で始まらない',
        doesntContain: '{{value}}を含まない',
        doesntEndWith: '{{value}}で終わらない',
        like: '{{value}}に類似',
      },
      ranking: {
        top: '上位{{count}}',
        bottom: '下位{{count}}',
        by: '{{measure}}による{{rank}}',
      },
      relative: {
        last: '過去{{count}}{{unit}}',
        next: '今後{{count}}{{unit}}',
        lastTo: '{{date}}までの過去{{count}}{{unit}}',
        nextFrom: '{{date}}からの{{count}}{{unit}}',
        includingCurrent: '{{period}}（現在を含む）',
        withOffset: '{{period}}、オフセット{{offset}}',
        today: '今日',
        thisWeek: '今週',
        thisMonth: '今月',
        thisQuarter: '今四半期',
        thisYear: '今年',
      },
      units: {
        year_one: '年',
        year_few: '年',
        year_many: '年',
        year_other: '年',
        quarter_one: '四半期',
        quarter_few: '四半期',
        quarter_many: '四半期',
        quarter_other: '四半期',
        month_one: 'か月',
        month_few: 'か月',
        month_many: 'か月',
        month_other: 'か月',
        week_one: '週間',
        week_few: '週間',
        week_many: '週間',
        week_other: '週間',
        day_one: '日',
        day_few: '日',
        day_many: '日',
        day_other: '日',
        hour_one: '時間',
        hour_few: '時間',
        hour_many: '時間',
        hour_other: '時間',
        minute_one: '分',
        minute_few: '分',
        minute_many: '分',
        minute_other: '分',
      },
    },
  },
  measures: {
    countShort: '{{level}}の件数',
    countDistinct: '一意をカウント',
    count: 'すべてカウント',
    average: '平均',
    sum: '合計',
    min: '最小',
    max: '最大',
    stdev: '標準偏差',
    median: '中央値',
    variance: '分散',
  },
  browser: {
    searchPlaceholder: '検索',
    searchAriaLabel: '検索',
    clearSearch: '検索をクリア',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: '「{{query}}」に一致する項目はありません',
    noItems: '表示する項目がありません',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'これらのフィルターに一致する項目はありません',
    clearFilters: 'フィルターをクリア',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: '{{filter}}を検索',
      searchPlaceholder: '検索',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: '一致する項目がありません',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: '{{filter}}をクリア',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: '並べ替え',
    },
    nothingSelected: '何も選択されていません',
    selectedCount_one: '{{count}} 件選択中',
    selectedCount_few: '{{count}} 件選択中',
    selectedCount_many: '{{count}} 件選択中',
    selectedCount_other: '{{count}} 件選択中',
    /** Name of the checkbox of an item that has no title. */
    selectItem: '項目を選択',
    clearSelection: '選択をクリア',
    confirmButton: '選択',
    cancelButton: 'キャンセル',
    list: {
      nameColumn: '名前',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'このページのすべてを選択',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: '昇順で並べ替え済み',
      sortedDescending: '降順で並べ替え済み',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: '{{column}} 列の幅を変更',
    },
    view: {
      label: '表示',
      grid: 'グリッド表示',
      list: 'リスト表示',
    },
    pager: {
      label: 'ページ',
      rowsPerPage: 'ページあたりの行数:',
      previous: '前へ',
      next: '次へ',
      /** Name of a page number button. */
      goToPage: '{{page}} ページ',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{count}} 件中 {{from}}–{{to}} 件',
      range_few: '{{count}} 件中 {{from}}–{{to}} 件',
      range_many: '{{count}} 件中 {{from}}–{{to}} 件',
      range_other: '{{count}} 件中 {{from}}–{{to}} 件',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: '表示するウィジェットがありません',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'これらのフィルターに一致するウィジェットはありません',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'データソース',
        dashboard: 'ダッシュボード',
        widgetType: 'ウィジェットの種類',
        chartType: 'チャートの種類',
        owner: '作成者',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: '最近',
        lastModified: '最終更新日',
        name: '名前',
        dashboard: 'ダッシュボード',
        author: '作成者',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'チャート',
        pivot: 'ピボットテーブル',
        text: 'テキスト',
        filter: 'フィルター',
        narrative: 'ナラティブ',
        custom: 'カスタム',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'エリア',
        areamap: 'エリアマップ',
        arearange: 'エリア範囲',
        bar: '横棒',
        boxplot: '箱ひげ図',
        calendarHeatmap: 'カレンダーヒートマップ',
        column: '縦棒',
        funnel: 'ファネル',
        indicator: 'インジケーター',
        kpi: 'KPI',
        line: '折れ線',
        pie: '円',
        polar: '極座標',
        sankey: 'サンキー',
        scatter: '散布図',
        scattermap: '散布図マップ',
        streamgraph: 'ストリームグラフ',
        sunburst: 'サンバースト',
        table: 'テーブル',
        treemap: 'ツリーマップ',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{count}} 件中 {{from}}–{{to}} 件のウィジェット',
      pageRange_few: '{{count}} 件中 {{from}}–{{to}} 件のウィジェット',
      pageRange_many: '{{count}} 件中 {{from}}–{{to}} 件のウィジェット',
      pageRange_other: '{{count}} 件中 {{from}}–{{to}} 件のウィジェット',
      selectedCount_one: '{{count}} 件のウィジェットを選択中',
      selectedCount_few: '{{count}} 件のウィジェットを選択中',
      selectedCount_many: '{{count}} 件のウィジェットを選択中',
      selectedCount_other: '{{count}} 件のウィジェットを選択中',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'ディメンション',
        measures: 'メジャー',
        dashboard: 'ダッシュボード',
        dataSource: 'データソース',
        author: '作成者',
        lastModified: '更新日',
      },
    },
  },
  measuresAgg: {
    countDistinct: 'ユニーク数',
    count: '件数',
    sum: '合計',
    average: '平均',
    min: '最小',
    max: '最大',
    median: '中央値',
    variance: '分散',
    stdev: '標準偏差',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: '統計',
        text: 'テキスト',
        math: '数学',
        datetime: '日時',
        other: 'その他',
      },
      args: {
        rExpression: 'R 式',
        aggregation: '集計',
        condition: '条件',
        continuous: '続行',
        cumulative: '累積',
        dateField: '日付フィールド',
        decimalPlaces: '小数点以下の桁数',
        degreesOfFreedom: '自由度',
        divisor: '除数',
        endDate: '終了日',
        expression: '式',
        field: 'フィールド',
        groupByField: 'フィールド別グループ分け',
        high: '上限',
        lambda: 'λ',
        length: '長さ',
        low: '下限',
        mean: '平均値',
        newString: '新しい文字列',
        numberOfDays: '日数',
        numberOfHours: '時間数',
        numberOfMinutes: '分数',
        numberOfMonths: '月数',
        numberOfPeriods: '期間数',
        numberOfQuarters: '四半期数',
        numberOfSeconds: '秒数',
        numberOfYears: '年数',
        numericField: '数値フィールド',
        oldString: '古い文字列',
        ordering: '並び順',
        power: '指数',
        rankType: 'ランクの種類',
        recycle: 'リサイクル',
        result: '結果',
        standardDeviation: '標準偏差',
        startDate: '開始日',
        startPosition: '開始位置',
        text: 'テキスト',
        valueIfFalse: '偽の場合の値',
        valueIfTrue: '真の場合の値',
      },
      AVG: {
        name: '平均',
        description: '所定の値の平均値を計算します。',
        forms: {
          '1': '集計されたすべてのフィールド別グループ分けのメンバーから集計値の平均値を返します。',
        },
      },
      CONTRIBUTION: {
        name: '貢献度',
        description: '合計の割合（パーセンテージ）を計算します。',
      },
      CORREL: {
        name: '相関',
        description: '2つの数値フィールドの相関係数を返します。',
        forms: {
          '1': '別のフィールドでグループ化された2つの数値フィールドの相関係数を返します。',
        },
      },
      COUNT: {
        name: 'COUNT',
        description: '所定の値内の一意の値の数をカウントします。',
        forms: {
          '1': '集計されたすべてのフィールド別グループ分けのメンバーから、一意の集計値の数を返します。',
        },
      },
      DUPCOUNT: {
        name: 'すべてカウント',
        description: '所定の項目リストの実際の項目数を重複も含めて返します。',
      },
      COVARP: {
        name: '共分散（母集団）',
        description: '数値フィールド A と数値フィールド B の母集団の共分散を返します。',
        forms: {
          '1': '2つの集計の母集団の共分散を、フィールド別グループ分けでグループ化して返します。',
        },
      },
      COVAR: {
        name: '共分散（標本）',
        description: '数値フィールド A と数値フィールド B の標本共分散を返します。',
        forms: {
          '1': '所定の2つの集計の標本共分散を、フィールド別グループ分けでグループ化して返します。',
        },
      },
      EXPONDIST: {
        name: '指数分布',
        description:
          '所定の値の指数分布と提供される分布パラメータλを返します。累積: TRUE = 累積分布関数、FALSE = 確率密度関数。',
      },
      INTERCEPT: {
        name: 'INTERCEPT',
        description: 'x 値と y 値の系列から線形回帰線の切片を返します。',
      },
      LARGEST: {
        name: 'k番目に大きい値',
        description: 'フィールドでk番目に大きい値を返します。',
      },
      MAX: {
        name: '最大',
        description: '所定の値から最大値を返します。',
        forms: {
          '1': '指定した日付のうち最も新しい日付を返します。',
          '2': '集計されたすべてのフィールド別グループ分けのメンバーから最大の集計値を返します。',
        },
      },
      MEDIAN: {
        name: '中央値',
        description: '所定の値の中央値を計算します。',
      },
      MIN: {
        name: '最小',
        description: '所定の値から最小値を返します。',
        forms: {
          '1': '指定した日付のうち最も古い日付を返します。',
          '2': '集計されたすべてのフィールド別グループ分けのメンバーから最小の集計値を返します。',
        },
      },
      MODE: {
        name: 'モード',
        description: 'フィールドで最も発生頻度の高い値を返します。',
      },
      NORMDIST: {
        name: '正規分布',
        description:
          '所定の値と、提供された分布の平均値および標準偏差に対する正規分布を返します。累積: TRUE = 累積正規分布関数、FALSE = 正規確率密度関数。',
      },
      PERCENTILE: {
        name: 'パーセンタイル',
        description:
          '所定のフィールドからkパーセンタイルの値を返します。k は 0 以上 1 以下の任意の数字です。',
        forms: {
          '1': 'フィールド別グループ分けのメンバー全体での集計値のkパーセンタイルを返します。k は 0 以上 1 以下の任意の数字です。',
        },
      },
      POISSONDIST: {
        name: 'ポアソン分布',
        description:
          '所定の値のポアソン分布と提供された分布の平均値を返します。累積: TRUE = 累積分布関数、FALSE = 確率質量関数。',
      },
      QUARTILE: {
        name: '四分位',
        description:
          '所定のフィールドのk番目の四分位を返します。\nk = 0 の場合、最小値が返されます。\nk = 1 の場合、第1四分位（25パーセンタイル）が返されます。\nk = 2 の場合、中央値（50パーセンタイル）が返されます。\nk = 3 の場合、第3四分位（75パーセンタイル）が返されます。\nk = 4 の場合、最大値が返されます。',
        forms: {
          '1': 'フィールド別グループ分けごとに、所定の数式の第k四分位を返します。',
        },
      },
      RANK: {
        name: 'Rank',
        description:
          '値のリストから値のランクを返します。\n"ASC/DESC" - オプション。デフォルトでは並べ替え順は昇順です。\n"ランクの種類" - オプション。デフォルトの種類は、標準競争ランキング ("1224" ランキング) です。変更した競争ランキング ("1334" ランキング)、順位が飛ばないランキング ("1223" ランキング)、序数ランキング ("1234" ランキング) もサポートされています。',
        forms: {
          '1': '値のリストから値のランクを返します。\n"ASC/DESC" - オプション。デフォルトでは並べ替え順は昇順です。\n"ランクの種類" - オプション。デフォルトの種類は、標準競争ランキング ("1224" ランキング) です。変更した競争ランキング ("1334" ランキング)、順位が飛ばないランキング ("1223" ランキング)、序数ランキング ("1234" ランキング) もサポートされています。\nフィールド別グループ分け 1、フィールド別グループ分け 2、… - ランクのパーティションとなるフィールドです。各フィールドはウィジェットのディメンションでもある必要があります。',
        },
      },
      SKEWP: {
        name: '歪度（母集団）',
        description:
          '母集団における所定の値の分布の歪度を返します。フィールド別グループ分けを指定した場合は、そのメンバー全体での集計の分布の歪度を返します。',
        forms: {
          '1': 'フィールド別グループ分けのメンバー全体での、母集団における集計値の分布の歪度を返します。',
        },
      },
      SKEW: {
        name: '歪度（標本）',
        description:
          '所定の値の分布の歪度（標本）を返します。フィールド別グループ分けを指定した場合は、そのメンバー全体での集計の分布の歪度を返します。',
        forms: {
          '1': 'フィールド別グループ分けのメンバー全体での、集計値の分布の歪度を返します。',
        },
      },
      SLOPE: {
        name: 'SLOPE',
        description:
          'x 値と y 値の系列から線形回帰直線の勾配を返します。\n注: 日付と時刻のデータ型には対応していません。これらの型をカスタム数値フィールドに変換してください。',
      },
      STDEVP: {
        name: '標準偏差（母集団）',
        description: '所定の値の標準偏差（母集団）を返します。',
      },
      STDEV: {
        name: '標準偏差（標本）',
        description: '所定の値の標準偏差（標本）を返します。',
      },
      TDIST: {
        name: 'T 分布',
        description:
          '所定の値のスチューデントの T 分布と所定の数の自由度を返します（1以上でなければなりません）。累積: TRUE = 累積分布関数、FALSE = 確率密度関数。',
      },
      VARP: {
        name: '分散（母集団）',
        description: '所定の値の分散（母集団）を返します。',
      },
      VAR: {
        name: '分散（標本）',
        description: '所定の値の分散（標本）を返します。',
      },
      CONCAT: {
        name: '連結',
        description: '2 つ以上の個別の式を 1 つの式に結合します。',
      },
      CONTAINS: {
        name: '部分一致',
        description:
          '式にテキストが含まれる場合に true を返します。IF または CASE WHEN の条件としてのみ使用できます。',
      },
      ENDSWITH: {
        name: '後方一致',
        description:
          '式がテキストで終わる場合に true を返します。IF または CASE WHEN の条件としてのみ使用できます。',
      },
      LEFT: {
        name: '左端',
        description: '式の左端から長さ分の文字を返します。',
      },
      LENGTH: {
        name: '長さ',
        description: '式の長さを返します。',
      },
      LIKE: {
        name: 'パターンに一致',
        description:
          '式がテキストのパターンに一致する場合に true を返します。任意の数の文字には %、1 文字には _ を使用します。IF または CASE WHEN の条件としてのみ使用できます。',
      },
      REPLACEALL: {
        name: 'すべて置換',
        description: '式内のすべての古い文字列を新しい文字列に置き換えた結果を返します。',
      },
      RIGHT: {
        name: '右端',
        description: '式の右端から長さ分の文字を返します。',
      },
      STARTSWITH: {
        name: '前方一致',
        description:
          '式がテキストで始まる場合に true を返します。IF または CASE WHEN の条件としてのみ使用できます。',
      },
      SUBSTRING: {
        name: '部分文字列',
        description:
          '開始位置から始まる式の文字を返します。長さを省略すると、末尾までのすべての文字を返します。最初の文字の位置は 1 です。',
      },
      TOSTRING: {
        name: '文字列に変換',
        description: '入力値を文字列形式に変換します。テキストフィールドはそのまま返されます。',
      },
      ABS: {
        name: '絶対値',
        description: '所定の値の絶対値を返します。',
      },
      ACOS: {
        name: 'ACOS',
        description: '余弦が所定の数式となる角度をラジアンで返します。逆余弦とも呼ばれます。',
        note: 'ACOS は -1 から 1 までの値しか受け付けないため、この例では合計ではなく、収益に対する費用の比率を使用しています。',
      },
      ASIN: {
        name: 'ASIN',
        description: '正弦が所定の数式となる角度をラジアンで返します。逆正弦とも呼ばれます。',
        note: 'ASIN は -1 から 1 までの値しか受け付けないため、この例では合計ではなく、収益に対する費用の比率を使用しています。',
      },
      ATAN: {
        name: 'ATAN',
        description: '正接が所定の数式となる角度をラジアンで返します。逆正接とも呼ばれます。',
      },
      CEILING: {
        name: 'CEILING',
        description: '"1" の倍数に最も近い値に切り上げた数字を返します。',
      },
      COS: {
        name: 'COS',
        description: '所定の角度の三角関数の余弦を（ラジアンで）返します。',
      },
      COSH: {
        name: 'COSH',
        description: '所定の値の双曲余弦を返します。',
      },
      COT: {
        name: 'COT',
        description: '所定の角度の三角関数の余接を（ラジアンで）返します。',
      },
      EXP: {
        name: '指数',
        description: '所定の値の指数値を返します。',
      },
      FLOOR: {
        name: 'FLOOR',
        description: '"1" の倍数に最も近い値に切り下げた数字を返します。',
      },
      LN: {
        name: 'LN',
        description: '所定の値の e を底とする対数を返します。',
      },
      LOG10: {
        name: 'LOG10',
        description: '所定の値の 10 を底とする対数を返します。',
      },
      MOD: {
        name: 'MOD',
        description: '数字を除数で割った後の余りを返します。',
      },
      POWER: {
        name: 'POWER',
        description: '所定の値を指定した指数でべき乗した結果を返します。',
      },
      QUOTIENT: {
        name: 'QUOTIENT',
        description: '除算の整数部分を返します。',
      },
      ROUND: {
        name: '丸め',
        description: '指定した桁数に丸めた数字を返します。',
      },
      SIN: {
        name: 'SIN',
        description: '所定の角度の三角関数の正弦を（ラジアンで）返します。',
      },
      SINH: {
        name: 'SINH',
        description: '所定の値の双曲線正弦を返します。',
      },
      SQRT: {
        name: '平方根',
        description: '所定の値の平方根を返します。',
      },
      SUM: {
        name: '合計',
        description: '所定の値の合計を計算します。',
        forms: {
          '1': '集計されたすべてのフィールド別グループ分けのメンバーから集計値の合計を返します。',
        },
      },
      TAN: {
        name: 'TAN',
        description: '所定の角度の三角関数の正接を（ラジアンで）返します。',
      },
      TANH: {
        name: 'Tanh',
        description: '所定の値の双曲正接を返します。',
      },
      ADDDAYS: {
        name: '日を加算',
        description: '指定した日時に日数を加算した値を返します。',
      },
      ADDHOURS: {
        name: '時間を加算',
        description: '指定した日時に時間数を加算した値を返します。',
      },
      ADDMINUTES: {
        name: '分を加算',
        description: '指定した日時に分数を加算した値を返します。',
      },
      ADDMONTHS: {
        name: '月を加算',
        description: '指定した日時に月数を加算した値を返します。',
      },
      ADDQUARTERS: {
        name: '四半期を加算',
        description: '指定した日時に四半期数を加算した値を返します。',
      },
      ADDSECONDS: {
        name: '秒を加算',
        description: '指定した日時に秒数を加算した値を返します。',
      },
      ADDYEARS: {
        name: '年を加算',
        description: '指定した日時に年数を加算した値を返します。',
      },
      CURRENTDATE: {
        name: '現在の日付',
        description: '今日の日付を、時刻を 00:00:00 に設定して返します。引数はありません。',
      },
      DDIFF: {
        name: '日の相違',
        description:
          '開始日と終了日の差異を日単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
        calculatedDimension: {
          description: '開始日と終了日の差異を日単位で返します。',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          '今月のデータと先月のデータの相違を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: '現行期間と前の期間の相違を計算します。',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          '当四半期のデータと前四半期のデータの相違を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          '今週のデータと前週のデータの相違を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          '今年のデータと前年のデータの相違を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      GETDAY: {
        name: '日を取得',
        description: '指定した日時の日を表す整数を返します。',
      },
      GETHOUR: {
        name: '時間を取得',
        description: '指定した日時の時を表す整数を返します。',
      },
      GETMINUTE: {
        name: '分を取得',
        description: '指定した日時の分を表す整数を返します。',
      },
      GETMONTH: {
        name: '月を取得',
        description: '指定した日時の月を表す整数を返します。',
      },
      GETQUARTER: {
        name: '四半期を取得',
        description: '指定した日時の四半期を表す整数を返します。',
      },
      GETSECOND: {
        name: '秒を取得',
        description: '指定した日時の秒を表す整数を返します。',
      },
      GETYEAR: {
        name: '年を取得',
        description: '指定した日時の年を表す整数を返します。',
      },
      GROWTH: {
        name: '増加',
        description:
          '経時的な増加を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n例:\n今月の値が12で先月の値が10だった場合、今月の増加は 20% (0.2)です。\n計算式: (12 - 10) / 10 = 0.2。\n今年の値が80で昨年の値が100だった場合、今年の増加は-20% (-0.2)です。\n計算式: (80 - 100) / 100 = -0.2。',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          '前の月から当月までの増加を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          '前の四半期から当四半期までの増加を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          '前の週から今週までの増加を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          '前の年から今年までの増加を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      GROWTHRATE: {
        name: '増加率',
        description:
          '経時的な増加率を計算します。使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n例:\n今月の値が12で先月の値が10だった場合、今月の増加率は 12/10 = 120% (1.2)になります。\n計算式: 12 / 10 = 1.2。\n今年の値が80で昨年の値が100だった場合、今年の増加は80/100 = 80% ( 0.8)です。\n計算式: 80 / 100 = 0.8。',
      },
      HDIFF: {
        name: '時間の相違',
        description:
          '開始日と終了日の差異を時間単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
        calculatedDimension: {
          description: '開始日と終了日の差異を時間単位で返します。',
        },
      },
      MNDIFF: {
        name: '分の相違',
        description:
          '開始日と終了日の差異を分単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
      },
      MDIFF: {
        name: '月の相違',
        description:
          '開始日と終了日の差異を月単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
        calculatedDimension: {
          description: '開始日と終了日の差異を月単位で返します。',
        },
      },
      MTDAVG: {
        name: '今月の初めから今日までの平均',
        description:
          'その月の始めから現在までのメンバーの現在までの平均を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年の場合に0を返します。',
      },
      MTDSUM: {
        name: '今月の初めから今日までの合計',
        description:
          'その月の始めから現在までのメンバーの現在までの結果を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年の場合に0を返します。',
      },
      NEXT: {
        name: '次',
        description:
          '日付フィールドのうち、現在のメンバーから期間数分だけ後にある期間メンバーを返します。\nこの関数はそれ自体ではなく、スコープ関数としてのみ機能します。\nこの例では、現在のメンバーから2ヶ月先の値を返します。',
      },
      NOW: {
        name: 'Now',
        description:
          '現行期間の値を返します。日、月、四半期、または年をサポートしています。Now 関数は、日付ディメンションとそのレベルを受け取ると、現在のクエリ実行時刻に一致するそのディメンションの全メンバーを返します。\n注: この関数はそれ自体ではなく、スコープ関数としてのみ機能します。\nこの例では、現在の日付の値を返します。',
      },
      PASTDAY: {
        name: '前日',
        description: '過去（前）の日の値を計算します。',
        forms: {
          '1': '過去（前）の日の日付値を返します。',
        },
      },
      PASTMONTH: {
        name: '前月',
        description:
          '過去（前）の月の同じ期間の値を計算します。\n例:\n特定の日を確認すると、1ヶ月前の同じ日の値が表示されます。',
        forms: {
          '1': '過去（前）の月の同じ期間の日付値を返します。',
        },
      },
      PASTQUARTER: {
        name: '前四半期',
        description:
          '過去（前）の四半期の同じ期間の値を計算します。\n例:\n特定の日を確認すると、1四半期前の同じ日の値が表示されます。\n特定の月を確認すると、1四半期前の同じ月の値が表示されます。',
        forms: {
          '1': '過去（前）の四半期の同じ期間の日付値を返します。',
        },
      },
      PASTWEEK: {
        name: '前週',
        description: '過去（前）の週の同じ期間の値を計算します。',
        forms: {
          '1': '過去（前）の週の同じ期間の日付値を返します。',
        },
      },
      PASTYEAR: {
        name: '前年',
        description:
          '過去（前）の年の同じ期間の値を計算します。\n例:\n特定の日を確認すると、1年前の同じ日の値が表示されます。\n特定の月を確認すると、1年前の同じ月の値が表示されます。',
        forms: {
          '1': '過去（前）の年の同じ期間の日付値を返します。',
        },
      },
      PREV: {
        name: '前',
        description:
          '日付フィールドのうち、現在のメンバーから期間数分だけさかのぼった期間メンバーを返します。この関数はそれ自体ではなく、スコープ関数としてのみ機能します。\nこの例では、2ヶ月前の値を返します。',
      },
      QDIFF: {
        name: '四半期の相違',
        description:
          '開始日と終了日の差異を四半期単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
      },
      QTDAVG: {
        name: '当四半期の初めから今日までの平均',
        description:
          'その四半期の始めから現在までのメンバーの現在までの平均を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年の場合に0を返します。',
      },
      QTDSUM: {
        name: '当四半期の初めから今日までの合計',
        description:
          'その四半期の始めから現在までのメンバーの現在までの結果を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年の場合に0を返します。',
      },
      SDIFF: {
        name: '秒の相違',
        description:
          '開始日と終了日の差異を秒単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
      },
      TODATETIME: {
        name: '日時に変換',
        description:
          'テキスト値を日時に変換します。\n使用できる形式:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\n時刻を省略すると、00:00:00 に設定されます。',
      },
      WTDAVG: {
        name: '週の初めから今日までの平均',
        description:
          'その週の始めから現在までのメンバーの現在までの平均を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年、四半期、月の場合に0を返します。',
      },
      WTDSUM: {
        name: '週の初めから今日までの合計',
        description:
          'その週の始めから現在までのメンバーの現在までの結果を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。\n有効な期間の精度が年、四半期、月の場合に0を返します。',
      },
      YDIFF: {
        name: '年の相違',
        description:
          '開始日と終了日の差異を年単位で返します。\nメジャーで使用する場合は、AVG などの集計で囲んでください。',
        calculatedDimension: {
          description: '開始日と終了日の差異を年単位で返します。',
        },
      },
      YTDAVG: {
        name: '今年の初めから今日までの平均',
        description:
          'その年の始めから現在までのメンバーの現在までの平均を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      YTDSUM: {
        name: '今年の初めから今日までの合計',
        description:
          'その年の始めから現在までのメンバーの現在までの結果を返します。\n使用する時間の次元は、ウィジェット/ダッシュボードの期間の精度によって決定されます。',
      },
      ALL: {
        name: 'すべて',
        description: 'このディメンションに対して設定されたスコープを無視します。',
        note: 'この例では、Country フィルターの内容にかかわらず、すべての国の売上を読み取ります。',
      },
      CASE: {
        name: 'CASE',
        description:
          '最初に真と評価された条件の結果を返します。\nどの条件も真でない場合は、ELSE の結果が定義されていればそれが返されます。',
      },
      IF: {
        name: 'If',
        description:
          '条件が「真」の場合は「真の場合の値」を、条件が「偽」の場合は「偽の場合の値」を返します。入れ子の条件ステートメントがサポートされています。',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          '式にデータ (Null) が含まれていない場合に true を返します。条件付きステートメント作成時に条件として使用できます。',
        calculatedDimension: {
          description:
            '式が空 (Null) の場合に true を、値がある場合に false を返します。CASE WHEN または IF ステートメントの条件でのみ使用します。',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          '式に値がある場合に true を、空 (Null) の場合に false を返します。CASE WHEN または IF ステートメントの条件でのみ使用します。',
      },
      BETWEEN: {
        name: '範囲内',
        description:
          '式が下限以上かつ上限以下の場合に true を、それ以外の場合に false を返します。両端を含みます。数値フィールドと日付フィールドで使用でき、下限が上限より大きい場合は false を返します。CASE WHEN または IF ステートメントの条件でのみ使用します。',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          '値がある (Null ではない) 最初の式を、左から右へ順に調べて返します。すべて空 (Null) の場合は Null を返します。数値、テキスト、日付フィールドで使用でき、すべての引数は同じ型である必要があります。定数値を指定できるのは最後の引数だけです。',
      },
      ORDERING: {
        name: '並び順',
        description: '所定の式で行を昇順に並べ替えた場合の、各行の位置 (1、2、3…) を返します。',
        note: '降順に並べ替えるには -1 を掛けます。値が同じ場合は次の式で順序が決まります。すべての式は集計されている必要があります。主に RDOUBLE と RINT の並び順として使用されます。',
      },
      RDOUBLE: {
        name: 'RDOUBLE',
        description:
          '集計を R に送信し、それに対して R 式を実行して、行ごとに小数を返します。\nR 式では、args[[1]] が 1 番目の集計、args[[2]] が 2 番目の集計を表し、以降も同様です。コードは行ごとに 1 つの値を返す必要があります。ORDERING(…) で作成した並び順は、行を R に送信する前に並べ替えます。並び順は省略できます。',
        forms: {
          '1': 'リサイクル: TRUE の場合はキャッシュされた結果を再利用し、FALSE の場合は R 式を再度実行します。デフォルトは TRUE です。R 式に無作為性が含まれる場合は FALSE を使用します。',
        },
      },
      RINT: {
        name: 'RINT',
        description:
          '集計を R に送信し、それに対して R 式を実行して、行ごとに整数を返します。\nR 式では、args[[1]] が 1 番目の集計、args[[2]] が 2 番目の集計を表し、以降も同様です。コードは行ごとに 1 つの値を返す必要があります。ORDERING(…) で作成した並び順は、行を R に送信する前に並べ替えます。並び順は省略できます。',
        forms: {
          '1': 'リサイクル: TRUE の場合はキャッシュされた結果を再利用し、FALSE の場合は R 式を再度実行します。デフォルトは TRUE です。R 式に無作為性が含まれる場合は FALSE を使用します。',
        },
      },
      RSUM: {
        name: '現在までの合計',
        description:
          'メジャーの現在までの合計: ウィジェットの現在の並べ替え順で、各行の値がそれより前の行の値に加算されます。\n「行」に 2 つ以上のディメンションがある場合、合計は外側のディメンションの値ごと (例: 年ごと) に最初から計算し直されます。',
        forms: {
          '1': '続行: TRUE の場合、最初から計算し直さずに「行」のすべてのディメンションにわたって加算を続けます。デフォルトは FALSE です。',
        },
      },
    },
    common: {
      cancel: 'キャンセル',
      close: '閉じる',
      back: '戻る',
      save: '保存',
      saving: '保存中…',
      next: '次へ',
      ok: 'OK',
      apply: '適用',
      delete: '削除',
      edit: '編集',
      expand: '展開',
      collapse: '折りたたむ',
      duplicate: '複製',
      manage: '管理',
      tryAgain: '再試行',
      showMore: 'さらに表示',
      showLess: '表示を減らす',
      notSet: '未設定',
      noDescription: '説明なし',
      untitled: '（タイトルなし）',
      customFormula: 'カスタム数式',
    },
    editor: {
      levels: {
        formula: '数式',
        editFormula: '数式を編集',
        editDetails: '詳細を編集',
        details: '詳細',
        setup: '設定',
        createFormula: '数式を作成',
        createNewFormula: '新しい数式を作成',
        yourFormula: '編集中の数式',
        newFormula: '新しい数式',
        saveAsShared: '共有数式として保存',
        rankBy: 'ランク付け基準',
        filter: '{{name}}のフィルター',
      },
      titleBar: {
        backTo: '{{name}}に戻る',
        backToFormula: '数式に戻る',
        backToYourFormula: '編集中の数式に戻る',
      },
      path: {
        flowName: '{{name}}:',
        folded: '中間の階層',
        showFolded: '中間の階層を表示',
      },
      errors: {
        saveFailed: '数式を保存できませんでした。',
        duplicateFailed: '数式を複製できませんでした。',
        nameTaken: '「{{name}}」という名前の数式はすでに存在します。',
      },
      placeholder: {
        measure: '数式を入力してください...',
        calculatedDimension: '例: {{example}}',
      },
      loading: '数式エディターを読み込み中',
      resizePreview: '結果プレビューのサイズを変更',
    },
    formulaCard: {
      toolbar: {
        title: '数式',
        undo: '元に戻す (Ctrl+Z)',
        redo: 'やり直す (Ctrl+Y)',
        format: '数式を整形',
      },
      status: {
        valid: '有効',
        empty: '空の数式',
        errorCount_one: '{{count}} 件のエラー',
        errorCount_few: '{{count}} 件のエラー',
        errorCount_many: '{{count}} 件のエラー',
        errorCount_other: '{{count}} 件のエラー',
        errorWithMore_one: '{{message}}（ほか {{count}} 件）',
        errorWithMore_few: '{{message}}（ほか {{count}} 件）',
        errorWithMore_many: '{{message}}（ほか {{count}} 件）',
        errorWithMore_other: '{{message}}（ほか {{count}} 件）',
        invalidFormula: '無効な数式です。',
      },
    },
    catalog: {
      tabs: {
        functions: '関数',
        columns: '列',
        sharedFormulas: '共有数式',
        sharedFormulasCompact: '数式',
      },
      functions: {
        search: '関数を検索',
        noMatch: '<query></query>に一致する関数はありません',
        noMatchHint: '関数名、キーワード、グループが検索対象です。',
      },
      columns: {
        search: '列を検索',
        noMatch: '列が見つかりません',
        aggregationsFor: '{{table}} {{column}}の集計',
      },
      shared: {
        search: '共有数式を検索',
        none: '共有数式はまだありません。',
        noMatch: '<query></query>に一致する共有数式はありません',
        editing: '編集中',
        manageFormula: '「{{name}}」を管理',
      },
    },
    functionCard: {
      previousForm: '前の形式',
      nextForm: '次の形式',
      formOf: '{{current}} / {{total}}',
      example: '例',
    },
    preview: {
      title: '結果のプレビュー',
      placeholder: '数式を入力すると結果が表示されます',
      queryError: '数式を実行できませんでした（データ接続を確認してください）',
      queryErrorReason: '数式を実行できませんでした: {{reason}}',
      noValues: '数式は値を返しません',
      valueCount_one: '{{count}} 件の値',
      valueCount_few: '{{count}} 件の値',
      valueCount_many: '{{count}} 件の値',
      valueCount_other: '{{count}} 件の値',
      pageRange: '{{from}}〜{{to}}',
      pageRangeOf: '{{from}}〜{{to}}（全 {{total}} 件）',
      previousPage: '前のページ',
      nextPage: '次のページ',
    },
    ai: {
      prompt: {
        label: 'AI に生成させる数式を説明してください',
        placeholder: '計算したい内容を説明してください…',
        generate: '生成',
        generating: '生成中…',
        generatingFrom: '「{{prompt}}」から生成中…',
        stop: '停止',
      },
      suggestion: {
        title: 'AI の提案',
        notInserted: '未挿入 · 読み取り専用',
        accept: '承諾',
        reject: '却下',
        rejectHint: '却下 — プロンプト前の数式に戻します',
      },
      explain: {
        button: '説明',
        hint: '現在の数式を説明',
        hintEmpty: '説明するには数式を入力してください',
        title: 'この数式のしくみ',
        busy: '説明を生成中…',
        close: '説明を閉じる',
      },
      errors: {
        requestFailed: 'AI リクエストに失敗しました。',
        notConnected: 'Sisense インスタンスに接続されていません。',
        quotaExhausted: 'このインスタンスの AI 使用クォータを使い切りました。',
        serviceStatus: 'AI サービスがステータス "{{status}}" を返しました。',
        emptyResponse: 'AI サービスから空の応答が返されました。',
      },
    },
    engine: {
      completions: '入力候補',
      selectionDeleted: '選択範囲を削除しました',
    },
    token: {
      name: {
        label: 'このトークンの名前を変更',
        hint: 'このトークンの表示名です。参照先は変わりません。',
      },
      rename: '名前を変更',
      detach: 'リンクを解除',
      table: 'テーブル',
      column: '列',
      aggregation: {
        label: '集計',
        hint: 'このトークンが列を読み取る方法です。変更しても数式は変わりません。',
      },
      filter: {
        label: 'フィルター',
        add: 'フィルターを追加',
        edit: 'フィルターを編集',
        remove: 'フィルターを削除',
      },
    },
    columns: {
      ungroupedTable: '列',
      aggregationGroup: {
        continuous: '連続',
        aggregated: '集計',
      },
      aggregation: {
        allItems: 'すべての項目',
        sum: '合計',
        countAll: 'すべてカウント',
        countUnique: '一意をカウント',
        min: '最小',
        max: '最大',
        average: '平均',
        median: '中央値',
        variance: '分散',
        standardDeviation: '標準偏差',
        years: '年',
        quarters: '四半期',
        months: '月',
        weeks: '週',
        days: '日',
        countOfYears: '年数',
        countOfQuarters: '四半期数',
        countOfMonths: '月数',
        countOfWeeks: '週数',
        countOfDays: '日数',
        time: '時刻',
        everyMinute: '分単位',
        roundTo15Min: '15 分単位に丸める',
        roundTo30Min: '30 分単位に丸める',
        hours: '時間',
      },
    },
    filter: {
      scope:
        'この数式で<name>{{name}}</name>が読み取るデータのみをフィルタリングします。数式のその他の部分はフィルタリングされません。',
      waitingForRanking: '適用するには、{{name}}のランク付け基準を選択してください。',
      appliesToTokenOnly: 'このトークンにのみ適用されます',
      rankedBy: {
        editFormula: 'ランク付けの数式を編集',
        byFormula:
          '上の数式で{{name}}をランク付けします。フィールドを選択すると、この数式と置き換わります',
        byField:
          '選択したフィールドで{{name}}をランク付けします。別の集計は「もっと…」、数式は fx から選択します',
      },
    },
    validation: {
      unclosedBracket: '角かっこが閉じられていません',
      unmatchedBracket: '対応のない "]"',
      unmatchedParenthesis: '対応のない ")"',
      unclosedParenthesis: '丸かっこが閉じられていません',
      unknownFunction: '不明な関数 "{{name}}"',
      notInMeasure: '{{name}}はメジャーでは使用できません',
      notInCalculatedDimension: '{{name}}は計算ディメンションでは使用できません',
      unknownColumn: '不明な列 [{{name}}]',
      bareColumn: '{{name}}は列です。[{{name}}]と記述してください。',
    },
    sharedFormulas: {
      fields: {
        name: '名前',
        formula: '数式',
        description: '説明',
        aiContext: 'AI コンテキスト',
        optional: '（任意）',
      },
      save: {
        namePlaceholder: '例: 売上前年比成長率',
        descriptionPlaceholder: 'この数式で計算する内容と使用する場面を説明してください…',
        aiContextPlaceholder:
          'この数式の意味、注意点、優先して使うべき場面を AI 機能に伝えてください…',
        nameRequired: '名前は必須です。',
        nameTooShort_one: '{{count}} 文字以上で入力してください。',
        nameTooShort_few: '{{count}} 文字以上で入力してください。',
        nameTooShort_many: '{{count}} 文字以上で入力してください。',
        nameTooShort_other: '{{count}} 文字以上で入力してください。',
        nameTooLong_one: '{{count}} 文字以内で入力してください。',
        nameTooLong_few: '{{count}} 文字以内で入力してください。',
        nameTooLong_many: '{{count}} 文字以内で入力してください。',
        nameTooLong_other: '{{count}} 文字以内で入力してください。',
        nameTaken:
          'データソース「{{dataSource}}」には「{{name}}」という名前の数式がすでに存在します。',
        charactersLeft_one: '残り {{count}} 文字',
        charactersLeft_few: '残り {{count}} 文字',
        charactersLeft_many: '残り {{count}} 文字',
        charactersLeft_other: '残り {{count}} 文字',
        charactersOver_one: '上限を {{count}} 文字超えています',
        charactersOver_few: '上限を {{count}} 文字超えています',
        charactersOver_many: '上限を {{count}} 文字超えています',
        charactersOver_other: '上限を {{count}} 文字超えています',
      },
      setup: {
        type: 'タイプ',
        measure: 'メジャー',
        measureLine: '複数の行をまとめて計算します（合計、平均、件数など）。',
        calculatedDimension: '計算ディメンション',
        calculatedDimensionLine: '行ごとに計算します（グループ化やフィルタリングに使う値）。',
        example: '例',
        dataSource: 'データソース',
        searchPlaceholder: 'データソースを検索',
        dataSources: 'データソース',
        loading: 'データソースを読み込み中',
        loadFailed: 'データソースを読み込めませんでした。',
        noDataSources:
          '数式を作成できるデータソースがありません。管理者にデータソースの共有を依頼してください。',
        noMatch: '「{{query}}」に一致するデータソースはありません。',
        live: 'ライブ',
      },
      manage: {
        label: '「{{name}}」の管理',
        editFormula: '共有数式を編集',
        details: '詳細',
        editDetails: '詳細を編集',
        deleteFormula: '数式を削除',
        duplicating: '複製中…',
      },
      modified: {
        on: '変更日: {{date}}',
      },
      usedIn: {
        title: '使用箇所',
        titleWithTotal: '使用箇所（{{total}}）',
        dashboard: 'ダッシュボード',
        widget: 'ウィジェット',
        sharedFormula: '共有数式',
        alert: 'アラート',
        open: 'ダッシュボード「{{name}}」を新しいタブで開く',
        loading: '使用箇所を読み込み中',
        loadFailed: 'この数式の使用箇所を読み込めませんでした。',
        notUsed: 'まだ使用されていません。',
        alerts: 'アラート',
        hiddenFormulas_one: 'アクセスできない数式 {{count}} 件',
        hiddenFormulas_few: 'アクセスできない数式 {{count}} 件',
        hiddenFormulas_many: 'アクセスできない数式 {{count}} 件',
        hiddenFormulas_other: 'アクセスできない数式 {{count}} 件',
        hiddenDashboards_one: 'アクセスできないダッシュボード {{count}} 件',
        hiddenDashboards_few: 'アクセスできないダッシュボード {{count}} 件',
        hiddenDashboards_many: 'アクセスできないダッシュボード {{count}} 件',
        hiddenDashboards_other: 'アクセスできないダッシュボード {{count}} 件',
        hiddenAlerts_one: 'アクセスできないアラート {{count}} 件',
        hiddenAlerts_few: 'アクセスできないアラート {{count}} 件',
        hiddenAlerts_many: 'アクセスできないアラート {{count}} 件',
        hiddenAlerts_other: 'アクセスできないアラート {{count}} 件',
      },
      delete: {
        title: '共有数式を削除',
        checking: '使用箇所を確認中…',
        body: '<name></name>はライブラリから削除されます。この操作は元に戻せません。',
        notUsed: 'どのダッシュボード、ウィジェット、アラート、他の共有数式でも使用されていません。',
        usageUnknown:
          '使用箇所を確認できませんでした。この数式を使用しているすべての箇所に、現在の定義のコピーが保持されます。',
        deleting: '削除中…',
        failed: '数式を削除できませんでした。もう一度お試しください。',
      },
      duplicate: {
        copyName: '{{name}}のコピー',
        copyNameNumbered: '{{name}}のコピー ({{number}})',
      },
      off: {
        message: '共有数式は無効になっています。Sisense 管理者に有効化を依頼してください。',
      },
      errors: {
        noConnection:
          '共有数式を使用するには、Sisense インスタンスへの接続とデータソースが必要です。',
        turnedOff: 'この Sisense インスタンスでは共有数式が無効になっています。',
      },
    },
    usage: {
      dashboards_one: 'ダッシュボード {{count}} 件',
      dashboards_few: 'ダッシュボード {{count}} 件',
      dashboards_many: 'ダッシュボード {{count}} 件',
      dashboards_other: 'ダッシュボード {{count}} 件',
      widgets_one: 'ウィジェット {{count}} 件',
      widgets_few: 'ウィジェット {{count}} 件',
      widgets_many: 'ウィジェット {{count}} 件',
      widgets_other: 'ウィジェット {{count}} 件',
      formulas_one: '他の共有数式 {{count}} 件',
      formulas_few: '他の共有数式 {{count}} 件',
      formulas_many: '他の共有数式 {{count}} 件',
      formulas_other: '他の共有数式 {{count}} 件',
      alerts_one: 'アラート {{count}} 件',
      alerts_few: 'アラート {{count}} 件',
      alerts_many: 'アラート {{count}} 件',
      alerts_other: 'アラート {{count}} 件',
      listNext: '{{list}}、{{item}}',
      listLast: '{{list}}、{{item}}',
      usedInKeepsCopy:
        'この数式は{{groups}}で使用されています。それぞれに現在の定義のコピーが保持され、今後この数式の更新は反映されなくなります。',
      reach_one: '変更は、この数式を使用している {{count}} か所に適用されます',
      reach_few: '変更は、この数式を使用している {{count}} か所に適用されます',
      reach_many: '変更は、この数式を使用している {{count}} か所に適用されます',
      reach_other: '変更は、この数式を使用している {{count}} か所に適用されます',
      reachUnknown: '変更は、この数式を使用しているすべての箇所に適用されます',
    },
  },
};

export default [
  {
    language: 'ja-JP',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
