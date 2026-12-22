/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Turkish language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisense bağlamı başlatılmadı',
    restApiNotReady: 'REST API başlatılmadı',
    componentRenderError: 'Bileşen oluşturulamıyor',
    sisenseContextNoAuthentication: 'Kimlik doğrulama yöntemi belirtilmedi',
    pivotQueryHttpNotSupported:
      'Bu Sisense sürümü pivot tablosu verilerini HTTP üzerinden yükleyemez',
    sisenseClient: {
      disposed: 'Sisense istemcisi kapatıldı',
      incompatible:
        'Sisense istemcisi Compose SDK {{clientVersion}} ile oluşturuldu, ancak sağlayıcı {{version}} sürümünü kullanıyor',
      urlMismatch:
        "url özelliği ({{- url}}), Sisense istemcisinin URL'si ({{- clientUrl}}) ile eşleşmiyor",
    },
    chartNoSisenseContext:
      'Grafik için Sisense bağlamı bulunamadı. Düzeltmek için bileşeni bir Sisense bağlam sağlayıcısıyla sarın veya props aracılığıyla mevcut bir veri kümesi sağlayın.',
    widgetByIdNoSisenseContext:
      "Pano widget'ı için Sisense bağlamı bulunamadı. Düzeltmek için bileşeni bir Sisense bağlam sağlayıcısıyla sarın.",
    widgetByIdInvalidIdentifier:
      'Pano {{dashboardOid}} üzerinden widget {{widgetOid}} alınamadı. ' +
      "Pano widget'ının var olduğundan ve erişilebilir olduğundan emin olun.",
    dashboardWidgetsInvalidIdentifiers:
      "Pano {{dashboardOid}} üzerinden pano widget'ları alınamadı. " +
      'Panonun var olduğundan ve erişilebilir olduğundan emin olun.',
    dashboardWidgetQuery: {
      widgetNotFound: "{{widgetId}} widget'ı panoda değil",
      unsupportedWidgetType:
        "{{widgetType}} türündeki {{widgetId}} widget'ının sorgusu yok: yalnızca grafiklerin ve pivot tabloların sorgusu vardır",
    },
    executeQueryNoSisenseContext:
      'Sorgu yürütme için Sisense bağlamı bulunamadı. Düzeltmek için bileşeni bir Sisense bağlam sağlayıcısıyla sarın.',
    executeQueryNoDataSource: 'Sorguyu yürütmek için dataSource sağlanmadı',
    dataOptions: {
      noDimensionsAndMeasures:
        'Boyut veya ölçü bulunamadı. Veri seçenekleri en az bir boyut veya ölçü içermelidir.',
      attributeNotFound: 'Verilerde "{{attributeName}}" özniteliği bulunamadı',
      measureNotFound: 'Verilerde "{{measureName}}" ölçüsü bulunamadı',
      filterAttributeNotFound: 'Verilerde filtre özniteliği "{{attributeName}}" bulunamadı',
      highlightAttributeNotFound: 'Verilerde vurgulama özniteliği "{{attributeName}}" bulunamadı',
    },
    optionsTranslation: {
      invalidStyleOptions: "'{{chartType}}' grafiği için geçersiz stil seçenekleri",
      invalidInternalDataOptions:
        "'{{chartType}}' grafiği için veri seçenekleri doğru şekilde dönüştürülmedi",
    },
    themeNotFound: 'Bağlı Sisense ortamında oid {{themeOid}} teması bulunamadı',
    paletteNotFound: "Bağlı Sisense ortamında '{{paletteName}}' paleti bulunamadı",
    chartTypeNotSupported: 'Grafik türü {{chartType}} desteklenmiyor',
    tableNoColumns: "Tablo veri seçenekleri bir 'columns' dizisi içermelidir",
    unsupportedWidgetType: 'Desteklenmeyen widget türü için props çıkarılamıyor - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Pano {{dashboardOid}} alınamadı. Panonun var olduğundan ve mevcut kullanıcı için erişilebilir olduğundan emin olun.',
    sharedFormula: {
      identifierExpected:
        'Paylaşılan formül alınamadı. Lütfen oid veya hem name hem de datasource sağlayın. ' +
        'Sağlanan değerler: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'oid {{oid}} ile paylaşılan formül alınamadı',
      failedToFetchByName:
        'name {{name}} ve dataSource {{dataSource}} ile paylaşılan formül alınamadı',
    },
    widgetModel: {
      incompleteWidget:
        "WidgetModelTranslator: Widget, eksik özellik ({{prop}}) nedeniyle DTO'ya dönüştürülemiyor",
      unsupportedWidgetTypeDto:
        "WidgetModelTranslator: {{chartType}} türündeki widget'ın kaydedilmesi desteklenmiyor",
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Pivot widget, {{methodName}} yöntemi için desteklenmiyor',
      textWidgetNotSupported:
        "WidgetModelTranslator: Metin widget'ı, {{methodName}} yöntemi için desteklenmiyor",
      onlyTableWidgetSupported:
        "WidgetModelTranslator: Yalnızca tablo widget'ı, {{methodName}} yöntemi için destekleniyor",
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Yalnızca pivot widget, {{methodName}} yöntemi için destekleniyor',
      onlyTextWidgetSupported:
        "WidgetModelTranslator: Yalnızca metin widget'ı, {{methodName}} yöntemi için destekleniyor",
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Yalnızca özel widget, {{methodName}} yöntemi için destekleniyor',
      unsupportedWidgetType: 'Desteklenmeyen widget türü: {{widgetType}}',
      unsupportedFusionWidgetType: 'Desteklenmeyen Fusion widget türü: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'Filtre ilişkisi, sağlanan filtrelerde bulunamayan bir {{filterGuid}} filtresi içeriyor',
    invalidFilterType: 'Geçersiz filtre türü. Beklenen: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Bu veri kaynağı için 'seconds' tarih/saat düzeyi desteklenmiyor",
    missingMenuRoot: 'Başlatılmış menü kökü eksik',
    missingModalRoot: 'Başlatılmış modal kökü eksik',
    missingDataSource:
      "'dataSource' değeri eksik. Açıkça sağlanmalı veya Sisense bağlam sağlayıcısında bir 'defaultDataSource' belirtilmelidir.",
    incorrectOnDataReadyHandler: "'onDataReady' işleyicisi geçerli bir veri nesnesi döndürmelidir",
    emptyModel: 'Boş model',
    missingMetadata: 'Meta veriler eksik',
    missingModelTitle: 'Model başlığı eksik',
    httpClientNotFound: 'HttpClient bulunamadı.',
    serverSettingsNotLoaded: 'Sunucu ayarları yüklenemedi',
    requiredColumnMissing: 'Gerekli bir sütun eksik. {{hint}}',
    unexpectedChartType: 'Beklenmeyen grafik türü: {{chartType}}',
    noRowNumColumn: 'Verilerde row num sütunu yok: {{columnName}}',
    tickIntervalCalculationFailed:
      'İşaret aralığı hesaplanamıyor. Tarih/saat ayrıntı düzeyini belirtmeyi deneyin.',
    polarChartDesignOptionsExpected:
      'Kutup grafiği için kutup grafiği tasarım seçenekleri bekleniyor',
    polarChartDesignOptionsNotExpected:
      'Kutup olmayan grafik için kutup grafiği tasarım seçenekleri beklenmiyor',
    indicatorInvalidRelativeSize: 'Gösterge grafiği için geçersiz göreli boyut seçenekleri',
    unsupportedMapType: 'Desteklenmeyen harita türü: {{mapType}}',
    mapLoadingFailed: 'Harita yüklenemedi',
    cascadingFilterOriginalNotFound:
      'Kademeli filtrelerin yeniden birleştirilmesinde hata. Orijinal kademeli filtre bulunamadı',
    dashboardLoadFailed: 'Pano yüklenemedi. {{error}}',
    widgetLoadFailed: 'Widget yüklenemedi. {{error}}',
    failedToAddWidget: 'Panele widget eklenemedi',
    widgetEmptyResponse: 'oid {{widgetOid}} ile widget için boş yanıt',
    dateFilterIncorrectOperator: 'Yanlış operatör: {{operator}}',
    synchronizedFilterInvalidProps:
      '`useSynchronizedFilter` kancası, [non-null `filterFromProps`] veya [`createEmptyFilter` işlevi] içinden en az birini kullanmalıdır',
    unexpectedCacheValue: 'Beklenmeyen önbellek değeri',
    notAMembersFilter: 'Filtre bir MembersFilter değil',
    drilldownNoInitialDimension:
      'Özel bileşenlerle detaylandırma kullanmak için başlangıç boyutu belirtilmelidir',
    otherWidgetTypesNotSupported: 'Diğer widget türleri henüz desteklenmiyor',
    dataBrowser: {
      dimensionNotFound: 'id {{dimensionId}} ile boyut bulunamadı',
      attributeNotFound: 'id {{attributeId}} ile öznitelik bulunamadı',
    },
    addFilterPopover: {
      noDataSources:
        "Kullanılabilir veri kaynağı yok. Widget'larda `dataSource` tanımlamayı veya pano düzeyinde `defaultDataSource` tanımlamayı deneyin.",
    },
    tabberInvalidConfiguration: 'Tabber widget yapılandırması geçersiz',
  },
  notifications: {
    dismiss: 'Bildirimi kapat',
    auth: {
      sessionExpiredTitle: 'Oturum süresi doldu',
      sessionExpiredMessage: 'Oturumunuzun süresi doldu. Devam etmek için yeniden oturum açın.',
      authenticationFailedTitle: 'Kimlik doğrulama başarısız',
      authenticationFailedMessage:
        'Sağlanan kimlik bilgileri Sisense örneği tarafından reddedildi.',
    },
    permission: {
      forbiddenTitle: 'Erişim reddedildi',
      forbiddenMessage: 'Bu verilere erişim izniniz yok.',
    },
    network: {
      unreachableTitle: 'Bağlantı sorunu',
      unreachableMessage: 'Sisense örneğine ulaşılamadı.',
    },
    server: {
      errorTitle: 'Sunucu hatası',
      errorMessage: 'Sisense örneği bir hata döndürdü. Daha sonra yeniden deneyin.',
    },
    general: {
      requestFailedTitle: 'İstek başarısız',
      requestFailedMessage: 'Sisense örneğine yapılan bir istek başarısız oldu.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Sonuç yok',
  filters: 'Filtreler',
  cancel: 'İptal',
  includeAll: 'Tümünü dahil et',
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
    displayModePrefix: 'Tüm öğeler',
    equals: '{{val}} eşittir',
    notEquals: '{{val}} eşit değildir',
    lessThan: '{{val}} den küçük',
    lessThanOrEqual: '{{val}} den küçük veya eşit',
    greaterThan: '{{val}} den büyük',
    greaterThanOrEqual: '{{val}} den büyük veya eşit',
    between: '{{valA}} ile {{valB}} arasında',
    notBetween: '{{valA}} ile {{valB}} arasında değil',
    top: '{{valB}} göre ilk {{valA}}',
    bottom: '{{valB}} göre son {{valA}}',
    is: '{{val}} dir',
    isNot: '{{val}} değildir',
    contains: '{{val}} içerir',
    notContains: `{{val}} içermez`,
    startsWith: '{{val}} ile başlar',
    notStartsWith: `{{val}} ile başlamaz`,
    endsWith: '{{val}} ile biter',
    notEndsWith: `{{val}} ile bitmez`,
    like: '{{val}} gibi',
    byMeasure: 'Ölçüme göre',
    by: 'göre',
  },
  dateFilter: {
    last: 'Son',
    next: 'Sonraki',
    from: 'Başlangıç',
    to: 'Bitiş',
    count: 'Sayı',
    select: 'Seç',
    today: 'Bugün',
    days: 'Gün',
    weeks: 'Hafta',
    months: 'Ay',
    quarters: 'Çeyrek Yıl',
    years: 'Yıl',
    earliestDate: 'En erken tarih',
    latestDate: 'En geç tarih',
    todayOutOfRange: 'Bugün kullanılabilir tarih aralığının dışında',
    dateRange: {
      fromTo: '{{from}} ile {{to}} arası',
      from: '{{val}} başlangıç',
      to: '{{val}} bitiş',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Bıyıklar',
      box: 'Kutu',
      min: 'Min',
      median: 'Medyan',
      max: 'Maks',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'toplamın',
      of: 'nin',
    },
  },
  advanced: {
    tooltip: {
      min: 'Alt sınır',
      max: 'Üst sınır',
      forecastValue: 'Tahmin değeri',
      forecast: 'Tahmin',
      trend: 'Trend',
      trendLocalValue: 'Yerel değer',
      confidenceInterval: 'Güven aralığı',
      trendType: 'Tür',
      trendDataKey: 'Trend Verileri',
      trendData: {
        min: 'Min',
        max: 'Maks',
        median: 'Medyan',
        average: 'Ortalama',
      },
    },
  },
  arearange: {
    tooltip: {
      min: 'Min',
      max: 'Maks',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'Filtre ayarla',
    },
    switch: {
      disable: 'Devre dışı bırakmak için tıklayın',
      enable: 'Etkinleştirmek için tıklayın',
    },
    lock: {
      locked: 'Kilitli',
      lock: 'Filtreyi kilitle',
      unlock: 'Filtrenin kilidini aç',
    },
    dateRange: {
      from: 'Başlangıç',
      to: 'Bitiş',
      invertedFrom: 'Bitiş tarihinden önce olmalı',
      invertedTo: 'Başlangıç tarihinden sonra olmalı',
    },
    numberRange: {
      minimum: 'Minimum',
      maximum: 'Maksimum',
      notSet: 'Ayarlanmadı',
      clear: '{{field}} temizle',
    },
    rank: {
      rankedBy: 'Sıralama ölçütü: {{- field}}',
      rankedByLabel: 'Sıralama ölçütü:',
      topBy: 'İlk {{valA}} ölçütü:',
      bottomBy: 'Son {{valA}} ölçütü:',
      chooseRankedBy: 'Sıralanacak bir alan seçin: Filtre Ayarları › Sıralama ölçütü',
      direction: 'Sıralama yönü',
      count: 'Üye sayısı',
    },
    selectedCount: '{{count}} seçildi',
    allExceptCount: '{{count}} hariç tümü',
    setupTitle: "Filtre widget'ını ayarlayın",
    setupSubtitle: 'Bir boyut seçin ve filtrenin nasıl çalışacağını yapılandırın',
    emptySetup: 'Filtreyi ayarla',
    conditionUnsupported: 'Koşul metin, sayısal ve tarih alanları için kullanılabilir',
    dateCondition: {
      onOrBefore: 'Bu tarihte veya önce',
      onOrAfter: 'Bu tarihte veya sonra',
      includingCurrent: 'mevcut dahil',
      includingCurrentLabel: 'Mevcut dahil',
      countMin: '1 veya daha büyük bir tam sayı girin',
      /**
       * Turkish is postpositional (date before önce/sonra) and does not pluralize a noun
       *  that follows an explicit count ("Son 3 Yıl", not "Son 3 Yıllar") — see datetimeLevels.
       */
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- date}} {{- operator}}',
      },
    },
    conditionNotRepresentable: 'Bu koşul burada düzenlenemez',
    controls: {
      findInList: 'Listede ara',
      enterValue: 'Değer girin...',
      noMatches: 'Eşleşme yok',
      clearSelection: 'Seçimi temizle',
      overflowCount: '+{{count}}',
      select: 'Seçin',
      selectDateLevel: 'Tarih düzeyi seçin',
      selectCondition: 'Koşul seç',
      selectConnector: 'VE/VEYA seç',
      addCondition: '+ Koşul ekle',
      fillOrRemoveCondition: 'Doldurun veya koşulu kaldırın',
      rangeOrderError: 'İkinci değer birinciden büyük olmalıdır',
      betweenMin: 'Minimum',
      betweenMax: 'Maksimum',
      increaseCount: 'Artır',
      decreaseCount: 'Azalt',
      selectValues: '{{level}} seçin',
      clear: 'Temizle',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Değer seçenekleri',
      moreValues_one: '{{count}} değer daha',
      moreValues_few: '{{count}} değer daha',
      moreValues_many: '{{count}} değer daha',
      moreValues_other: '{{count}} değer daha',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Zaman aralığı seçenekleri',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '{{count}} zaman aralığı daha',
      moreFrames_few: '{{count}} zaman aralığı daha',
      moreFrames_many: '{{count}} zaman aralığı daha',
      moreFrames_other: '{{count}} zaman aralığı daha',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'Kullanılabilir zaman aralığı yok. Diğer filtreler bu tarih düzeylerini zaten kullanıyor.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Bugün',
        yesterday: 'Dün',
        tomorrow: 'Yarın',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Bu hafta',
          month: 'Bu ay',
          quarter: 'Bu çeyrek',
          year: 'Bu yıl',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         * Turkish does not pluralize a noun after an explicit count — "Son 3 hafta", not "haftalar".
         */
        last: {
          week_one: 'Geçen hafta',
          week_few: 'Son {{count}} hafta',
          week_many: 'Son {{count}} hafta',
          week_other: 'Son {{count}} hafta',
          month_one: 'Geçen ay',
          month_few: 'Son {{count}} ay',
          month_many: 'Son {{count}} ay',
          month_other: 'Son {{count}} ay',
          quarter_one: 'Geçen çeyrek',
          quarter_few: 'Son {{count}} çeyrek',
          quarter_many: 'Son {{count}} çeyrek',
          quarter_other: 'Son {{count}} çeyrek',
          year_one: 'Geçen yıl',
          year_few: 'Son {{count}} yıl',
          year_many: 'Son {{count}} yıl',
          year_other: 'Son {{count}} yıl',
          day_few: 'Son {{count}} gün',
          day_many: 'Son {{count}} gün',
          day_other: 'Son {{count}} gün',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Gelecek hafta',
          week_few: 'Sonraki {{count}} hafta',
          week_many: 'Sonraki {{count}} hafta',
          week_other: 'Sonraki {{count}} hafta',
          month_one: 'Gelecek ay',
          month_few: 'Sonraki {{count}} ay',
          month_many: 'Sonraki {{count}} ay',
          month_other: 'Sonraki {{count}} ay',
          quarter_one: 'Gelecek çeyrek',
          quarter_few: 'Sonraki {{count}} çeyrek',
          quarter_many: 'Sonraki {{count}} çeyrek',
          quarter_other: 'Sonraki {{count}} çeyrek',
          year_one: 'Gelecek yıl',
          year_few: 'Sonraki {{count}} yıl',
          year_many: 'Sonraki {{count}} yıl',
          year_other: 'Sonraki {{count}} yıl',
          day_few: 'Sonraki {{count}} gün',
          day_many: 'Sonraki {{count}} gün',
          day_other: 'Sonraki {{count}} gün',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Bu hafta ve geçen hafta',
          month: 'Bu ay ve geçen ay',
          quarter: 'Bu çeyrek ve geçen çeyrek',
          year: 'Bu yıl ve geçen yıl',
        },
        thisAndNext: {
          week: 'Bu hafta ve gelecek hafta',
          month: 'Bu ay ve gelecek ay',
          quarter: 'Bu çeyrek ve gelecek çeyrek',
          year: 'Bu yıl ve gelecek yıl',
        },
      },
    },
    calendar: {
      selectDates: 'Tarih seçin',
      multipleDaysHint: 'Birden fazla gün seçebilirsiniz',
      formatError: '{{- format}} biçimini kullanın',
      nonexistent: 'Bu tarih mevcut değil',
      chooseDate: 'Tarih seç',
      chooseDates: 'Tarihleri seç',
      previousMonth: 'Önceki ay',
      nextMonth: 'Sonraki ay',
      previousYear: 'Önceki yıl',
      nextYear: 'Sonraki yıl',
      openCalendar: 'Takvimi aç',
      clearDate: 'Tarihi temizle',
    },
  },
  unsupportedFilterMessage: 'Desteklenmeyen filtre (veri sorgusuna uygulandı)',
  unsupportedFilter: 'Desteklenmeyen filtre {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Seçimi temizle',
    selectMenuItem: 'Seç',
    unselectMenuItem: 'Seçimi kaldır',
  },
  customFilterTileMessage: 'özel filtreyle filtrelendi',
  filterRelations: {
    and: 'VE',
    or: 'VEYA',
    andOrFormulaApplied: 'VE/VEYA formülü uygulandı',
  },
  drilldown: {
    drillMenuItem: 'Detaylandır',
    breadcrumbsAllSuffix: 'Tümü',
    breadcrumbsPrev: 'Önceki',
    breadcrumbsNext: 'Sonraki',
    popover: {
      members: 'Üyeler',
      table: 'Tablo',
      column: 'Sütun',
    },
  },
  widgetHeader: {
    addTitle: 'Başlık ekle',
    info: {
      details: 'Widget ayrıntıları',
      tooltip: 'Tam ayrıntıları görmek için tıklayın',
    },
    chartTableToggle: {
      switchToTable: 'Tabloya geç',
      switchToChart: 'Grafiğe geç',
    },
    menu: {
      deleteWidget: "Widget'ı sil",
      duplicateWidget: "Widget'ı çoğalt",
      renameWidget: "Widget'ı yeniden adlandır",
      distributeEqualWidth: 'Bu satıra eşit olarak dağıt',
      download: 'İndir',
      csvFile: 'CSV dosyası',
      excelFile: 'Excel dosyası',
      repeatRowsRecommended: 'Satırları tekrarla (Önerilen)',
      mergeRows: 'Satırları birleştir',
    },
  },
  customWidgets: {
    registerPrompt:
      "Bilinmeyen özel widget türü: {{customWidgetType}}. Lütfen bu özel widget'ı kaydedin.",
  },
  narrativeWidget: {
    generate: 'Anlatı Oluştur',
    regenerate: 'Yeniden Oluştur',
    retry: 'Oluşturmayı Yeniden Dene',
    disclaimer: 'İçerik AI tarafından desteklenmektedir, bu nedenle hatalar mümkündür.',
    updatedAt: 'Güncellendi: {{timestamp}}',
    copy: 'Panoya kopyala',
    copied: 'Kopyalandı',
    creditsUsed: "AI kredilerinin %{{usagePercentage}}'i kullanıldı.",
    aiContextHint: 'Daha iyi performans için<br/><strong>Yapay zekâ bağlamı</strong> ekleyin',
    noDataTitle: 'Kullanılabilir pano verisi yok',
    noDataDescription: 'Pano verileri kullanılabilir olduğunda bir anlatı oluşturabilirsiniz.',
    failedTitle: 'Anlatı oluşturulamadı',
    failedDescription:
      'Lütfen daha sonra tekrar deneyin. Sorun devam ederse yöneticinizle iletişime geçin.',
    widgetUnavailable: 'Widget artık kullanılamıyor.',
  },
  ai: {
    analyticsChatbot: 'Analitik sohbet robotu',
    dataTopics: 'Veri konuları',
    chatbotDescription:
      'Analitik sohbet robotu, doğal dil kullanarak verilerinizle etkileşim kurmanıza yardımcı olmak için tasarlanmıştır.',
    topicSelectPrompt: 'Keşfetmek istediğiniz bir konu seçin:',
    preview: 'Önizleme',
    clearHistoryPrompt: 'Bu sohbeti temizlemek istiyor musunuz?',
    config: {
      inputPromptText: 'Bir soru sorun veya fikirler için "/" yazın',
      welcomeText:
        "Analitik Asistan'a hoş geldiniz! Verilerinizi keşfetmenize ve içgörüler elde etmenize yardımcı olabilirim.",
      suggestionsWelcomeText: 'Sahip olabileceğiniz bazı sorular:',
    },
    buttons: {
      insights: 'İçgörüler',
      correctResponse: 'Doğru yanıt',
      incorrectResponse: 'Yanlış yanıt',
      clearChat: 'Sohbeti temizle',
      refresh: 'Yenile',
      readMore: 'Daha fazla göster',
      collapse: 'Daralt',
      yes: 'Evet',
      no: 'Hayır',
      seeMore: 'Daha fazla gör',
      generateNarrative: 'Yapay Zeka Anlatısı Oluştur',
      hideNarrative: 'Yapay Zeka Anlatısını Gizle',
    },
    disclaimer: {
      poweredByAi:
        'İçerik AI tarafından desteklenmektedir, bu nedenle sürprizler ve hatalar mümkündür.',
      rateRequest: 'Lütfen yanıtları değerlendirin, böylece gelişebiliriz!',
    },
    errors: {
      chatUnavailable: 'Sohbet kullanılamıyor. Lütfen daha sonra tekrar deneyin.',
      fetchHistory: 'Bir şeyler ters gitti ve sohbet konuşmasını alınamadı. Baştan başlayalım!',
      recommendationsNotAvailable:
        'Öneriler şu anda kullanılamıyor. Birkaç dakika sonra tekrar deneyin.',
      insightsNotAvailable: 'Kullanılabilir içgörü yok.',
      VectorDBEmptyResponseError:
        'AI yapılandırması henüz hazır değil, lütfen birkaç dakika bekleyin ve tekrar deneyin.',
      LlmBadConfigurationError:
        'LLM yapılandırması yanlış. LLM sağlayıcı yapılandırmasını güncellemek için yöneticinize ulaşın.',
      ChartTypeUnsupportedError: 'İstenen grafik türü desteklenmiyor.',
      BlockedByLlmContentFiltering:
        'Bu soru içerik yönetim politikamız tarafından engellenmiştir. Lütfen farklı bir soru deneyin.',
      LlmContextLengthExceedsLimitError:
        'Görünüşe göre mesaj uzunluk sınırına ulaştınız, lütfen bu konuşmayı temizleyin.',
      UserPromptExeedsLimitError:
        'İstem sınırı aşıyor. Sorunuzu yeniden ifade edin ve daha kısa bir istem kullanın.',
      unexpectedChatResponse:
        'Hay aksi, bir şeyler ters gitti. Lütfen daha sonra tekrar deneyin veya farklı bir soru deneyin.',
      unexpected: 'Hay aksi, bir şeyler ters gitti. Lütfen daha sonra tekrar deneyin.',
      unknownResponse: 'Bilinmeyen responseType alındı, ham yanıt=',
      invalidInput: 'Geçersiz giriş',
      noAvailableDataTopics:
        'Sağlanan veri modellerinden veya perspektiflerden hiçbiri kullanılabilir değil',
      failedToFetchCreditBalance: 'Kredi bakiyesi alınamadı',
    },
    quota: {
      exceededErrorTitle: 'AI yanıtları şu anda kullanılamıyor.',
      exceededErrorDescription:
        'Şirketinizin aylık AI kotasına ulaştınız. Kota bir sonraki aylık kullanım döngünüzde otomatik olarak yenilenecektir.',
      warningDescription: "Şirketinizin aylık AI kotasının %{{usagePercentage}}'ini kullandınız.",
    },
  },
  attribute: {
    datetimeName: {
      years: '{{columnName}} içindeki yıllar',
      quarters: '{{columnName}} içindeki çeyrekler',
      months: '{{columnName}} içindeki aylar',
      weeks: '{{columnName}} içindeki haftalar',
      days: '{{columnName}} içindeki günler',
      hours: '{{columnName}} içindeki saatler',
      minutes: '{{columnName}} içindeki dakikalar',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Uygula',
      cancel: 'İptal',
      selectAll: 'Tümünü seç',
      clearAll: 'Tümünü temizle',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Tüm değerler görüntülenmiyor. Kalan değerleri yüklemek için listeyi aşağı kaydırın. Belirli değerleri hariç tutmak için aşağıdaki "Değildir" koşulunu da kullanabilirsiniz.',
    },
    labels: {
      includeAll: 'Tümünü dahil et (filtre uygulanmadı)',
      allowMultiSelection: 'Listeler için çoklu seçime izin ver',
      from: 'Başlangıç',
      to: 'Bitiş',
      includeCurrent: 'Mevcut dahil',
      rankedBy: 'Sıralama ölçütü',
      selectField: 'Alan seç',
    },
    placeholders: {
      selectFromList: 'Listeden seç',
      enterEntry: 'Girdinizi yazın...',
      enterValue: 'Değer girin...',
      select: 'Seç',
    },
    conditions: {
      exclude: 'Değildir',
      contains: 'İçerir',
      notContain: 'İçermez',
      startsWith: 'İle başlar',
      notStartsWith: 'İle başlamaz',
      endsWith: 'İle biter',
      notEndsWith: 'İle bitmez',
      equals: 'Eşittir',
      notEquals: 'Eşit değildir',
      isEmpty: 'Boştur',
      isNotEmpty: 'Boş değildir',
      lessThan: 'Küçüktür',
      lessThanOrEqual: 'Eşit veya küçüktür',
      greaterThan: 'Büyüktür',
      greaterThanOrEqual: 'Eşit veya büyüktür',
      isWithin: 'İçindedir',
      between: 'Arasında',
      top: 'İlk',
      bottom: 'Son',
    },
    validationErrors: {
      invalidNumber: 'Yalnızca sayılar',
      invalidNumericRange: '"Bitiş", "Başlangıç"tan büyük olmalıdır',
    },
    datetimeLevels: {
      /* Turkish does not mark plural on a noun that follows an explicit count
       * ("3 yıl", not "3 yıllar") — `_other` intentionally stays singular. */
      year: 'Yıl',
      year_one: 'Yıl',
      year_few: 'Yıl',
      year_many: 'Yıl',
      year_other: 'Yıl',
      quarter: 'Çeyrek',
      quarter_one: 'Çeyrek',
      quarter_few: 'Çeyrek',
      quarter_many: 'Çeyrek',
      quarter_other: 'Çeyrek',
      month: 'Ay',
      month_one: 'Ay',
      month_few: 'Ay',
      month_many: 'Ay',
      month_other: 'Ay',
      week: 'Hafta',
      week_one: 'Hafta',
      week_few: 'Hafta',
      week_many: 'Hafta',
      week_other: 'Hafta',
      day: 'Gün',
      day_one: 'Gün',
      day_few: 'Gün',
      day_many: 'Gün',
      day_other: 'Gün',
      aggrigatedHour: 'Saat (toplu)',
      aggrigatedMinutesRoundTo15: '15 dk (toplu)',
    },
    relativeTypes: {
      last: 'Son',
      this: 'Bu',
      next: 'Sonraki',
    },
    datetimePositions: {
      before: 'Önce',
      after: 'Sonra',
    },
    description: {
      selectedCount_one: '{{count}} seçildi',
      selectedCount_few: '{{count}} seçildi',
      selectedCount_many: '{{count}} seçildi',
      selectedCount_other: '{{count}} seçildi',
      accordingToCondition: 'Koşula göre',
      range: '{{from}} ile {{to}} arası',
      showing: 'Gösterilen:',
    },
  },
  dataBrowser: {
    addFilter: 'Filtre ekle',
    selectField: 'Alan seç',
    configureFilter: 'Filtreyi yapılandır',
    noResults: 'Sonuç yok',
    searchPlaceholder: 'Ara',
    more: 'Daha fazla...',
    filter: 'Filtre',
    addMeasure: 'Ölçüm ekle',
    formula: 'Formül',
  },
  pivotTable: {
    grandTotal: 'Genel toplam',
    subTotal: '{{value}} Toplamı',
    limits: {
      baseNote:
        'Toplamlar, pano sahibi tarafından ayarlandıysa, tam verilere atıfta bulunabilir. Kullanılabilirse, daha az satır ve sütun göstermek için filtreler kullanabilirsiniz.',
      rowsLimit: 'Pivot tablosu {{recordsCount}} kayıtla sınırlıdır',
      columnsLimit: 'Pivot tablosu {{columnsCount}} sütunla sınırlıdır',
      columnsAndRowsLimit:
        'Pivot tablosu {{recordsCount}} kayıt ve {{columnsCount}} sütunla sınırlıdır',
    },
    headerFilter: {
      openFilter: '{{field}} filtrele',
      openFilteredFilter: '{{field}} filtrele, filtrelendi',
      lockedNote: 'Pano sahibi tarafından kilitlendi',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Geri al',
      redo: 'Yinele',
      cancel: 'İptal',
      apply: 'Uygula',
      editLayout: 'Düzeni düzenle',
      viewMode: 'Görüntüleme moduna geç',
      showFilters: 'Filtreleri göster',
      hideFilters: 'Filtreleri gizle',
      columns: 'Sütunlar',
      column: 'Sütun',
    },
    filtersPanel: {
      updateOnEveryChange: 'Her Değişiklikte Güncelle',
    },
    updateBall: {
      caption: 'GÜNCELLE',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Atla',
    jumpableTooltip: 'Bu widget atlanabilir',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'İlk ay',
      lastMonth: 'Son ay',
      previousMonth: 'Önceki ay',
      nextMonth: 'Sonraki ay',
      previousGroup: 'Önceki grup',
      nextGroup: 'Sonraki grup',
    },
  },
  filterTile: {
    menu: {
      lock: 'Kilitle',
      unlock: 'Kilidi Aç',
      lockGroup: 'Grubu Kilitle',
      unlockGroup: 'Grubun Kilidini Aç',
    },
    toggleSwitch: 'Filtreyi etkinleştir/devre dışı bırak',
    linkedToWidget: {
      label: "Filtre widget'ına bağlı",
      tooltip: 'Bu filtre filtre panelinden düzenlenemez. Değerleri doğrudan panoda değiştirin.',
      infoAriaLabel: "Filtre widget'ı bağlantısı bilgisi",
    },
    convertToWidget: {
      menuItem: 'Panele ekle',
      dialog: {
        title: 'Panele ekle',
        confirm: 'Ekle',
        question: 'Yine de eklemek istiyor musunuz?',
        stem: "Aynı ayarlara sahip bir filtre widget'ı yapılandırılamaz. Bu filtreyi panele eklemek:",
        single: {
          makeRegular:
            "Aynı ayarlara sahip bir filtre widget'ı yapılandırılamaz. Bu filtreyi panele eklemek filtreyi normal filtreye dönüştürür.",
          includeAll:
            "Aynı ayarlara sahip bir filtre widget'ı yapılandırılamaz. Bu filtreyi panele eklemek filtreyi 'Tümünü dahil et' filtresine dönüştürür.",
        },
        changes: {
          makeRegular: 'filtreyi normal filtreye dönüştürür',
          includeAll: "filtreyi 'Tümünü dahil et' filtresine dönüştürür",
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Gösterge grafiği',
    },
    visualization: {
      label: 'Veri görselleştirme',
    },
    pivotTable: {
      label: 'Pivot tablo',
    },
    table: {
      label: 'Veri tablosu',
      totalRows: 'Toplam: {{formattedCount}} satır',
      rowsRange: '{{start}}-{{end}}. satırlar',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Sankey grafiğinde {{stageCount}} aşama var; {{softLimit}} değerinden fazlası genellikle okunamaz bir diyagram üretir. Daha az kategori sütunu veya daha sıkı filtreler kullanın.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'önceki yıla göre',
      vsPriorQuarter: 'önceki çeyreğe göre',
      vsPriorMonth: 'önceki aya göre',
      vsPriorWeek: 'önceki haftaya göre',
      vsPriorDay: 'önceki güne göre',
      vsPriorPeriod: 'önceki döneme göre',
      vsBaseline: '{{label}} ile karşılaştırma',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: 'hedefe göre {{percent}} ({{goalValue}})',
      toGo: '{{value}} kaldı',
    },
    percentFormat: '{{sign}}%{{value}}',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} seçili',
      latestOfSelected: '{{period}} · {{count}} seçimin sonuncusu',
    },
  },
  loadingOverlay: {
    label: 'İçerik yükleniyor',
  },
  queryDefinition: {
    showMorePills: '{{count}} tane daha göster',
    showLess: 'Daha az göster',
    connectorBy: 'göre',
    connectorWhere: 'koşul',
    tooltipType: 'Tür',
    tooltipColumn: 'Sütun',
    tooltipFormula: 'Formül',
    filterPill: {
      customFilter: 'özel filtre',
      empty: 'boş',
      notEmpty: 'boş değil',
      not: '{{value}} değil',
      and: 've',
      or: 'veya',
      moreValues: '{{values}} +{{count}} daha',
      range: '{{from}} - {{to}}',
      fromToLatest: '{{from}} - en geç tarih',
      earliestTo: 'en erken tarih - {{to}}',
      dependentOn: '{{parents}} öğesine bağlı',
      dependentFilter: 'bağımlı filtre',
      text: {
        contains: '{{value}} içerir',
        startsWith: '{{value}} ile başlar',
        endsWith: '{{value}} ile biter',
        doesntEqual: '{{value}} değerine eşit değil',
        doesntStartWith: '{{value}} ile başlamaz',
        doesntContain: '{{value}} içermez',
        doesntEndWith: '{{value}} ile bitmez',
        like: '{{value}} benzeri',
      },
      ranking: {
        top: 'İlk {{count}}',
        bottom: 'Son {{count}}',
        by: '{{measure}} göre {{rank}}',
      },
      relative: {
        last: 'son {{count}} {{unit}}',
        next: 'sonraki {{count}} {{unit}}',
        lastTo: '{{date}} tarihine kadar son {{count}} {{unit}}',
        nextFrom: '{{date}} tarihinden itibaren {{count}} {{unit}}',
        includingCurrent: '{{period}} (mevcut dahil)',
        withOffset: '{{period}}, kaydırma {{offset}}',
        today: 'bugün',
        thisWeek: 'bu hafta',
        thisMonth: 'bu ay',
        thisQuarter: 'bu çeyrek',
        thisYear: 'bu yıl',
      },
      units: {
        year_one: 'yıl',
        year_few: 'yıl',
        year_many: 'yıl',
        year_other: 'yıl',
        quarter_one: 'çeyrek',
        quarter_few: 'çeyrek',
        quarter_many: 'çeyrek',
        quarter_other: 'çeyrek',
        month_one: 'ay',
        month_few: 'ay',
        month_many: 'ay',
        month_other: 'ay',
        week_one: 'hafta',
        week_few: 'hafta',
        week_many: 'hafta',
        week_other: 'hafta',
        day_one: 'gün',
        day_few: 'gün',
        day_many: 'gün',
        day_other: 'gün',
        hour_one: 'saat',
        hour_few: 'saat',
        hour_many: 'saat',
        hour_other: 'saat',
        minute_one: 'dakika',
        minute_few: 'dakika',
        minute_many: 'dakika',
        minute_other: 'dakika',
      },
    },
  },
  measures: {
    countShort: '{{level}} sayısı',
    countDistinct: 'Benzersizleri Say',
    count: 'Tümünü say',
    average: 'Ortalama',
    sum: 'Toplam',
    min: 'Min',
    max: 'Maks',
    stdev: 'Standart sapma',
    median: 'Medyan',
    variance: 'Varyans',
  },
  browser: {
    searchPlaceholder: 'Ara',
    searchAriaLabel: 'Ara',
    clearSearch: 'Aramayı temizle',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: '“{{query}}” ile eşleşen öğe yok',
    noItems: 'Gösterilecek öğe yok',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Bu filtrelere uyan öğe yok',
    clearFilters: 'Filtreleri temizle',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: '{{filter}} içinde ara',
      searchPlaceholder: 'Ara',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Sonuç yok',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: '{{filter}} filtresini temizle',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Sıralama ölçütü',
    },
    nothingSelected: 'Hiçbir şey seçilmedi',
    selectedCount_one: '{{count}} öğe seçildi',
    selectedCount_few: '{{count}} öğe seçildi',
    selectedCount_many: '{{count}} öğe seçildi',
    selectedCount_other: '{{count}} öğe seçildi',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Öğeyi seç',
    clearSelection: 'Seçimi temizle',
    confirmButton: 'Seç',
    cancelButton: 'İptal',
    list: {
      nameColumn: 'Ad',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Bu sayfadakilerin tümünü seç',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'artan sıralı',
      sortedDescending: 'azalan sıralı',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: '{{column}} sütununu yeniden boyutlandır',
    },
    view: {
      label: 'Görünüm',
      grid: 'Izgara görünümü',
      list: 'Liste görünümü',
    },
    pager: {
      label: 'Sayfalar',
      rowsPerPage: 'Sayfa başına satır:',
      previous: 'Önceki',
      next: 'Sonraki',
      /** Name of a page number button. */
      goToPage: 'Sayfa {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{count}} öğeden {{from}}–{{to}}',
      range_few: '{{count}} öğeden {{from}}–{{to}}',
      range_many: '{{count}} öğeden {{from}}–{{to}}',
      range_other: '{{count}} öğeden {{from}}–{{to}}',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Gösterilecek widget yok',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Bu filtrelere uyan widget yok',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Veri kaynağı',
        dashboard: 'Pano',
        widgetType: 'Widget türü',
        chartType: 'Grafik türü',
        owner: 'Yazar',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Son kullanılanlar',
        lastModified: 'Son değiştirilme',
        name: 'Ad',
        dashboard: 'Pano',
        author: 'Yazar',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Grafik',
        pivot: 'Pivot tablo',
        text: 'Metin',
        filter: 'Filtre',
        narrative: 'Anlatı',
        custom: 'Özel',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Alan',
        areamap: 'Alan haritası',
        arearange: 'Alan aralığı',
        bar: 'Çubuk',
        boxplot: 'Kutu grafiği',
        calendarHeatmap: 'Takvim ısı haritası',
        column: 'Sütun',
        funnel: 'Huni',
        indicator: 'Gösterge',
        kpi: 'KPI',
        line: 'Çizgi',
        pie: 'Pasta',
        polar: 'Kutupsal',
        sankey: 'Sankey',
        scatter: 'Dağılım',
        scattermap: 'Dağılım haritası',
        streamgraph: 'Akış grafiği',
        sunburst: 'Güneş patlaması',
        table: 'Tablo',
        treemap: 'Ağaç haritası',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{count}} widgetten {{from}}–{{to}}',
      pageRange_few: '{{count}} widgetten {{from}}–{{to}}',
      pageRange_many: '{{count}} widgetten {{from}}–{{to}}',
      pageRange_other: '{{count}} widgetten {{from}}–{{to}}',
      selectedCount_one: '{{count}} widget seçildi',
      selectedCount_few: '{{count}} widget seçildi',
      selectedCount_many: '{{count}} widget seçildi',
      selectedCount_other: '{{count}} widget seçildi',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Boyutlar',
        measures: 'Ölçüler',
        dashboard: 'Pano',
        dataSource: 'Veri kaynağı',
        author: 'Yazar',
        lastModified: 'Değiştirilme',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# benzersiz',
    count: '#',
    sum: 'Toplam',
    average: 'Ortalama',
    min: 'Min',
    max: 'Maks',
    median: 'Medyan',
    variance: 'Varyans',
    stdev: 'Standart sapma',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'İstatistiksel',
        text: 'Metin',
        math: 'Matematik',
        datetime: 'Tarih ve Saat',
        other: 'Diğer',
      },
      args: {
        rExpression: 'R ifadesi',
        aggregation: 'toplama',
        condition: 'koşul',
        continuous: 'sürekli',
        cumulative: 'kümülatif',
        dateField: 'tarih alanı',
        decimalPlaces: 'ondalık basamak',
        degreesOfFreedom: 'serbestlik derecesi',
        divisor: 'bölen',
        endDate: 'bitiş tarihi',
        expression: 'ifade',
        field: 'alan',
        groupByField: 'alana göre grupla',
        high: 'üst sınır',
        lambda: 'lambda',
        length: 'uzunluk',
        low: 'alt sınır',
        mean: 'ortalama',
        newString: 'yeni dize',
        numberOfDays: 'gün sayısı',
        numberOfHours: 'saat sayısı',
        numberOfMinutes: 'dakika sayısı',
        numberOfMonths: 'ay sayısı',
        numberOfPeriods: 'dönem sayısı',
        numberOfQuarters: 'çeyrek yıl sayısı',
        numberOfSeconds: 'saniye sayısı',
        numberOfYears: 'yıl sayısı',
        numericField: 'sayısal alan',
        oldString: 'eski dize',
        ordering: 'sıralama',
        power: 'kuvvet',
        rankType: 'sıralama türü',
        recycle: 'geri dönüştür',
        result: 'sonuç',
        standardDeviation: 'standart sapma',
        startDate: 'başlangıç tarihi',
        startPosition: 'başlangıç konumu',
        text: 'metin',
        valueIfFalse: 'yanlışsa değer',
        valueIfTrue: 'doğruysa değer',
      },
      AVG: {
        name: 'Ortalama',
        description: 'Verilen değerlerin ortalamasını hesaplar.',
        forms: {
          '1': 'Toplanmış tüm "alana göre grupla" üyelerinin toplama değerlerinin ortalamasını verir.',
        },
      },
      CONTRIBUTION: {
        name: 'Katkı',
        description: 'Toplamın yüzdesini hesaplar.',
      },
      CORREL: {
        name: 'Korelasyon',
        description: 'İki sayısal alanın korelasyon katsayısını verir.',
        forms: {
          '1': 'Başka bir alana göre gruplandırılmış iki sayısal alanın korelasyon katsayısını verir.',
        },
      },
      COUNT: {
        name: 'Sayım',
        description: 'Verilen değerler içindeki benzersiz değerlerin sayısını sayar.',
        forms: {
          '1': 'Tüm toplu "alana göre grupla" üyelerinden gelen benzersiz toplama değerlerinin sayısını verir.',
        },
      },
      DUPCOUNT: {
        name: 'Tümünü Say',
        description:
          'Kopyalar da dahil olmak üzere belirli bir öğe listesinin gerçek öğe sayısını verir.',
      },
      COVARP: {
        name: 'Kovaryans (Popülasyon)',
        description: "Sayısal alan A ile sayısal alan B'nin popülasyon kovaryansını verir.",
        forms: {
          '1': 'İki toplamanın "alana göre grupla" ile gruplandırılmış popülasyon kovaryansını verir.',
        },
      },
      COVAR: {
        name: 'Kovaryans (Örnek)',
        description: "Sayısal alan A ile sayısal alan B'nin örnek kovaryansını verir.",
        forms: {
          '1': 'Verilen iki toplamanın "alana göre grupla" ile gruplandırılmış örnek kovaryansını verir.',
        },
      },
      EXPONDIST: {
        name: 'Üstel Dağılım',
        description:
          'Belirli bir değer ve verilen dağılım parametresi lambdası için üstel dağılımı verir. Kümülatif: TRUE = Kümülatif dağılım işlevi, FALSE = Olasılık yoğunluk işlevi.',
      },
      INTERCEPT: {
        name: 'Kesişme',
        description:
          'Verilen x- ve y- değerleri serisiyle doğrusal regresyon çizgisinin kesişimini verir.',
      },
      LARGEST: {
        name: 'En büyük',
        description: "Bir alandaki k'inci en büyük değeri verir.",
      },
      MAX: {
        name: 'Maksimum',
        description: 'Verilen değerler arasındaki maksimum değeri verir.',
        forms: {
          '1': 'Verilen tarihler arasındaki en geç tarihi döndürür.',
          '2': 'Toplanmış tüm "alana göre grupla" üyelerinden maksimum toplama değerini verir.',
        },
      },
      MEDIAN: {
        name: 'Medyan',
        description: 'Verilen değerlerin medyanını hesaplar.',
      },
      MIN: {
        name: 'Minimum',
        description: 'Verilen değerler arasındaki minimum değeri verir.',
        forms: {
          '1': 'Verilen tarihler arasındaki en erken tarihi döndürür.',
          '2': 'Toplanmış tüm "alana göre grupla" üyelerinden minimum toplama değerini verir.',
        },
      },
      MODE: {
        name: 'Tepe Değer',
        description: 'Bir alanda en sık ortaya çıkan değeri verir.',
      },
      NORMDIST: {
        name: 'Normal Dağılım',
        description:
          'Belirli bir değer, verilen dağılım ortalaması ve standart sapma için normal dağılımı verir. Kümülatif: TRUE = Kümülatif Normal Dağılım İşlevi, FALSE = Normal Olasılık Yoğunluk İşlevi.',
      },
      PERCENTILE: {
        name: 'Yüzdelik',
        description:
          "Verilen alandan k'inci yüzdelik değerini verir. k, 0 ile 1 arasında (dahil) herhangi bir sayıdır.",
        forms: {
          '1': 'Toplama değerlerinin "alana göre grupla" üyeleri üzerinden k\'inci yüzdeliğini verir. k, 0 ile 1 arasında (dahil) herhangi bir sayıdır.',
        },
      },
      POISSONDIST: {
        name: 'Poisson Dağılımı',
        description:
          'Belirli bir değer ve verilen dağılım ortalaması için poisson dağılımını verir. Kümülatif: TRUE = Kümülatif dağılım işlevi, FALSE = Olasılık kütle işlevi.',
      },
      QUARTILE: {
        name: 'Çeyrek bölüm',
        description:
          "Belirli bir alanın k'inci çeyrek bölümünü verir.\nk = 0, Minimum değeri verir.\nk = 1, ilk çeyrek bölümü verir (25. yüzdelik).\nk = 2, Medyan değerini verir (50. yüzdelik).\nk = 3, üçüncü çeyrek bölümü verir (75. yüzdelik).\nk = 4, Maksimum değeri verir.",
        forms: {
          '1': 'Verilen sayısal ifadenin "alana göre grupla" başına k\'inci çeyrek bölümünü verir.',
        },
      },
      RANK: {
        name: 'Sıra',
        description:
          'Değerler listesindeki bir değerin sırasını verir.\n"ASC/DESC" - İsteğe bağlı. Varsayılan olarak sıralama düzeni artandır.\n"sıralama türü" - İsteğe bağlı. Varsayılan olarak tür standart rekabet sıralamasıdır ("1224" sıralaması). Ayrıca değiştirilmiş rekabet sıralamasını ("1334" sıralaması), yoğun sıralamayı ("1223" sıralaması) ve sıra sıralamasını ("1234" sıralaması) da destekler.',
        forms: {
          '1': 'Değerler listesindeki bir değerin sırasını verir.\n"ASC/DESC" - İsteğe bağlı. Varsayılan olarak sıralama düzeni artandır.\n"sıralama türü" - İsteğe bağlı. Varsayılan olarak tür standart rekabet sıralamasıdır ("1224" sıralaması). Ayrıca değiştirilmiş rekabet sıralamasını ("1334" sıralaması), yoğun sıralamayı ("1223" sıralaması) ve sıra sıralamasını ("1234" sıralaması) da destekler.\nalana göre grupla 1, alana göre grupla 2, … - Sıralamayı bölümlere ayıran alanlar; her biri aynı zamanda widget\'ın bir boyutu olmalıdır.',
        },
      },
      SKEWP: {
        name: 'Çarpıklık (Popülasyon)',
        description:
          'Popülasyondaki belirli bir değerin dağılımının çarpıklığını verir. Bir "alana göre grupla" verildiğinde, toplamanın bu alanın üyeleri üzerindeki çarpıklığını verir.',
        forms: {
          '1': 'Popülasyonda, "alana göre grupla" üyeleri üzerinden toplama değerlerinin dağılımının çarpıklığını döndürür.',
        },
      },
      SKEW: {
        name: 'Çarpıklık (Örnek)',
        description:
          'Belirli bir değerin dağılımının çarpıklığını verir (örnek). Bir "alana göre grupla" verildiğinde, toplamanın bu alanın üyeleri üzerindeki çarpıklığını verir.',
        forms: {
          '1': 'Toplama değerlerinin "alana göre grupla" üyeleri üzerinden dağılımının çarpıklığını döndürür.',
        },
      },
      SLOPE: {
        name: 'Eğim',
        description:
          'Verilen x ve y değerleri serisi boyunca doğrusal regresyon çizgisinin eğimini verir.\nNot: Tarih ve Saat veri türleri desteklenmez. Bu türleri özel sayısal alanlara dönüştürün.',
      },
      STDEVP: {
        name: 'Standart Sapma (Popülasyon)',
        description: 'Verilen değerlerin Standart Sapmasını verir (Popülasyon).',
      },
      STDEV: {
        name: 'Standart Sapma (Örnek)',
        description: 'Verilen değerlerin Standart Sapmasını verir (Örnek).',
      },
      TDIST: {
        name: 'T Dağılımı',
        description:
          'Belirli bir değer ve verilen serbestlik derecesi sayısı (≥ 1 olmalıdır) için Student T dağılımını verir. Kümülatif: TRUE = Kümülatif Dağılım İşlevi, FALSE = Olasılık Yoğunluk İşlevi.',
      },
      VARP: {
        name: 'Varyans (Popülasyon)',
        description: 'Verilen değerlerin Varyansını verir (Popülasyon).',
      },
      VAR: {
        name: 'Varyans (Örnek)',
        description: 'Verilen değerlerin Varyansını verir (Örnek).',
      },
      CONCAT: {
        name: 'Birleştir',
        description: 'İki veya daha fazla ayrı ifadeyi tek bir birleşik ifadede birleştirir.',
      },
      CONTAINS: {
        name: 'İçerir',
        description:
          'İfade, metni içeriyorsa true döndürür. Yalnızca IF veya CASE WHEN içinde koşul olarak kullanılabilir.',
      },
      ENDSWITH: {
        name: 'İle Biter',
        description:
          'İfade, metin ile bitiyorsa true döndürür. Yalnızca IF veya CASE WHEN içinde koşul olarak kullanılabilir.',
      },
      LEFT: {
        name: 'Sol',
        description: 'İfade değerinin en soldaki uzunluk kadar karakterini döndürür.',
      },
      LENGTH: {
        name: 'Uzunluk',
        description: 'İfade değerinin uzunluğunu döndürür.',
      },
      LIKE: {
        name: 'Desenle Eşleşir',
        description:
          'İfade, metin içindeki desenle eşleşiyorsa true döndürür. Herhangi sayıda karakter için %, tek bir karakter için _ kullanın. Yalnızca IF veya CASE WHEN içinde koşul olarak kullanılabilir.',
      },
      REPLACEALL: {
        name: 'Tümünü Değiştir',
        description:
          'İfade içindeki tüm eski dize geçişlerini yeni dize ile değiştirerek döndürür.',
      },
      RIGHT: {
        name: 'Sağ',
        description: 'İfade değerinin en sağdaki uzunluk kadar karakterini döndürür.',
      },
      STARTSWITH: {
        name: 'İle Başlar',
        description:
          'İfade, metin ile başlıyorsa true döndürür. Yalnızca IF veya CASE WHEN içinde koşul olarak kullanılabilir.',
      },
      SUBSTRING: {
        name: 'Alt Dize',
        description:
          'İfade değerinin başlangıç konumundan başlayan karakterlerini döndürür. Uzunluk belirtilmezse sona kadar tüm karakterleri döndürür. İlk karakter 1. konumdadır.',
      },
      TOSTRING: {
        name: 'Dizeye Dönüştür',
        description:
          'Giriş değerini dize biçimine dönüştürür. Metin alanları değiştirilmeden döndürülür.',
      },
      ABS: {
        name: 'Mutlak Değer',
        description: 'Verilen değerin mutlak değerini verir.',
      },
      ACOS: {
        name: 'Acos',
        description:
          'Kosinüsü, verilen sayısal ifade olan açıyı radyan cinsinden verir. Arkosin olarak da bilinir.',
        note: 'ACOS yalnızca -1 ile 1 arasındaki değerleri alır; bu nedenle örnekte toplam yerine maliyetin gelire oranı kullanılır.',
      },
      ASIN: {
        name: 'Ark sinüs',
        description:
          'Sinüsü, verilen sayısal ifade olan açıyı radyan cinsinden verir. Ark sinüs olarak da bilinir.',
        note: 'ASIN yalnızca -1 ile 1 arasındaki değerleri alır; bu nedenle örnekte toplam yerine maliyetin gelire oranı kullanılır.',
      },
      ATAN: {
        name: 'Atan',
        description:
          'Tanjantı, verilen sayısal ifade olan açıyı radyan cinsinden verir. Arktanjant olarak da bilinir.',
      },
      CEILING: {
        name: 'Tavan',
        description: '"1" öğesinin en yakın katına yukarı yuvarlanan sayıyı verir.',
      },
      COS: {
        name: 'Kosinüs',
        description: 'Belirli bir açının (radyan cinsinden) trigonometrik kosinüsünü verir.',
      },
      COSH: {
        name: 'Cosh',
        description: 'Verilen değerin hiperbolik kosinüsünü verir.',
      },
      COT: {
        name: 'Kotanjant',
        description: 'Belirli bir açının (radyan cinsinden) trigonometrik kotanjantını verir.',
      },
      EXP: {
        name: 'Üstel',
        description: 'Verilen değerin üstel değerini verir.',
      },
      FLOOR: {
        name: 'Taban',
        description: '"1" öğesinin en yakın katına aşağı yuvarlanan sayıyı verir.',
      },
      LN: {
        name: 'Ln',
        description: 'Verilen değerin e tabanlı logaritmasını verir.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Verilen değerin 10 tabanlı logaritmasını verir.',
      },
      MOD: {
        name: 'Mod',
        description: 'Bir sayı bir bölenle bölündükten sonra kalanı verir.',
      },
      POWER: {
        name: 'Kuvvet',
        description: 'Verilen değerin verilen kuvvete yükseltilmiş sonuçlarını verir.',
      },
      QUOTIENT: {
        name: 'Bölüm',
        description: 'Bir bölümün tamsayı kısmını verir.',
      },
      ROUND: {
        name: 'Yuvarla',
        description: 'Belirtilen sayıda basamağa yuvarlanan sayıyı verir.',
      },
      SIN: {
        name: 'Sinüs',
        description: 'Verilen açının (radyan cinsinden) trigonometrik sinüsünü verir.',
      },
      SINH: {
        name: 'Sinh',
        description: 'Verilen değerin hiperbolik sinüsünü verir.',
      },
      SQRT: {
        name: 'Kare kök',
        description: 'Verilen değerin karekökünü verir.',
      },
      SUM: {
        name: 'Toplam',
        description: 'Verilen değerlerin toplamını hesaplar.',
        forms: {
          '1': 'Toplanmış tüm "alana göre grupla" üyelerinden toplama değerlerinin toplamını verir.',
        },
      },
      TAN: {
        name: 'Tanjant',
        description: 'Belirli bir açının (radyan cinsinden) trigonometrik tanjantını verir.',
      },
      TANH: {
        name: 'Tanh',
        description: 'Verilen değerin hiperbolik tanjantını verir.',
      },
      ADDDAYS: {
        name: 'Gün Ekle',
        description: 'Belirtilen tarih ve saate gün sayısı eklenmiş değeri döndürür.',
      },
      ADDHOURS: {
        name: 'Saat Ekle',
        description: 'Belirtilen tarih ve saate saat sayısı eklenmiş değeri döndürür.',
      },
      ADDMINUTES: {
        name: 'Dakika Ekle',
        description: 'Belirtilen tarih ve saate dakika sayısı eklenmiş değeri döndürür.',
      },
      ADDMONTHS: {
        name: 'Ay Ekle',
        description: 'Belirtilen tarih ve saate ay sayısı eklenmiş değeri döndürür.',
      },
      ADDQUARTERS: {
        name: 'Çeyrek Yıl Ekle',
        description: 'Belirtilen tarih ve saate çeyrek yıl sayısı eklenmiş değeri döndürür.',
      },
      ADDSECONDS: {
        name: 'Saniye Ekle',
        description: 'Belirtilen tarih ve saate saniye sayısı eklenmiş değeri döndürür.',
      },
      ADDYEARS: {
        name: 'Yıl Ekle',
        description: 'Belirtilen tarih ve saate yıl sayısı eklenmiş değeri döndürür.',
      },
      CURRENTDATE: {
        name: 'Geçerli Tarih',
        description:
          'Bugünün tarihini, saat 00:00:00 olarak ayarlanmış şekilde döndürür. Bağımsız değişken almaz.',
      },
      DDIFF: {
        name: 'Gün Farkı',
        description:
          'Gün bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
        calculatedDimension: {
          description: 'Gün bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Bu ayın verileri ile bir önceki ayın verileri arasındaki farkı hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: 'Geçerli dönem ile önceki dönem arasındaki farkı hesaplar.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Bu çeyrek yıl verileri ile önceki çeyrek yıl verileri arasındaki farkı hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Bu haftanın verileri ile önceki haftaya ait veriler arasındaki farkı hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          'Bu yılın verileri ile önceki yıla ait veriler arasındaki farkı hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      GETDAY: {
        name: 'Günü Al',
        description: 'Belirtilen tarih ve saatin gününü temsil eden bir tam sayı döndürür.',
      },
      GETHOUR: {
        name: 'Saati Al',
        description: 'Belirtilen tarih ve saatin saatini temsil eden bir tam sayı döndürür.',
      },
      GETMINUTE: {
        name: 'Dakikayı Al',
        description: 'Belirtilen tarih ve saatin dakikasını temsil eden bir tam sayı döndürür.',
      },
      GETMONTH: {
        name: 'Ayı Al',
        description: 'Belirtilen tarih ve saatin ayını temsil eden bir tam sayı döndürür.',
      },
      GETQUARTER: {
        name: 'Çeyrek Yılı Al',
        description: 'Belirtilen tarih ve saatin çeyrek yılını temsil eden bir tam sayı döndürür.',
      },
      GETSECOND: {
        name: 'Saniyeyi Al',
        description: 'Belirtilen tarih ve saatin saniyesini temsil eden bir tam sayı döndürür.',
      },
      GETYEAR: {
        name: 'Yılı Al',
        description: 'Belirtilen tarih ve saatin yılını temsil eden bir tam sayı döndürür.',
      },
      GROWTH: {
        name: 'Büyüme',
        description:
          "Zaman içindeki büyümeyi hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nÖrneğin:\nBu ay değeriniz 12 ve geçen ay 10 ise, bu ayki Büyümeniz %20'dir (0,2).\nHesaplama: (12 - 10) / 10 = 0,2.\nBu yıl değeriniz 80 ve geçen yıl 100 ise, bu yılki Büyümeniz %-20'dir (-0,2).\nHesaplama: (80 - 100) / 100 = -0,2.",
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Geçen aydan geçerli aya uzanan büyümeyi hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Geçen çeyrek yıldan geçerli çeyrek yıla uzanan büyümeyi hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Geçen haftadan geçerli haftaya uzanan büyümeyi hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Geçen yıldan geçerli yıla uzanan büyümeyi hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      GROWTHRATE: {
        name: 'Büyüme Oranı',
        description:
          "Zaman içindeki büyüme oranını hesaplar. Kullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nÖrneğin:\nBu ay değeriniz 12 ve geçen ay 10 ise, bu ayki Büyüme oranınız 12/10 = %120'dir (1,2).\nHesaplama: 12 / 10 = 1,2.\nBu yıl değeriniz 80 ve geçen yıl 100 ise, bu yılki Büyümeniz 80/100 = %80'dir (0,8).\nHesaplama: 80 / 100 = 0,8.",
      },
      HDIFF: {
        name: 'Saat Farkı',
        description:
          'Saat bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
        calculatedDimension: {
          description: 'Saat bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.',
        },
      },
      MNDIFF: {
        name: 'Dakika Farkı',
        description:
          'Dakika bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
      },
      MDIFF: {
        name: 'Ay Farkı',
        description:
          'Ay bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
        calculatedDimension: {
          description: 'Ay bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.',
        },
      },
      MTDAVG: {
        name: 'Ay Başından Bugüne Ortalama',
        description:
          'Ay başından geçerli zaman dönemi üyesine kadar geçen ortalamayı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl ise 0 değerini verir.',
      },
      MTDSUM: {
        name: 'Ay Başından Bugüne Toplam',
        description:
          'Ay başından geçerli zaman dönemi üyesine kadar geçen toplamı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl ise 0 değerini verir.',
      },
      NEXT: {
        name: 'Sonraki',
        description:
          'Tarih alanında, geçerli üyeden dönem sayısı kadar sonraki zaman dönemi üyesini verir.\nBu işlev tek başına değil, yalnızca bir kapsam işlevi olarak çalışır.\nÖrnek, geçerli üyeden 2 ay sonraki değeri verir.',
      },
      NOW: {
        name: 'Şimdi',
        description:
          'Geçerli zaman aralığının değerini verir. Gün, ay, çeyrek yıl veya yılı destekler. Şimdi işlevi bir tarih boyutu ve düzeyi alır ve o boyuttaki geçerli sorgu yürütme süresiyle eşleşen tüm üyeleri verir.\nNot: Bu işlev tek başına değil, yalnızca bir kapsam işlevi olarak çalışır.\nÖrnek, geçerli günün değerini verir.',
      },
      PASTDAY: {
        name: 'Geçmiş Gün',
        description: 'Geçmiş (önceki) günün değerini hesaplar.',
        forms: {
          '1': 'Geçmiş (önceki) günün tarih değerini döndürür.',
        },
      },
      PASTMONTH: {
        name: 'Geçmiş Ay',
        description:
          'Geçmiş (önceki) ay aynı dönemin değerini hesaplar.\nÖrneğin:\nBelirli bir güne bakıyorsanız, aynı günün bir ay önceki değerini göreceksiniz.',
        forms: {
          '1': 'Geçmiş (önceki) ayda aynı dönemin tarih değerini döndürür.',
        },
      },
      PASTQUARTER: {
        name: 'Geçmiş Çeyrek Yıl',
        description:
          'Geçmiş (önceki) çeyrek yılda aynı dönemin değerini hesaplar.\nÖrneğin:\nBelirli bir güne bakıyorsanız, aynı günün bir çeyrek yıl önceki değerini göreceksiniz.\nBelirli bir aya bakıyorsanız, aynı ayın bir çeyrek yıl önceki değerini göreceksiniz.',
        forms: {
          '1': 'Geçmiş (önceki) çeyrek yılda aynı dönemin tarih değerini döndürür.',
        },
      },
      PASTWEEK: {
        name: 'Geçmiş Hafta',
        description: 'Geçmiş (önceki) hafta aynı dönemin değerini hesaplar.',
        forms: {
          '1': 'Geçmiş (önceki) haftada aynı dönemin tarih değerini döndürür.',
        },
      },
      PASTYEAR: {
        name: 'Geçmiş Yıl',
        description:
          'Geçmiş (önceki) yılda aynı dönemin değerini hesaplar.\nÖrneğin:\nBelirli bir güne bakıyorsanız, aynı günün bir yıl önceki değerini göreceksiniz.\nBelirli bir aya bakıyorsanız, aynı ayın bir yıl önceki değerini göreceksiniz.',
        forms: {
          '1': 'Geçmiş (önceki) yılda aynı dönemin tarih değerini döndürür.',
        },
      },
      PREV: {
        name: 'Önceki',
        description:
          'Tarih alanında, geçerli üyeden dönem sayısı kadar önceki zaman dönemi üyesini verir. Bu işlev tek başına değil, yalnızca bir kapsam işlevi olarak çalışır.\nÖrnek, 2 ay önceki değeri verir.',
      },
      QDIFF: {
        name: 'Çeyrek Yıl Farkı',
        description:
          'Çeyrek yıl bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
      },
      QTDAVG: {
        name: 'Çeyrek Yıldan Bugüne Ortalama',
        description:
          'Çeyrek yılın başından geçerli zaman dönemi üyesine kadar geçen ortalamayı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl ise 0 değerini verir.',
      },
      QTDSUM: {
        name: 'Çeyrek Yıldan Bugüne Toplam',
        description:
          'Çeyrek yılın başından geçerli zaman dönemi üyesine kadar geçen toplamı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl ise 0 değerini verir.',
      },
      SDIFF: {
        name: 'Saniye Farkı',
        description:
          'Saniye bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
      },
      TODATETIME: {
        name: 'Tarih ve Saate Dönüştür',
        description:
          'Bir metin değerini tarih ve saate dönüştürür.\nKabul edilen biçimler:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nSaat belirtilmezse 00:00:00 olarak ayarlanır.',
      },
      WTDAVG: {
        name: 'Hafta Başından Bugüne Ortalama',
        description:
          'Hafta başından geçerli zaman dönemi üyesine kadar geçen ortalamayı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl, çeyrek yıl veya ay ise 0 değerini verir.',
      },
      WTDSUM: {
        name: 'Hafta Başından Bugüne Toplam',
        description:
          'Hafta başından geçerli zaman dönemi üyesine kadar geçen toplamı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.\nEtkin zaman çözünürlüğü yıl, çeyrek yıl veya ay ise 0 değerini verir.',
      },
      YDIFF: {
        name: 'Yıl Farkı',
        description:
          'Yıl bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.\nBir ölçüde, bunu AVG gibi bir toplamanın içine alın.',
        calculatedDimension: {
          description: 'Yıl bazında başlangıç tarihi ve bitiş tarihi arasındaki farkı verir.',
        },
      },
      YTDAVG: {
        name: 'Yılbaşından Bugüne Ortalama',
        description:
          'Yılbaşından geçerli zaman dönemi üyesine kadar geçen ortalamayı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      YTDSUM: {
        name: 'Yılbaşından Bugüne Toplam',
        description:
          'Yılbaşından geçerli zaman dönemi üyesine kadar geçen toplamı verir.\nKullanılacak zaman boyutu, widget/panodaki zaman çözünürlüğüne göre belirlenir.',
      },
      ALL: {
        name: 'Tümü',
        description: 'Boyutta ayarlanan kapsamı yok sayar.',
        note: 'Örnek, Country filtresinde ne seçili olursa olsun tüm ülkelerdeki satışları okur.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Doğru olarak değerlendirilen ilk koşulun sonucunu döndürür.\nHiçbir koşul doğru değilse, tanımlanmışsa ELSE sonucu döndürülür.',
      },
      IF: {
        name: 'If',
        description:
          'Koşul doğru olduğunda "doğruysa değer"i ve koşul yanlış olduğunda "yanlışsa değer"i döndürür. İç içe koşullu ifadeler desteklenir.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          'İfade veri içermiyorsa doğru değerini verir (Boş). Koşullu ifadeler yazarken bir koşul olarak kullanılabilir.',
        calculatedDimension: {
          description:
            'İfade boşsa (Null) true, bir değeri varsa false döndürür. Yalnızca bir CASE WHEN veya IF ifadesinin koşulunda kullanın.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'İfadenin bir değeri varsa true, boşsa (Null) false döndürür. Yalnızca bir CASE WHEN veya IF ifadesinin koşulunda kullanın.',
      },
      BETWEEN: {
        name: 'Arasında',
        description:
          'İfade alt sınırdan büyük veya ona eşit ve üst sınırdan küçük veya ona eşitse true, aksi halde false döndürür. Her iki uç da dahildir. Sayısal ve tarih alanlarıyla çalışır; alt sınır üst sınırdan büyükse false döndürür. Yalnızca bir CASE WHEN veya IF ifadesinin koşulunda kullanın.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Soldan sağa kontrol ederek değeri olan (Null olmayan) ilk ifadeyi döndürür. Tümü boşsa (Null), Null döndürür. Sayısal, metin ve tarih alanlarıyla çalışır; tüm bağımsız değişkenler aynı türde olmalıdır. Yalnızca son bağımsız değişken sabit bir değer olabilir.',
      },
      ORDERING: {
        name: 'Sıralama',
        description:
          'Satırlar verilen ifadelere göre artan düzende sıralanmış gibi her satırın konumunu (1, 2, 3…) verir.',
        note: 'Azalan düzende sıralamak için -1 ile çarpın; eşitlik olduğunda sonraki ifade belirleyici olur. Tüm ifadelerin toplanması gerekir. Çoğunlukla RDOUBLE ve RINT içinde sıralama bağımsız değişkeni olarak kullanılır.',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          "Toplamaları R'ye gönderir, R ifadesini bunlar üzerinde çalıştırır ve her satır için bir ondalık sayı döndürür.\nR ifadesinde args[[1]] ilk toplama, args[[2]] ikinci toplamadır ve bu böyle devam eder; kod satır başına bir değer döndürmelidir. ORDERING(…) ile oluşturulan sıralama, satırları R'ye gönderilmeden önce sıralar; isteğe bağlıdır.",
        forms: {
          '1': 'geri dönüştür: TRUE önbelleğe alınmış sonucu yeniden kullanır, FALSE R ifadesini yeniden çalıştırır; varsayılan olarak TRUE. R ifadesi rastgele olduğunda FALSE kullanın.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          "Toplamaları R'ye gönderir, R ifadesini bunlar üzerinde çalıştırır ve her satır için bir tam sayı döndürür.\nR ifadesinde args[[1]] ilk toplama, args[[2]] ikinci toplamadır ve bu böyle devam eder; kod satır başına bir değer döndürmelidir. ORDERING(…) ile oluşturulan sıralama, satırları R'ye gönderilmeden önce sıralar; isteğe bağlıdır.",
        forms: {
          '1': 'geri dönüştür: TRUE önbelleğe alınmış sonucu yeniden kullanır, FALSE R ifadesini yeniden çalıştırır; varsayılan olarak TRUE. R ifadesi rastgele olduğunda FALSE kullanın.',
        },
      },
      RSUM: {
        name: 'Kümülatif Toplam',
        description:
          "Ölçünün kümülatif toplamı: widget'taki geçerli sıralama düzenine göre her satır, kendi değerini önceki satırların değerine ekler.\nSatırlar bölümünde iki veya daha fazla boyut varsa toplam, dıştaki boyutun her değeri için, örneğin her yıl, yeniden başlar.",
        forms: {
          '1': 'sürekli: TRUE, yeniden başlamak yerine Satırlar bölümündeki tüm boyutlar boyunca biriktirmeye devam eder; varsayılan olarak FALSE.',
        },
      },
    },
    common: {
      cancel: 'İptal',
      close: 'Kapat',
      back: 'Geri',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      next: 'İleri',
      ok: 'Tamam',
      apply: 'Uygula',
      delete: 'Sil',
      edit: 'Düzenle',
      expand: 'Genişlet',
      collapse: 'Daralt',
      duplicate: 'Çoğalt',
      manage: 'Yönet',
      tryAgain: 'Yeniden dene',
      showMore: 'Daha fazla göster',
      showLess: 'Daha az göster',
      notSet: 'Ayarlanmadı',
      noDescription: 'Açıklama yok',
      untitled: '(Başlıksız)',
      customFormula: 'Özel formül',
    },
    editor: {
      levels: {
        formula: 'Formül',
        editFormula: 'Formülü düzenle',
        editDetails: 'Ayrıntıları düzenle',
        details: 'Ayrıntılar',
        setup: 'Kurulum',
        createFormula: 'Formül oluştur',
        createNewFormula: 'Yeni formül oluştur',
        yourFormula: 'Formülünüz',
        newFormula: 'Yeni formül',
        saveAsShared: 'Paylaşılan olarak kaydet',
        rankBy: 'Sıralama ölçütü',
        filter: '{{name}} filtresi',
      },
      titleBar: {
        backTo: 'Geri dön: {{name}}',
        backToFormula: 'Formüle geri dön',
        backToYourFormula: 'Formülünüze geri dön',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'Aradaki düzeyler',
        showFolded: 'Aradaki düzeyleri göster',
      },
      errors: {
        saveFailed: 'Formül kaydedilemedi.',
        duplicateFailed: 'Formül çoğaltılamadı.',
        nameTaken: '“{{name}}” adlı bir formül zaten var.',
      },
      placeholder: {
        measure: 'İfadenizi yazmaya başlayın...',
        calculatedDimension: 'örn. {{example}}',
      },
      loading: 'Formül düzenleyici yükleniyor',
      resizePreview: 'Sonuç önizlemesini yeniden boyutlandır',
    },
    formulaCard: {
      toolbar: {
        title: 'Formül',
        undo: 'Geri al (Ctrl+Z)',
        redo: 'Yinele (Ctrl+Y)',
        format: 'Formülü biçimlendir',
      },
      status: {
        valid: 'Geçerli',
        empty: 'Boş formül',
        errorCount_one: '{{count}} hata',
        errorCount_few: '{{count}} hata',
        errorCount_many: '{{count}} hata',
        errorCount_other: '{{count}} hata',
        errorWithMore_one: '{{message}} (+{{count}} hata daha)',
        errorWithMore_few: '{{message}} (+{{count}} hata daha)',
        errorWithMore_many: '{{message}} (+{{count}} hata daha)',
        errorWithMore_other: '{{message}} (+{{count}} hata daha)',
        invalidFormula: 'Geçersiz formül.',
      },
    },
    catalog: {
      tabs: {
        functions: 'İşlevler',
        columns: 'Sütunlar',
        sharedFormulas: 'Paylaşılan formüller',
        sharedFormulasCompact: 'Formüller',
      },
      functions: {
        search: 'İşlevlerde ara',
        noMatch: '<query></query> ile eşleşen işlev yok',
        noMatchHint: 'Arama, işlevin adını, anahtar sözcüğünü ve grubunu kapsar.',
      },
      columns: {
        search: 'Sütunlarda ara',
        noMatch: 'Sütun bulunamadı',
        aggregationsFor: '{{table}} {{column}} için toplamalar',
      },
      shared: {
        search: 'Paylaşılan formüllerde ara',
        none: 'Henüz paylaşılan formül yok.',
        noMatch: '<query></query> ile eşleşen paylaşılan formül yok',
        editing: 'Düzenleniyor',
        manageFormula: '{{name}} formülünü yönet',
      },
    },
    functionCard: {
      previousForm: 'Önceki söz dizimi',
      nextForm: 'Sonraki söz dizimi',
      formOf: '{{current}} / {{total}}',
      example: 'Örnek',
    },
    preview: {
      title: 'Sonuç önizlemesi',
      placeholder: 'Sonucunu görmek için bir formül girin',
      queryError: 'Formül çalıştırılamadı (veri bağlantısını kontrol edin)',
      queryErrorReason: 'Formül çalıştırılamadı: {{reason}}',
      noValues: 'Formül hiçbir değer döndürmüyor',
      valueCount_one: '{{count}} değer',
      valueCount_few: '{{count}} değer',
      valueCount_many: '{{count}} değer',
      valueCount_other: '{{count}} değer',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} / {{total}}',
      previousPage: 'Önceki sayfa',
      nextPage: 'Sonraki sayfa',
    },
    ai: {
      prompt: {
        label: 'Yapay zekânın oluşturacağı formülü açıklayın',
        placeholder: 'Ne hesaplamak istediğinizi açıklayın…',
        generate: 'Oluştur',
        generating: 'Oluşturuluyor…',
        generatingFrom: '“{{prompt}}” isteminden oluşturuluyor…',
        stop: 'Durdur',
      },
      suggestion: {
        title: 'Yapay zekâ önerisi',
        notInserted: 'Henüz eklenmedi · salt okunur',
        accept: 'Kabul et',
        reject: 'Reddet',
        rejectHint: 'Reddet — formülü istemden önceki haline geri yükle',
      },
      explain: {
        button: 'Açıkla',
        hint: 'Geçerli formülü açıkla',
        hintEmpty: 'Açıklamak için bir formül yazın',
        title: 'Bu formül nasıl çalışır',
        busy: 'Açıklanıyor…',
        close: 'Açıklamayı kapat',
      },
      errors: {
        requestFailed: 'Yapay zekâ isteği başarısız oldu.',
        notConnected: 'Bir Sisense örneğine bağlı değil.',
        quotaExhausted: 'Bu örneğin yapay zekâ kullanım kotası tükendi.',
        serviceStatus: 'Yapay zekâ hizmeti "{{status}}" durumunu döndürdü.',
        emptyResponse: 'Yapay zekâ hizmeti boş bir yanıt döndürdü.',
      },
    },
    engine: {
      completions: 'Tamamlama önerileri',
      selectionDeleted: 'Seçim silindi',
    },
    token: {
      name: {
        label: 'Bu belirteci yeniden adlandır',
        hint: 'Bu belirtecin görünen adı. İşaret ettiği öğe hiçbir zaman değişmez.',
      },
      rename: 'Yeniden adlandır',
      detach: 'Bağlantıyı kes',
      table: 'Tablo',
      column: 'Sütun',
      aggregation: {
        label: 'Toplama',
        hint: 'Bu belirtecin sütunu nasıl okuduğu. Bunu değiştirmek formülü değiştirmez.',
      },
      filter: {
        label: 'Filtre',
        add: 'Filtre ekle',
        edit: 'Filtreyi düzenle',
        remove: 'Filtreyi kaldır',
      },
    },
    columns: {
      ungroupedTable: 'Sütunlar',
      aggregationGroup: {
        continuous: 'Sürekli',
        aggregated: 'Toplu',
      },
      aggregation: {
        allItems: 'Tüm öğeler',
        sum: 'Toplam',
        countAll: 'Tümünü say',
        countUnique: 'Benzersizleri say',
        min: 'Min',
        max: 'Maks',
        average: 'Ortalama',
        median: 'Medyan',
        variance: 'Varyans',
        standardDeviation: 'Standart sapma',
        years: 'Yıllar',
        quarters: 'Çeyrekler',
        months: 'Aylar',
        weeks: 'Haftalar',
        days: 'Günler',
        countOfYears: 'Yıl sayısı',
        countOfQuarters: 'Çeyrek sayısı',
        countOfMonths: 'Ay sayısı',
        countOfWeeks: 'Hafta sayısı',
        countOfDays: 'Gün sayısı',
        time: 'Zaman',
        everyMinute: 'Her dakika',
        roundTo15Min: '15 dakikaya yuvarla',
        roundTo30Min: '30 dakikaya yuvarla',
        hours: 'Saatler',
      },
    },
    filter: {
      scope:
        'Yalnızca <name>{{name}}</name> öğesinin bu formülde okuduğu verileri filtreler; formülün geri kalanı filtrelenmez.',
      waitingForRanking: 'Uygula, {{name}} için sıralama ölçütü seçilene kadar bekler.',
      appliesToTokenOnly: 'Yalnızca bu belirtece uygulanır',
      rankedBy: {
        editFormula: 'Sıralama formülünü düzenle',
        byFormula:
          '{{name}} öğesini yukarıdaki formüle göre sıralar — seçtiğiniz bir alan formülün yerini alır',
        byField:
          '{{name}} öğesini seçtiğiniz alana göre sıralar — başka bir toplama için Daha fazla…, formül için fx',
      },
    },
    validation: {
      unclosedBracket: 'Kapatılmamış köşeli parantez',
      unmatchedBracket: 'Eşleşmeyen "]"',
      unmatchedParenthesis: 'Eşleşmeyen ")"',
      unclosedParenthesis: 'Kapatılmamış parantez',
      unknownFunction: 'Bilinmeyen işlev "{{name}}"',
      notInMeasure: '{{name}} bir ölçüde kullanılamaz',
      notInCalculatedDimension: '{{name}} hesaplanmış bir boyutta kullanılamaz',
      unknownColumn: 'Bilinmeyen sütun [{{name}}]',
      bareColumn: '{{name}} bir sütundur. [{{name}}] olarak yazın.',
    },
    sharedFormulas: {
      fields: {
        name: 'Ad',
        formula: 'Formül',
        description: 'Açıklama',
        aiContext: 'Yapay zekâ bağlamı',
        optional: '(isteğe bağlı)',
      },
      save: {
        namePlaceholder: 'örn. Yıllık gelir artışı',
        descriptionPlaceholder:
          'Bu formülün neyi hesapladığını ve ne zaman kullanılacağını açıklayın…',
        aiContextPlaceholder:
          'Yapay zekâ özelliklerine bu formülün ne anlama geldiğini, dikkat edilecek noktalarını ve ne zaman tercih edilmesi gerektiğini anlatın…',
        nameRequired: 'Ad gereklidir.',
        nameTooShort_one: 'En az {{count}} karakter kullanın.',
        nameTooShort_few: 'En az {{count}} karakter kullanın.',
        nameTooShort_many: 'En az {{count}} karakter kullanın.',
        nameTooShort_other: 'En az {{count}} karakter kullanın.',
        nameTooLong_one: 'En fazla {{count}} karakter kullanın.',
        nameTooLong_few: 'En fazla {{count}} karakter kullanın.',
        nameTooLong_many: 'En fazla {{count}} karakter kullanın.',
        nameTooLong_other: 'En fazla {{count}} karakter kullanın.',
        nameTaken: '{{dataSource}} içinde “{{name}}” adlı bir formül zaten var.',
        charactersLeft_one: '{{count}} karakter kaldı',
        charactersLeft_few: '{{count}} karakter kaldı',
        charactersLeft_many: '{{count}} karakter kaldı',
        charactersLeft_other: '{{count}} karakter kaldı',
        charactersOver_one: 'Sınırın {{count}} karakter üzerinde',
        charactersOver_few: 'Sınırın {{count}} karakter üzerinde',
        charactersOver_many: 'Sınırın {{count}} karakter üzerinde',
        charactersOver_other: 'Sınırın {{count}} karakter üzerinde',
      },
      setup: {
        type: 'Tür',
        measure: 'Ölçü',
        measureLine: 'Birçok satır üzerinden hesaplanır — bir toplam, bir ortalama, bir sayım.',
        calculatedDimension: 'Hesaplanmış boyut',
        calculatedDimensionLine:
          'Her satır için hesaplanır — gruplamak veya filtrelemek için bir değer.',
        example: 'Örnek',
        dataSource: 'Veri kaynağı',
        searchPlaceholder: 'Veri kaynaklarında ara',
        dataSources: 'Veri kaynakları',
        loading: 'Veri kaynakları yükleniyor',
        loadFailed: 'Veri kaynakları yüklenemedi.',
        noDataSources:
          'Üzerinde formül oluşturabileceğiniz bir veri kaynağı yok. Bir yöneticiden sizinle bir veri kaynağı paylaşmasını isteyin.',
        noMatch: '“{{query}}” ile eşleşen veri kaynağı yok.',
        live: 'Canlı',
      },
      manage: {
        label: '{{name}} formülünü yönet',
        editFormula: 'Paylaşılan formülü düzenle',
        details: 'Ayrıntılar',
        editDetails: 'Ayrıntıları düzenle',
        deleteFormula: 'Formülü sil',
        duplicating: 'Çoğaltılıyor…',
      },
      modified: {
        on: 'Değiştirildi: {{date}}',
      },
      usedIn: {
        title: 'Kullanıldığı yerler',
        titleWithTotal: 'Kullanıldığı yerler ({{total}})',
        dashboard: 'Pano',
        widget: 'Widget',
        sharedFormula: 'Paylaşılan formül',
        alert: 'Uyarı',
        open: '{{name}} panosunu yeni sekmede aç',
        loading: 'Başvurular yükleniyor',
        loadFailed: 'Bu formüle başvuran öğeler yüklenemedi.',
        notUsed: 'Henüz kullanılmıyor.',
        alerts: 'Uyarılar',
        hiddenFormulas_one: 'Erişiminiz olmayan {{count}} formül daha',
        hiddenFormulas_few: 'Erişiminiz olmayan {{count}} formül daha',
        hiddenFormulas_many: 'Erişiminiz olmayan {{count}} formül daha',
        hiddenFormulas_other: 'Erişiminiz olmayan {{count}} formül daha',
        hiddenDashboards_one: 'Erişiminiz olmayan {{count}} pano daha',
        hiddenDashboards_few: 'Erişiminiz olmayan {{count}} pano daha',
        hiddenDashboards_many: 'Erişiminiz olmayan {{count}} pano daha',
        hiddenDashboards_other: 'Erişiminiz olmayan {{count}} pano daha',
        hiddenAlerts_one: 'Erişiminiz olmayan {{count}} uyarı daha',
        hiddenAlerts_few: 'Erişiminiz olmayan {{count}} uyarı daha',
        hiddenAlerts_many: 'Erişiminiz olmayan {{count}} uyarı daha',
        hiddenAlerts_other: 'Erişiminiz olmayan {{count}} uyarı daha',
      },
      delete: {
        title: 'Paylaşılan formülü sil',
        checking: 'Nerede kullanıldığı kontrol ediliyor…',
        body: '<name></name> kitaplıktan kaldırılacak. Bu işlem geri alınamaz.',
        notUsed:
          'Hiçbir pano, widget, uyarı veya başka bir paylaşılan formül tarafından kullanılmıyor.',
        usageUnknown:
          'Nerede kullanıldığı kontrol edilemedi. Formülü kullanan her yer, geçerli tanımının bir kopyasını saklayacak.',
        deleting: 'Siliniyor…',
        failed: 'Formül silinemedi. Yeniden deneyin.',
      },
      duplicate: {
        copyName: '{{name}} kopyası',
        copyNameNumbered: '{{name}} kopyası ({{number}})',
      },
      off: {
        message: 'Paylaşılan formüller kapalı. Bunları açması için Sisense yöneticinize başvurun.',
      },
      errors: {
        noConnection:
          'Paylaşılan formüller için bir Sisense örneğine ve bir veri kaynağına bağlantı gerekir.',
        turnedOff: 'Paylaşılan formüller bu Sisense örneğinde kapalı.',
      },
    },
    usage: {
      dashboards_one: '{{count}} pano',
      dashboards_few: '{{count}} pano',
      dashboards_many: '{{count}} pano',
      dashboards_other: '{{count}} pano',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widget',
      widgets_many: '{{count}} widget',
      widgets_other: '{{count}} widget',
      formulas_one: '{{count}} başka paylaşılan formül',
      formulas_few: '{{count}} başka paylaşılan formül',
      formulas_many: '{{count}} başka paylaşılan formül',
      formulas_other: '{{count}} başka paylaşılan formül',
      alerts_one: '{{count}} uyarı',
      alerts_few: '{{count}} uyarı',
      alerts_many: '{{count}} uyarı',
      alerts_other: '{{count}} uyarı',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} ve {{item}}',
      usedInKeepsCopy:
        'Şu yerlerde kullanılıyor: {{groups}}. Bunların her biri formülün geçerli tanımının bir kopyasını saklayacak ve artık bu formülden güncelleme almayacak.',
      reach_one: 'Değişiklikler, formülü kullanan {{count}} yere uygulanır',
      reach_few: 'Değişiklikler, formülü kullanan {{count}} yerin tümüne uygulanır',
      reach_many: 'Değişiklikler, formülü kullanan {{count}} yerin tümüne uygulanır',
      reach_other: 'Değişiklikler, formülü kullanan {{count}} yerin tümüne uygulanır',
      reachUnknown: 'Değişiklikler, formülün kullanıldığı her yere uygulanır',
    },
  },
};

export default [
  {
    language: 'tr-TR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
