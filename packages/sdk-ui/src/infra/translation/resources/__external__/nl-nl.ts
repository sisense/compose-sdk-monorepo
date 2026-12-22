/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys (a calendar `nextMonth` glyph label and a Time Frame frame name can hold
   the same word). Extracting them to constants would fragment the translations for a
   reviewer walking one section. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Dutch language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisense-context is niet geïnitialiseerd',
    restApiNotReady: 'REST API is niet geïnitialiseerd',
    componentRenderError: 'Kan component niet renderen',
    sisenseContextNoAuthentication: 'Authenticatiemethode is niet opgegeven',
    pivotQueryHttpNotSupported:
      'Deze versie van Sisense kan de gegevens van de pivottabel niet via HTTP laden',
    sisenseClient: {
      disposed: 'De Sisense-client is gesloten',
      incompatible:
        'De Sisense-client is gemaakt met Compose SDK {{clientVersion}}, maar de provider gebruikt {{version}}',
      urlMismatch:
        'De url-eigenschap ({{- url}}) komt niet overeen met de URL van de Sisense-client ({{- clientUrl}})',
    },
    chartNoSisenseContext:
      'Sisense-context voor grafiek niet gevonden. Om dit op te lossen, wikkel de component in een Sisense-contextprovider of geef een bestaande dataset op via props.',
    widgetByIdNoSisenseContext:
      'Sisense-context voor dashboardwidget niet gevonden. Om dit op te lossen, wikkel de component in een Sisense-contextprovider.',
    widgetByIdInvalidIdentifier:
      'Kan widget {{widgetOid}} niet ophalen van dashboard {{dashboardOid}}. ' +
      'Zorg ervoor dat de dashboardwidget bestaat en toegankelijk is.',
    dashboardWidgetsInvalidIdentifiers:
      'Kan dashboardwidgets niet ophalen van dashboard {{dashboardOid}}. ' +
      'Zorg ervoor dat het dashboard bestaat en toegankelijk is.',
    dashboardWidgetQuery: {
      widgetNotFound: 'Widget {{widgetId}} staat niet op het dashboard',
      unsupportedWidgetType:
        'Widget {{widgetId}} van het type {{widgetType}} heeft geen query: alleen grafieken en draaitabellen hebben er een',
    },
    executeQueryNoSisenseContext:
      'Sisense-context voor query-uitvoering niet gevonden. Om dit op te lossen, wikkel de component in een Sisense-contextprovider.',
    executeQueryNoDataSource: 'Geen dataSource opgegeven om query uit te voeren',
    dataOptions: {
      noDimensionsAndMeasures:
        'Geen dimensies of metingen gevonden. Gegevensopties moeten ten minste één dimensie of meting hebben.',
      attributeNotFound: 'Attribuut "{{attributeName}}" niet gevonden in de gegevens',
      measureNotFound: 'Meting "{{measureName}}" niet gevonden in de gegevens',
      filterAttributeNotFound: 'Filterattribuut "{{attributeName}}" niet gevonden in de gegevens',
      highlightAttributeNotFound:
        'Markeerattribuut "{{attributeName}}" niet gevonden in de gegevens',
    },
    optionsTranslation: {
      invalidStyleOptions: "Ongeldige stijlopties voor '{{chartType}}'-grafiek",
      invalidInternalDataOptions:
        "Gegevensopties zijn niet correct geconverteerd voor '{{chartType}}'-grafiek",
    },
    themeNotFound: 'Thema met oid {{themeOid}} niet gevonden in de verbonden Sisense-omgeving',
    paletteNotFound: "Palet '{{paletteName}}' niet gevonden in de verbonden Sisense-omgeving",
    chartTypeNotSupported: 'Grafiektype {{chartType}} wordt niet ondersteund',
    tableNoColumns: "Tabelgegevensopties moeten een 'columns'-array bevatten",
    unsupportedWidgetType:
      'Kan props niet extraheren voor niet-ondersteund widgettype - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Kan dashboard {{dashboardOid}} niet ophalen. Zorg ervoor dat het dashboard bestaat en toegankelijk is voor de huidige gebruiker.',
    sharedFormula: {
      identifierExpected:
        'Kan gedeelde formule niet ophalen. Geef oid of zowel name als datasource op. ' +
        'Opgegeven waarden: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Kan gedeelde formule niet ophalen op oid {{oid}}',
      failedToFetchByName:
        'Kan gedeelde formule niet ophalen op name {{name}} en dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: Widget kan niet worden getransformeerd naar DTO vanwege onvolledige eigenschap ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Opslaan van widget van type {{chartType}} wordt niet ondersteund',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Pivot-widget wordt niet ondersteund voor methode {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: Tekstwidget wordt niet ondersteund voor methode {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Alleen tabelwidget wordt ondersteund voor methode {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Alleen pivot-widget wordt ondersteund voor methode {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Alleen tekstwidget wordt ondersteund voor methode {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Alleen aangepaste widget wordt ondersteund voor methode {{methodName}}',
      unsupportedWidgetType: 'Niet-ondersteund widgettype: {{widgetType}}',
      unsupportedFusionWidgetType: 'Niet-ondersteund Fusion-widgettype: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'Filterrelatie bevat een filter {{filterGuid}} dat niet kon worden gevonden in de opgegeven filters',
    invalidFilterType: 'Ongeldig filtertype. Verwachte: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Datum/tijdniveau 'seconds' wordt niet ondersteund voor deze gegevensbron",
    missingMenuRoot: 'Geïnitialiseerde menuwortel ontbreekt',
    missingModalRoot: 'Geïnitialiseerde modaalwortel ontbreekt',
    missingDataSource:
      "De waarde 'dataSource' ontbreekt. Deze moet expliciet worden opgegeven, of een 'defaultDataSource' moet worden opgegeven in de Sisense-contextprovider.",
    incorrectOnDataReadyHandler: "Handler 'onDataReady' moet een geldig gegevensobject retourneren",
    emptyModel: 'Leeg model',
    missingMetadata: 'Metadata ontbreekt',
    missingModelTitle: 'Modeltitel ontbreekt',
    httpClientNotFound: 'HttpClient niet gevonden.',
    serverSettingsNotLoaded: 'Serverinstellingen laden mislukt',
    requiredColumnMissing: 'Een vereiste kolom ontbreekt. {{hint}}',
    unexpectedChartType: 'Onverwacht grafiektype: {{chartType}}',
    noRowNumColumn: 'Gegevens hebben geen row num-kolom: {{columnName}}',
    tickIntervalCalculationFailed:
      'Kan tickinterval niet berekenen. Probeer de datum/tijdgranulariteit op te geven.',
    polarChartDesignOptionsExpected: 'Polaire grafiekontwerpopties verwacht voor polaire grafiek',
    polarChartDesignOptionsNotExpected:
      'Polaire grafiekontwerpopties niet verwacht voor niet-polaire grafiek',
    indicatorInvalidRelativeSize: 'Ongeldige relatieve grootteopties voor indicatorgrafiek',
    unsupportedMapType: 'Niet-ondersteund kaarttype: {{mapType}}',
    mapLoadingFailed: 'Kan kaart niet laden',
    cascadingFilterOriginalNotFound:
      'Fout bij opnieuw samenstellen van cascadefilters. Oorspronkelijk cascadefilter niet gevonden',
    dashboardLoadFailed: 'Kan dashboard niet laden. {{error}}',
    widgetLoadFailed: 'Kan widget niet laden. {{error}}',
    failedToAddWidget: 'Kan widget niet toevoegen aan dashboard',
    widgetEmptyResponse: 'Lege reactie voor widget met oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Onjuiste operator: {{operator}}',
    synchronizedFilterInvalidProps:
      'Hook `useSynchronizedFilter` moet ten minste één van [non-null `filterFromProps`] of [`createEmptyFilter`-functie] gebruiken',
    unexpectedCacheValue: 'Onverwachte cachewaarde',
    notAMembersFilter: 'Filter is geen MembersFilter',
    drilldownNoInitialDimension:
      'Initiële dimensie moet worden opgegeven om drilldown te gebruiken met aangepaste componenten',
    otherWidgetTypesNotSupported: 'Andere widgettypen worden nog niet ondersteund',
    dataBrowser: {
      dimensionNotFound: 'Dimensie met id {{dimensionId}} niet gevonden',
      attributeNotFound: 'Attribuut met id {{attributeId}} niet gevonden',
    },
    addFilterPopover: {
      noDataSources:
        'Geen gegevensbronnen beschikbaar. Probeer `dataSource` in widgets te definiëren of `defaultDataSource` op dashboardniveau.',
    },
    tabberInvalidConfiguration: 'Tabber-widgetconfiguratie is ongeldig',
  },
  notifications: {
    dismiss: 'Melding sluiten',
    auth: {
      sessionExpiredTitle: 'Sessie verlopen',
      sessionExpiredMessage: 'Uw sessie is verlopen. Meld u opnieuw aan om door te gaan.',
      authenticationFailedTitle: 'Authenticatie mislukt',
      authenticationFailedMessage:
        'De opgegeven aanmeldgegevens zijn door de Sisense-instantie geweigerd.',
    },
    permission: {
      forbiddenTitle: 'Toegang geweigerd',
      forbiddenMessage: 'U hebt geen toestemming om deze gegevens te openen.',
    },
    network: {
      unreachableTitle: 'Verbindingsprobleem',
      unreachableMessage: 'De Sisense-instantie is niet bereikbaar.',
    },
    server: {
      errorTitle: 'Serverfout',
      errorMessage: 'De Sisense-instantie heeft een fout geretourneerd. Probeer het later opnieuw.',
    },
    general: {
      requestFailedTitle: 'Verzoek mislukt',
      requestFailedMessage: 'Een verzoek aan de Sisense-instantie is mislukt.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Geen resultaten',
  filters: 'Filters',
  cancel: 'Annuleren',
  includeAll: 'Alles opnemen',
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
    displayModePrefix: 'Alle items',
    equals: 'Gelijk aan {{val}}',
    notEquals: 'Niet gelijk aan {{val}}',
    lessThan: 'Minder dan {{val}}',
    lessThanOrEqual: 'Minder dan of gelijk aan {{val}}',
    greaterThan: 'Groter dan {{val}}',
    greaterThanOrEqual: 'Groter dan of gelijk aan {{val}}',
    between: 'Tussen {{valA}} en {{valB}}',
    notBetween: 'Niet tussen {{valA}} en {{valB}}',
    top: 'Top {{valA}} op {{valB}}',
    bottom: 'Laatste {{valA}} op {{valB}}',
    is: 'Is {{val}}',
    isNot: 'Is niet {{val}}',
    contains: 'Bevat {{val}}',
    notContains: `Bevat niet {{val}}`,
    startsWith: 'Begint met {{val}}',
    notStartsWith: `Begint niet met {{val}}`,
    endsWith: 'Eindigt met {{val}}',
    notEndsWith: `Eindigt niet met {{val}}`,
    like: 'Is zoals {{val}}',
    byMeasure: 'Per maat',
    by: 'op',
  },
  dateFilter: {
    last: 'Laatste',
    next: 'Volgende',
    from: 'Van',
    to: 'Tot',
    count: 'Aantal',
    select: 'Selecteren',
    today: 'Vandaag',
    days: 'Dagen',
    weeks: 'Weken',
    months: 'Maanden',
    quarters: 'Kwartalen',
    years: 'Jaren',
    earliestDate: 'Vroegste datum',
    latestDate: 'Uiterste datum',
    todayOutOfRange: 'Vandaag valt buiten het beschikbare datumbereik',
    dateRange: {
      fromTo: '{{from}} tot {{to}}',
      from: 'Van {{val}}',
      to: 'Tot {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Snorharen',
      box: 'Box',
      min: 'Min',
      median: 'Mediaan',
      max: 'Max',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'van totaal',
      of: 'van',
    },
  },
  advanced: {
    tooltip: {
      min: 'Ondergrens',
      max: 'Bovengrens',
      forecastValue: 'Waarde prognose',
      forecast: 'Prognose',
      trend: 'Trend',
      trendLocalValue: 'Lokale waarde',
      confidenceInterval: 'Betrouwbaarheidsinterval',
      trendType: 'Type',
      trendDataKey: 'Trendgegevens',
      trendData: {
        min: 'Min',
        max: 'Max',
        median: 'Mediaan',
        average: 'Gemiddelde',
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
      setFilter: 'Filter instellen',
    },
    switch: {
      disable: 'Klik om uit te schakelen',
      enable: 'Klik om in te schakelen',
    },
    lock: {
      locked: 'Vergrendeld',
      lock: 'Filter vergrendelen',
      unlock: 'Filter ontgrendelen',
    },
    dateRange: {
      from: 'Van',
      to: 'Tot',
      invertedFrom: 'Moet vóór de einddatum liggen',
      invertedTo: 'Moet na de startdatum liggen',
    },
    numberRange: {
      minimum: 'Minimum',
      maximum: 'Maximum',
      notSet: 'Niet ingesteld',
      clear: '{{field}} wissen',
    },
    rank: {
      rankedBy: 'Gerangschikt op {{- field}}',
      rankedByLabel: 'Gerangschikt op:',
      topBy: 'Top {{valA}} op:',
      bottomBy: 'Laatste {{valA}} op:',
      chooseRankedBy:
        'Kies een veld om op te rangschikken in: Filterinstellingen › Gerangschikt op',
      direction: 'Richting van de rangschikking',
      count: 'Aantal leden',
    },
    selectedCount: '{{count}} geselecteerd',
    allExceptCount: 'Alles behalve {{count}}',
    setupTitle: 'Filterwidget instellen',
    setupSubtitle: 'Stel een dimensie in en configureer hoe het filter werkt',
    emptySetup: 'Filter instellen',
    conditionUnsupported: 'Voorwaarde is beschikbaar voor tekst-, numerieke en datumvelden',
    dateCondition: {
      onOrBefore: 'Op of voor',
      onOrAfter: 'Op of na',
      includingCurrent: 'inclusief huidige',
      includingCurrentLabel: 'Inclusief huidige',
      countMin: 'Voer een geheel getal van 1 of hoger in',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'Deze voorwaarde kan hier niet worden bewerkt',
    controls: {
      findInList: 'Zoeken in de lijst',
      enterValue: 'Voer waarde in...',
      noMatches: 'Geen overeenkomsten',
      clearSelection: 'Selectie wissen',
      overflowCount: '+{{count}}',
      select: 'Selecteren',
      selectDateLevel: 'Datumniveau selecteren',
      selectCondition: 'Conditie selecteren',
      selectConnector: 'EN/OF selecteren',
      addCondition: '+ Conditie toevoegen',
      fillOrRemoveCondition: 'Vul in of verwijder de conditie',
      rangeOrderError: 'De tweede waarde moet groter zijn dan de eerste',
      betweenMin: 'Minimum',
      betweenMax: 'Maximum',
      increaseCount: 'Verhogen',
      decreaseCount: 'Verlagen',
      selectValues: '{{level}} selecteren',
      clear: 'Wissen',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Waardeopties',
      moreValues_one: 'Nog {{count}} waarde',
      moreValues_few: 'Nog {{count}} waarden',
      moreValues_many: 'Nog {{count}} waarden',
      moreValues_other: 'Nog {{count}} waarden',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Periodeopties',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'Nog {{count}} periode',
      moreFrames_few: 'Nog {{count}} periodes',
      moreFrames_many: 'Nog {{count}} periodes',
      moreFrames_other: 'Nog {{count}} periodes',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'Geen perioden beschikbaar. Andere filters gebruiken deze datumniveaus al.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Vandaag',
        yesterday: 'Gisteren',
        tomorrow: 'Morgen',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Deze week',
          month: 'Deze maand',
          quarter: 'Dit kwartaal',
          year: 'Dit jaar',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Vorige week',
          week_few: 'Laatste {{count}} weken',
          week_many: 'Laatste {{count}} weken',
          week_other: 'Laatste {{count}} weken',
          month_one: 'Vorige maand',
          month_few: 'Laatste {{count}} maanden',
          month_many: 'Laatste {{count}} maanden',
          month_other: 'Laatste {{count}} maanden',
          quarter_one: 'Vorig kwartaal',
          quarter_few: 'Laatste {{count}} kwartalen',
          quarter_many: 'Laatste {{count}} kwartalen',
          quarter_other: 'Laatste {{count}} kwartalen',
          year_one: 'Vorig jaar',
          year_few: 'Laatste {{count}} jaar',
          year_many: 'Laatste {{count}} jaar',
          year_other: 'Laatste {{count}} jaar',
          day_few: 'Laatste {{count}} dagen',
          day_many: 'Laatste {{count}} dagen',
          day_other: 'Laatste {{count}} dagen',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Volgende week',
          week_few: 'Volgende {{count}} weken',
          week_many: 'Volgende {{count}} weken',
          week_other: 'Volgende {{count}} weken',
          month_one: 'Volgende maand',
          month_few: 'Volgende {{count}} maanden',
          month_many: 'Volgende {{count}} maanden',
          month_other: 'Volgende {{count}} maanden',
          quarter_one: 'Volgend kwartaal',
          quarter_few: 'Volgende {{count}} kwartalen',
          quarter_many: 'Volgende {{count}} kwartalen',
          quarter_other: 'Volgende {{count}} kwartalen',
          year_one: 'Volgend jaar',
          year_few: 'Volgende {{count}} jaar',
          year_many: 'Volgende {{count}} jaar',
          year_other: 'Volgende {{count}} jaar',
          day_few: 'Volgende {{count}} dagen',
          day_many: 'Volgende {{count}} dagen',
          day_other: 'Volgende {{count}} dagen',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Deze & vorige week',
          month: 'Deze & vorige maand',
          quarter: 'Dit & vorig kwartaal',
          year: 'Dit & vorig jaar',
        },
        thisAndNext: {
          week: 'Deze & volgende week',
          month: 'Deze & volgende maand',
          quarter: 'Dit & volgend kwartaal',
          year: 'Dit & volgend jaar',
        },
      },
    },
    calendar: {
      selectDates: 'Datums selecteren',
      multipleDaysHint: 'U kunt meerdere dagen selecteren',
      formatError: 'Gebruik de notatie {{- format}}',
      nonexistent: 'Deze datum bestaat niet',
      chooseDate: 'Datum kiezen',
      chooseDates: 'Datums kiezen',
      previousMonth: 'Vorige maand',
      nextMonth: 'Volgende maand',
      previousYear: 'Vorig jaar',
      nextYear: 'Volgend jaar',
      openCalendar: 'Kalender openen',
      clearDate: 'Datum wissen',
    },
  },
  unsupportedFilterMessage: 'Niet-ondersteund filter (toegepast op de gegevensquery)',
  unsupportedFilter: 'Niet-ondersteund filter {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Selectie verwijderen',
    selectMenuItem: 'Selecteren',
    unselectMenuItem: 'Deselecteren',
  },
  customFilterTileMessage: 'gefilterd met aangepast filter',
  filterRelations: {
    and: 'EN',
    or: 'OF',
    andOrFormulaApplied: 'EN/OF-formule toegepast',
  },
  drilldown: {
    drillMenuItem: 'Inzoomen',
    breadcrumbsAllSuffix: 'Alle',
    breadcrumbsPrev: 'Vorige',
    breadcrumbsNext: 'Volgende',
    popover: {
      members: 'Leden',
      table: 'Tabel',
      column: 'Kolom',
    },
  },
  widgetHeader: {
    addTitle: 'Titel toevoegen',
    info: {
      details: 'Details van de widget',
      tooltip: 'Klik om volledige details te bekijken',
    },
    chartTableToggle: {
      switchToTable: 'Overschakelen naar tabel',
      switchToChart: 'Overschakelen naar grafiek',
    },
    menu: {
      deleteWidget: 'Widget wissen',
      duplicateWidget: 'Widget dupliceren',
      renameWidget: 'Widget hernoemen',
      distributeEqualWidth: 'Gelijkmatig verdelen in deze rij',
      download: 'Downloaden',
      csvFile: 'CSV-bestand',
      excelFile: 'Excel-bestand',
      repeatRowsRecommended: 'Rijen herhalen (Aanbevolen)',
      mergeRows: 'Rijen samenvoegen',
    },
  },
  customWidgets: {
    registerPrompt:
      'Onbekend aangepast widgettype: {{customWidgetType}}. Registreer dit aangepaste widget.',
  },
  narrativeWidget: {
    generate: 'Narratief genereren',
    regenerate: 'Opnieuw genereren',
    retry: 'Genereren opnieuw proberen',
    disclaimer: 'Inhoud wordt aangedreven door AI, dus fouten zijn mogelijk.',
    updatedAt: 'Bijgewerkt {{timestamp}}',
    copy: 'Kopiëren naar klembord',
    copied: 'Gekopieerd',
    creditsUsed: '{{usagePercentage}}% van de AI-credits is gebruikt.',
    aiContextHint: 'Voor betere prestaties<br/>voegt u <strong>AI-context</strong> toe',
    noDataTitle: 'Geen dashboardgegevens beschikbaar',
    noDataDescription: 'Zodra dashboardgegevens beschikbaar zijn, kunt u een narratief genereren.',
    failedTitle: 'Kan het narratief niet genereren',
    failedDescription:
      'Probeer het later opnieuw. Neem contact op met uw beheerder als het probleem aanhoudt.',
    widgetUnavailable: 'De widget is niet meer beschikbaar.',
  },
  ai: {
    analyticsChatbot: 'Analytische chatbot',
    dataTopics: 'Gegevenstopics',
    chatbotDescription:
      'De analytische chatbot is ontworpen om u te helpen interactie te hebben met uw gegevens met natuurlijke taal.',
    topicSelectPrompt: 'Kies een topic dat u wilt verkennen:',
    preview: 'Voorvertoning',
    clearHistoryPrompt: 'Wilt u deze chat wissen?',
    config: {
      inputPromptText: 'Stel een vraag of typ "/" voor ideeën',
      welcomeText:
        'Welkom bij de Analytische Assistent! Ik kan u helpen uw gegevens te verkennen en inzichten te verkrijgen.',
      suggestionsWelcomeText: 'Enkele vragen die u mogelijk heeft:',
    },
    buttons: {
      insights: 'Inzichten',
      correctResponse: 'Correcte reactie',
      incorrectResponse: 'Onjuiste reactie',
      clearChat: 'Chat wissen',
      refresh: 'Vernieuwen',
      readMore: 'Meer weergeven',
      collapse: 'Inklappen',
      yes: 'Ja',
      no: 'Nee',
      seeMore: 'Meer zien',
      generateNarrative: 'AI-narratief genereren',
      hideNarrative: 'AI-narratief verbergen',
    },
    disclaimer: {
      poweredByAi: 'Inhoud wordt aangedreven door AI, dus verrassingen en fouten zijn mogelijk.',
      rateRequest: 'Beoordeel reacties zodat we kunnen verbeteren!',
    },
    errors: {
      chatUnavailable: 'Chat niet beschikbaar. Probeer het later opnieuw.',
      fetchHistory:
        'Er is iets misgegaan en we konden de chatthread niet ophalen. Laten we opnieuw beginnen!',
      recommendationsNotAvailable:
        'Aanbevelingen zijn momenteel niet beschikbaar. Probeer het over een paar minuten opnieuw.',
      insightsNotAvailable: 'Geen inzichten beschikbaar.',
      VectorDBEmptyResponseError:
        'De AI-configuratie is nog niet klaar, wacht een paar minuten en probeer het opnieuw.',
      LlmBadConfigurationError:
        'De LLM-configuratie is onjuist. Neem contact op met uw beheerder om de LLM-providerconfiguratie bij te werken.',
      ChartTypeUnsupportedError: 'Het gevraagde grafiektype wordt niet ondersteund.',
      BlockedByLlmContentFiltering:
        'Deze vraag wordt geblokkeerd door ons contentbeheerbeleid. Probeer een andere vraag te stellen.',
      LlmContextLengthExceedsLimitError:
        'Het lijkt erop dat u de berichtlengtelimiet heeft bereikt, wis deze conversatie.',
      UserPromptExeedsLimitError:
        'De prompt overschrijdt de limiet. Herschrijf uw vraag en gebruik een kortere prompt.',
      unexpectedChatResponse:
        'Oeps, er is iets misgegaan. Probeer het later opnieuw of probeer een andere vraag te stellen.',
      unexpected: 'Oeps, er is iets misgegaan. Probeer het later opnieuw.',
      unknownResponse: 'Onbekend responseType ontvangen, ruwe reactie=',
      invalidInput: 'Ongeldige invoer',
      noAvailableDataTopics:
        'Geen van de opgegeven gegevensmodellen of perspectieven is beschikbaar',
      failedToFetchCreditBalance: 'Kredietbalans kon niet worden opgehaald',
    },
    quota: {
      exceededErrorTitle: 'AI-antwoorden zijn momenteel niet beschikbaar.',
      exceededErrorDescription:
        'U heeft de maandelijkse AI-quota van uw bedrijf bereikt. Het quota wordt automatisch vernieuwd bij uw volgende maandelijkse gebruikscyclus.',
      warningDescription:
        'U heeft {{usagePercentage}}% van de maandelijkse AI-quota van uw bedrijf gebruikt.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Jaren in {{columnName}}',
      quarters: 'Kwartalen in {{columnName}}',
      months: 'Maanden in {{columnName}}',
      weeks: 'Weken in {{columnName}}',
      days: 'Dagen in {{columnName}}',
      hours: 'Uren in {{columnName}}',
      minutes: 'Minuten in {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Toepassen',
      cancel: 'Annuleren',
      selectAll: 'Alles selecteren',
      clearAll: 'Alles wissen',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Niet alle waarden worden weergegeven. Scroll in de lijst naar beneden om de resterende waarden te laden. U kunt ook de voorwaarde "Is niet" hieronder gebruiken om specifieke waarden uit te sluiten.',
    },
    labels: {
      includeAll: 'Alles opnemen (geen filter toegepast)',
      allowMultiSelection: 'Meervoudige selectie toestaan voor lijsten',
      from: 'Van',
      to: 'Tot',
      includeCurrent: 'Inclusief huidige',
      rankedBy: 'Gerangschikt op',
      selectField: 'Veld selecteren',
    },
    placeholders: {
      selectFromList: 'Selecteren uit lijst',
      enterEntry: 'Voer uw item in...',
      enterValue: 'Voer waarde in...',
      select: 'Selecteren',
    },
    conditions: {
      exclude: 'Is niet',
      contains: 'Bevat',
      notContain: 'Bevat niet',
      startsWith: 'Begint met',
      notStartsWith: 'Begint niet met',
      endsWith: 'Eindigt met',
      notEndsWith: 'Eindigt niet met',
      equals: 'Gelijk aan',
      notEquals: 'Niet gelijk aan',
      isEmpty: 'Is leeg',
      isNotEmpty: 'Is niet leeg',
      lessThan: 'Kleiner dan',
      lessThanOrEqual: 'Gelijk aan of kleiner dan',
      greaterThan: 'Groter dan',
      greaterThanOrEqual: 'Gelijk aan of groter dan',
      isWithin: 'Is binnen',
      between: 'Tussen',
      top: 'Top',
      bottom: 'Laatste',
    },
    validationErrors: {
      invalidNumber: 'Alleen cijfers',
      invalidNumericRange: '"Tot" moet groter zijn dan "Van"',
    },
    datetimeLevels: {
      year: 'Jaar',
      year_one: 'Jaar',
      year_few: 'Jaren',
      year_many: 'Jaren',
      year_other: 'Jaren',
      quarter: 'Kwartaal',
      quarter_one: 'Kwartaal',
      quarter_few: 'Kwartalen',
      quarter_many: 'Kwartalen',
      quarter_other: 'Kwartalen',
      month: 'Maand',
      month_one: 'Maand',
      month_few: 'Maanden',
      month_many: 'Maanden',
      month_other: 'Maanden',
      week: 'Week',
      week_one: 'Week',
      week_few: 'Weken',
      week_many: 'Weken',
      week_other: 'Weken',
      day: 'Dag',
      day_one: 'Dag',
      day_few: 'Dagen',
      day_many: 'Dagen',
      day_other: 'Dagen',
      aggrigatedHour: 'Uur (geaggregeerd)',
      aggrigatedMinutesRoundTo15: '15 min (geaggregeerd)',
    },
    relativeTypes: {
      last: 'Laatste',
      this: 'Dit',
      next: 'Volgende',
    },
    datetimePositions: {
      before: 'Voor',
      after: 'Na',
    },
    description: {
      selectedCount_one: '{{count}} geselecteerd',
      selectedCount_few: '{{count}} geselecteerd',
      selectedCount_many: '{{count}} geselecteerd',
      selectedCount_other: '{{count}} geselecteerd',
      accordingToCondition: 'Volgens de voorwaarde',
      range: 'Van {{from}} tot {{to}}',
      showing: 'Weergave:',
    },
  },
  dataBrowser: {
    addFilter: 'Filter toevoegen',
    selectField: 'Veld selecteren',
    configureFilter: 'Filter configureren',
    noResults: 'Geen resultaten',
    searchPlaceholder: 'Zoeken',
    more: 'Meer...',
    filter: 'Filter',
    addMeasure: 'Maat toevoegen',
    formula: 'Formule',
  },
  pivotTable: {
    grandTotal: 'Totaal',
    subTotal: '{{value}} Totaal',
    limits: {
      baseNote:
        'Totalen kunnen verwijzen naar de volledige gegevens als ingesteld door de dashboardeigenaar. Indien beschikbaar, kunt u filters gebruiken om minder rijen en kolommen weer te geven.',
      rowsLimit: 'De pivottabel is beperkt tot {{recordsCount}} records',
      columnsLimit: 'De pivottabel is beperkt tot {{columnsCount}} kolommen',
      columnsAndRowsLimit:
        'De pivottabel is beperkt tot {{recordsCount}} records en {{columnsCount}} kolommen',
    },
    headerFilter: {
      openFilter: '{{field}} filteren',
      openFilteredFilter: '{{field}} filteren, gefilterd',
      lockedNote: 'Vergrendeld door de eigenaar van het dashboard',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Ongedaan maken',
      redo: 'Opnieuw doen',
      cancel: 'Annuleren',
      apply: 'Toepassen',
      editLayout: 'Lay-out bewerken',
      viewMode: 'Overschakelen naar weergavemodus',
      showFilters: 'Filters weergeven',
      hideFilters: 'Filters verbergen',
      columns: 'Kolommen',
      column: 'Kolom',
    },
    filtersPanel: {
      updateOnEveryChange: 'Updaten bij elke verandering',
    },
    updateBall: {
      caption: 'UPDATE',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Springen naar',
    jumpableTooltip: 'Deze widget is springbaar',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Eerste maand',
      lastMonth: 'Laatste maand',
      previousMonth: 'Vorige maand',
      nextMonth: 'Volgende maand',
      previousGroup: 'Vorige groep',
      nextGroup: 'Volgende groep',
    },
  },
  filterTile: {
    menu: {
      lock: 'Vergrendelen',
      unlock: 'Ontgrendelen',
      lockGroup: 'Groep vergrendelen',
      unlockGroup: 'Groep ontgrendelen',
    },
    toggleSwitch: 'Filter in-/uitschakelen',
    linkedToWidget: {
      label: 'Gekoppeld aan filterwidget',
      tooltip:
        'Dit filter kan niet worden bewerkt vanuit het filterpaneel. Wijzig de waarden rechtstreeks op het dashboard.',
      infoAriaLabel: 'Info over koppeling met filterwidget',
    },
    convertToWidget: {
      menuItem: 'Toevoegen aan dashboard',
      dialog: {
        title: 'Toevoegen aan dashboard',
        confirm: 'Toevoegen',
        question: 'Wilt u het toch toevoegen?',
        stem: 'Een filterwidget met dezelfde instellingen kan niet worden geconfigureerd. Als u dit filter aan het dashboard toevoegt:',
        single: {
          makeRegular:
            'Een filterwidget met dezelfde instellingen kan niet worden geconfigureerd. Als u dit filter aan het dashboard toevoegt, wordt het omgezet naar een gewoon filter.',
          includeAll:
            "Een filterwidget met dezelfde instellingen kan niet worden geconfigureerd. Als u dit filter aan het dashboard toevoegt, wordt het omgezet naar een filter 'Alles opnemen'.",
        },
        changes: {
          makeRegular: 'wordt het omgezet naar een gewoon filter',
          includeAll: "wordt het omgezet naar een filter 'Alles opnemen'",
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Indicatorgrafiek',
    },
    visualization: {
      label: 'Gegevensvisualisatie',
    },
    pivotTable: {
      label: 'Draaitabel',
    },
    table: {
      label: 'Gegevenstabel',
      totalRows: 'Totaal aantal rijen: {{formattedCount}}',
      rowsRange: 'Rijen {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Sankey-diagram heeft {{stageCount}} fasen; meer dan {{softLimit}} levert vaak een onleesbaar diagram op. Gebruik minder categoriekolommen of strengere filters.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 't.o.v. vorig jaar',
      vsPriorQuarter: 't.o.v. vorig kwartaal',
      vsPriorMonth: 't.o.v. vorige maand',
      vsPriorWeek: 't.o.v. vorige week',
      vsPriorDay: 't.o.v. vorige dag',
      vsPriorPeriod: 't.o.v. vorige periode',
      vsBaseline: 't.o.v. {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} van het doel ({{goalValue}})',
      toGo: 'nog {{value}} te gaan',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} geselecteerd',
      latestOfSelected: '{{period}} · laatste van {{count}}',
    },
  },
  loadingOverlay: {
    label: 'Inhoud laden',
  },
  queryDefinition: {
    showMorePills: 'Nog {{count}} tonen',
    showLess: 'Minder tonen',
    connectorBy: 'per',
    connectorWhere: 'waar',
    tooltipType: 'Type',
    tooltipColumn: 'Kolom',
    tooltipFormula: 'Formule',
    filterPill: {
      customFilter: 'aangepast filter',
      empty: 'leeg',
      notEmpty: 'niet leeg',
      not: 'niet {{value}}',
      and: 'en',
      or: 'of',
      moreValues: '{{values}} +{{count}} meer',
      range: '{{from}} tot {{to}}',
      fromToLatest: '{{from}} tot laatste datum',
      earliestTo: 'eerste datum tot {{to}}',
      dependentOn: 'afhankelijk van {{parents}}',
      dependentFilter: 'afhankelijk filter',
      text: {
        contains: 'bevat {{value}}',
        startsWith: 'begint met {{value}}',
        endsWith: 'eindigt met {{value}}',
        doesntEqual: 'niet gelijk aan {{value}}',
        doesntStartWith: 'begint niet met {{value}}',
        doesntContain: 'bevat niet {{value}}',
        doesntEndWith: 'eindigt niet met {{value}}',
        like: 'zoals {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Laatste {{count}}',
        by: '{{rank}} op {{measure}}',
      },
      relative: {
        last: 'afgelopen {{count}} {{unit}}',
        next: 'volgende {{count}} {{unit}}',
        lastTo: 'afgelopen {{count}} {{unit}} tot {{date}}',
        nextFrom: 'volgende {{count}} {{unit}} vanaf {{date}}',
        includingCurrent: '{{period}} inclusief huidige',
        withOffset: '{{period}}, verschuiving {{offset}}',
        today: 'vandaag',
        thisWeek: 'deze week',
        thisMonth: 'deze maand',
        thisQuarter: 'dit kwartaal',
        thisYear: 'dit jaar',
      },
      units: {
        year_one: 'jaar',
        year_few: 'jaar',
        year_many: 'jaar',
        year_other: 'jaar',
        quarter_one: 'kwartaal',
        quarter_few: 'kwartalen',
        quarter_many: 'kwartalen',
        quarter_other: 'kwartalen',
        month_one: 'maand',
        month_few: 'maanden',
        month_many: 'maanden',
        month_other: 'maanden',
        week_one: 'week',
        week_few: 'weken',
        week_many: 'weken',
        week_other: 'weken',
        day_one: 'dag',
        day_few: 'dagen',
        day_many: 'dagen',
        day_other: 'dagen',
        hour_one: 'uur',
        hour_few: 'uur',
        hour_many: 'uur',
        hour_other: 'uur',
        minute_one: 'minuut',
        minute_few: 'minuten',
        minute_many: 'minuten',
        minute_other: 'minuten',
      },
    },
  },
  measures: {
    countShort: 'Aantal {{level}}',
    countDistinct: 'Unieke telling',
    count: 'Alles tellen',
    average: 'Gemiddelde',
    sum: 'Som',
    min: 'Min',
    max: 'Max',
    stdev: 'Standaarddeviatie',
    median: 'Mediaan',
    variance: 'Variantie',
  },
  browser: {
    searchPlaceholder: 'Zoeken',
    searchAriaLabel: 'Zoeken',
    clearSearch: 'Zoekopdracht wissen',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Niets gevonden voor ‘{{query}}’',
    noItems: 'Geen items om weer te geven',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Geen items voldoen aan deze filters',
    clearFilters: 'Filters wissen',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Zoeken in {{filter}}',
      searchPlaceholder: 'Zoeken',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Geen resultaten',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: '{{filter}} wissen',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Sorteren op',
    },
    nothingSelected: 'Niets geselecteerd',
    selectedCount_one: '{{count}} item geselecteerd',
    selectedCount_few: '{{count}} items geselecteerd',
    selectedCount_many: '{{count}} items geselecteerd',
    selectedCount_other: '{{count}} items geselecteerd',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Item selecteren',
    clearSelection: 'Selectie wissen',
    confirmButton: 'Selecteren',
    cancelButton: 'Annuleren',
    list: {
      nameColumn: 'Naam',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Alles op deze pagina selecteren',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'oplopend gesorteerd',
      sortedDescending: 'aflopend gesorteerd',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Breedte van kolom {{column}} wijzigen',
    },
    view: {
      label: 'Weergave',
      grid: 'Rasterweergave',
      list: 'Lijstweergave',
    },
    pager: {
      label: "Pagina's",
      rowsPerPage: 'Rijen per pagina:',
      previous: 'Vorige',
      next: 'Volgende',
      /** Name of a page number button. */
      goToPage: 'Pagina {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} van {{count}} item',
      range_few: '{{from}}–{{to}} van {{count}} items',
      range_many: '{{from}}–{{to}} van {{count}} items',
      range_other: '{{from}}–{{to}} van {{count}} items',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Geen widgets om weer te geven',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Geen widgets voldoen aan deze filters',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Gegevensbron',
        dashboard: 'Dashboard',
        widgetType: 'Widgettype',
        chartType: 'Grafiektype',
        owner: 'Auteur',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Recent',
        lastModified: 'Laatst gewijzigd',
        name: 'Naam',
        dashboard: 'Dashboard',
        author: 'Auteur',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Grafiek',
        pivot: 'Draaitabel',
        text: 'Tekst',
        filter: 'Filter',
        narrative: 'Verhaal',
        custom: 'Aangepast',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Vlak',
        areamap: 'Vlakkenkaart',
        arearange: 'Vlakbereik',
        bar: 'Staaf',
        boxplot: 'Boxplot',
        calendarHeatmap: 'Kalender-heatmap',
        column: 'Kolom',
        funnel: 'Trechter',
        indicator: 'Indicator',
        kpi: 'KPI',
        line: 'Lijn',
        pie: 'Cirkel',
        polar: 'Polair',
        sankey: 'Sankey',
        scatter: 'Spreiding',
        scattermap: 'Spreidingskaart',
        streamgraph: 'Streamgraph',
        sunburst: 'Sunburst',
        table: 'Tabel',
        treemap: 'Treemap',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} van {{count}} widget',
      pageRange_few: '{{from}}–{{to}} van {{count}} widgets',
      pageRange_many: '{{from}}–{{to}} van {{count}} widgets',
      pageRange_other: '{{from}}–{{to}} van {{count}} widgets',
      selectedCount_one: '{{count}} widget geselecteerd',
      selectedCount_few: '{{count}} widgets geselecteerd',
      selectedCount_many: '{{count}} widgets geselecteerd',
      selectedCount_other: '{{count}} widgets geselecteerd',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensies',
        measures: 'Metingen',
        dashboard: 'Dashboard',
        dataSource: 'Gegevensbron',
        author: 'Auteur',
        lastModified: 'Gewijzigd',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# unieke',
    count: '#',
    sum: 'Totaal',
    average: 'Gemiddelde',
    min: 'Min',
    max: 'Max',
    median: 'Mediaan van',
    variance: 'Variantie van',
    stdev: 'Standaardafwijking van',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Statistisch',
        text: 'Tekst',
        math: 'Wiskunde',
        datetime: 'Datum & tijd',
        other: 'Overig',
      },
      args: {
        rExpression: 'R-expressie',
        aggregation: 'aggregatie',
        condition: 'voorwaarde',
        continuous: 'doorlopend',
        cumulative: 'cumulatief',
        dateField: 'datumveld',
        decimalPlaces: 'decimalen',
        degreesOfFreedom: 'vrijheidsgraden',
        divisor: 'deler',
        endDate: 'einddatum',
        expression: 'expressie',
        field: 'veld',
        groupByField: 'groep per veld',
        high: 'bovengrens',
        lambda: 'lambda',
        length: 'lengte',
        low: 'ondergrens',
        mean: 'gemiddelde',
        newString: 'nieuwe tekenreeks',
        numberOfDays: 'aantal dagen',
        numberOfHours: 'aantal uren',
        numberOfMinutes: 'aantal minuten',
        numberOfMonths: 'aantal maanden',
        numberOfPeriods: 'aantal periodes',
        numberOfQuarters: 'aantal kwartalen',
        numberOfSeconds: 'aantal seconden',
        numberOfYears: 'aantal jaren',
        numericField: 'numeriek veld',
        oldString: 'oude tekenreeks',
        ordering: 'sorteren',
        power: 'macht',
        rankType: 'rangschikkingstype',
        recycle: 'hergebruiken',
        result: 'resultaat',
        standardDeviation: 'standaarddeviatie',
        startDate: 'begindatum',
        startPosition: 'beginpositie',
        text: 'tekst',
        valueIfFalse: 'waarde als onwaar',
        valueIfTrue: 'waarde als waar',
      },
      AVG: {
        name: 'Gemiddelde',
        description: 'Berekent het rekenkundig gemiddelde van de opgegeven waarden.',
        forms: {
          '1': 'Geeft als resultaat het gemiddelde van de aggregatiewaarden van alle geaggregeerde leden van "groep per veld".',
        },
      },
      CONTRIBUTION: {
        name: 'Bijdrage',
        description: 'Berekent het percentage van het totaal.',
      },
      CORREL: {
        name: 'Correlatie',
        description: 'Geeft als resultaat de correlatiecoëfficiënt van twee numerieke velden.',
        forms: {
          '1': 'Geeft als resultaat de correlatiecoëfficiënt van twee numerieke velden gegroepeerd door een ander veld.',
        },
      },
      COUNT: {
        name: 'Aantal',
        description: 'Telt het aantal unieke waarden binnen de opgegeven waarden.',
        forms: {
          '1': 'Geeft als resultaat het aantal unieke aggregatiewaarden van alle geaggregeerde leden van "groep per veld".',
        },
      },
      DUPCOUNT: {
        name: 'Alles tellen',
        description:
          'Geeft als resultaat het feitelijke aantal items van de opgegeven itemlijst, met inbegrip van duplicaten.',
      },
      COVARP: {
        name: 'Covariantie (populatie)',
        description:
          'Geeft als resultaat de populatie-covariantie van numeriek veld A en numeriek veld B.',
        forms: {
          '1': 'Geeft als resultaat de populatie-covariantie van de twee aggregaties, gegroepeerd op "groep per veld".',
        },
      },
      COVAR: {
        name: 'Covariantie (steekproef)',
        description:
          'Geeft als resultaat de steekproef-covariantie van numeriek veld A en numeriek veld B.',
        forms: {
          '1': 'Geeft als resultaat de steekproef-covariantie van de twee opgegeven aggregaties, gegroepeerd op "groep per veld".',
        },
      },
      EXPONDIST: {
        name: 'Exponentiële verdeling',
        description:
          'Geeft als resultaat de exponentiële verdeling voor een opgegeven waarde en een verstrekte parameterlambda voor verdeling. Cumulatief: TRUE = Functie cumulatieve verdeling, FALSE = Functie waarschijnlijkheidsverdeling.',
      },
      INTERCEPT: {
        name: 'Snijpunt',
        description:
          'Geeft als resultaat het snijpunt van de lineaire regressielijn door een verstrekte reeks van x- en y-waarden.',
      },
      LARGEST: {
        name: 'Grootste',
        description: 'Geeft als resultaat de grootste k-de waarde in een veld.',
      },
      MAX: {
        name: 'Maximum',
        description: 'Geeft als resultaat de maximumwaarde van de opgegeven waarden.',
        forms: {
          '1': 'Retourneert de laatste datum van de opgegeven datums.',
          '2': 'Geeft als resultaat de maximale aggregatiewaarde van alle geaggregeerde leden van "groep per veld".',
        },
      },
      MEDIAN: {
        name: 'Mediaan',
        description: 'Berekent de mediaan van de opgegeven waarden.',
      },
      MIN: {
        name: 'Minimum',
        description: 'Geeft als resultaat de minimumwaarde van de opgegeven waarden.',
        forms: {
          '1': 'Retourneert de vroegste datum van de opgegeven datums.',
          '2': 'Geeft als resultaat de minimale aggregatiewaarde van alle geaggregeerde leden van "groep per veld".',
        },
      },
      MODE: {
        name: 'Modus',
        description: 'Geeft als resultaat de waarde die het vaakst voorkomt in een veld.',
      },
      NORMDIST: {
        name: 'Normale verdeling',
        description:
          'Geeft als resultaat de normale verdeling voor een opgegeven waarde, een verstrekt gemiddelde en een verstrekte standaarddeviatie van de verdeling. Cumulatief: TRUE = Functie cumulatieve normale verdeling, FALSE = Functie normale waarschijnlijkheidsverdeling.',
      },
      PERCENTILE: {
        name: 'Percentiel',
        description:
          'Geeft als resultaat het k-de percentiel van waarden in het opgegeven veld. k is een willekeurig getal tussen 0 en 1 (inbegrepen).',
        forms: {
          '1': 'Geeft als resultaat het k-de percentiel van de aggregatiewaarden over de leden van "groep per veld". k is een willekeurig getal tussen 0 en 1 (inbegrepen).',
        },
      },
      POISSONDIST: {
        name: 'Poisson-verdeling',
        description:
          'Geeft als resultaat de Poisson-verdeling voor een opgegeven waarde en een verstrekt gemiddelde van de verdeling. Cumulatief: TRUE = Functie cumulatieve verdeling, FALSE = Functie waarschijnlijkheidsgroepering.',
      },
      QUARTILE: {
        name: 'Kwartiel',
        description:
          'Geeft als resultaat het k-de kwartiel voor het opgegeven veld.\nk = 0 geeft als resultaat de minimale waarde.\nk = 1 geeft als resultaat het eerste kwartiel (25e percentiel).\nk = 2 geeft als resultaat de mediaanwaarde (50e percentiel).\nk = 3 geeft als resultaat het derde kwartiel (75e percentiel).\nk = 4 geeft als resultaat de maximale waarde.',
        forms: {
          '1': 'Geeft als resultaat het k-de kwartiel voor de opgegeven numerieke expressie per "groep per veld".',
        },
      },
      RANK: {
        name: 'Rangschikking',
        description:
          'Geeft als resultaat de rangschikking van een waarde in een lijst met waarden.\n"ASC/DESC" - Optioneel. De standaard sorteervolgorde is oplopend.\n"rangschikkingstype" - Optioneel. Het standaardtype is de standaard concurrentierangschikking ("1224" rangschikking). Ondersteunt ook aangepaste concurrentierangschikking ("1334" rangschikking), dichte rangschikking ("1223" rangschikking) en ordinale rangschikking ("1234" rangschikking).',
        forms: {
          '1': 'Geeft als resultaat de rangschikking van een waarde in een lijst met waarden.\n"ASC/DESC" - Optioneel. De standaard sorteervolgorde is oplopend.\n"rangschikkingstype" - Optioneel. Het standaardtype is de standaard concurrentierangschikking ("1224" rangschikking). Ondersteunt ook aangepaste concurrentierangschikking ("1334" rangschikking), dichte rangschikking ("1223" rangschikking) en ordinale rangschikking ("1234" rangschikking).\ngroep per veld 1, groep per veld 2, … - Partitievelden voor de rangschikking; elk veld moet ook een dimensie van de widget zijn.',
        },
      },
      SKEWP: {
        name: 'Scheefheid (populatie)',
        description:
          'Geeft als resultaat de mate van asymmetrie van de verdeling van een opgegeven waarde in de populatie. Met "groep per veld": de mate van asymmetrie van de aggregatie over de leden van dat veld.',
        forms: {
          '1': 'Retourneert de mate van asymmetrie van de verdeling van de aggregatiewaarden over de leden van "groep per veld", in de populatie.',
        },
      },
      SKEW: {
        name: 'Scheefheid (steekproef)',
        description:
          'Geeft als resultaat de mate van asymmetrie van de verdeling van een opgegeven waarde (steekproef). Met "groep per veld": de mate van asymmetrie van de aggregatie over de leden van dat veld.',
        forms: {
          '1': 'Retourneert de mate van asymmetrie van de verdeling van de aggregatiewaarden over de leden van "groep per veld".',
        },
      },
      SLOPE: {
        name: 'Richting',
        description:
          'Geeft als resultaat een richting van een lineaire regressielijn door een verstrekte reeks van x- en y-waarden.\nOpmerking: gegevenstypes voor datum en tijd worden niet ondersteund. Converteer deze typen naar aangepaste numerieke velden.',
      },
      STDEVP: {
        name: 'Standaarddeviatie (populatie)',
        description:
          'Geeft als resultaat de standaarddeviatie van de opgegeven waarden (populatie).',
      },
      STDEV: {
        name: 'Standaarddeviatie (steekproef)',
        description:
          'Geeft als resultaat de standaarddeviatie van de opgegeven waarden (steekproef).',
      },
      TDIST: {
        name: 'T-verdeling',
        description:
          'Geeft als resultaat de Student T-verdeling voor een opgegeven waarde en een verstrekt aantal vrijheidsgraden (moet ≥ 1 zijn). Cumulatief: TRUE = Functie cumulatieve verdeling, FALSE = Functie waarschijnlijkheidsverdeling.',
      },
      VARP: {
        name: 'Variantie (populatie)',
        description: 'Geeft als resultaat de variantie van de opgegeven waarden (populatie).',
      },
      VAR: {
        name: 'Variantie (steekproef)',
        description: 'Geeft als resultaat de variantie van de opgegeven waarden (steekproef).',
      },
      CONCAT: {
        name: 'Samenvoegen',
        description: 'Voegt twee of meer afzonderlijke expressies samen tot één expressie.',
      },
      CONTAINS: {
        name: 'Bevat',
        description:
          'Retourneert waar als de expressie de tekst bevat. Kan alleen als voorwaarde in IF of CASE WHEN worden gebruikt.',
      },
      ENDSWITH: {
        name: 'Eindigt op',
        description:
          'Retourneert waar als de expressie eindigt op de tekst. Kan alleen als voorwaarde in IF of CASE WHEN worden gebruikt.',
      },
      LEFT: {
        name: 'Links',
        description:
          'Retourneert de meest linkse tekens van een expressie, zoveel als de lengte aangeeft.',
      },
      LENGTH: {
        name: 'Lengte',
        description: 'Retourneert de lengte van de expressie.',
      },
      LIKE: {
        name: 'Komt overeen met patroon',
        description:
          'Retourneert waar als de expressie overeenkomt met het patroon in de tekst. Gebruik % voor een willekeurig aantal tekens en _ voor één teken. Kan alleen als voorwaarde in IF of CASE WHEN worden gebruikt.',
      },
      REPLACEALL: {
        name: 'Alles vervangen',
        description:
          'Retourneert de expressie waarin elk voorkomen van de oude tekenreeks is vervangen door de nieuwe tekenreeks.',
      },
      RIGHT: {
        name: 'Rechts',
        description:
          'Retourneert de meest rechtse tekens van een expressie, zoveel als de lengte aangeeft.',
      },
      STARTSWITH: {
        name: 'Begint met',
        description:
          'Retourneert waar als de expressie begint met de tekst. Kan alleen als voorwaarde in IF of CASE WHEN worden gebruikt.',
      },
      SUBSTRING: {
        name: 'Deeltekenreeks',
        description:
          'Retourneert de tekens van een expressie vanaf de beginpositie. Als de lengte wordt weggelaten, worden alle tekens tot het einde geretourneerd. Het eerste teken staat op positie 1.',
      },
      TOSTRING: {
        name: 'Naar tekenreeks',
        description:
          'Converteert de invoerwaarde naar een tekenreeksnotatie. Tekstvelden worden ongewijzigd geretourneerd.',
      },
      ABS: {
        name: 'Absolute waarde',
        description: 'Berekent de absolute waarde van de opgegeven waarde.',
      },
      ACOS: {
        name: 'Acos',
        description:
          'Geeft als resultaat de hoek, in radialen, waarvan de cosinus de opgegeven numerieke expressie is. Ook aangeduid als arccosinus.',
        note: 'ACOS accepteert alleen waarden van -1 tot en met 1, daarom gebruikt het voorbeeld de verhouding tussen kosten en inkomsten in plaats van een som.',
      },
      ASIN: {
        name: 'Asin',
        description:
          'Geeft als resultaat de hoek, in radialen, waarvan de sinus de opgegeven numerieke expressie is. Ook aangeduid als arcsinus.',
        note: 'ASIN accepteert alleen waarden van -1 tot en met 1, daarom gebruikt het voorbeeld de verhouding tussen kosten en inkomsten in plaats van een som.',
      },
      ATAN: {
        name: 'Atan',
        description:
          'Geeft als resultaat de hoek, in radialen, waarvan de tangens de opgegeven numerieke expressie is. Ook aangeduid als arctangens.',
      },
      CEILING: {
        name: 'Afronden.naar.boven',
        description:
          'Geeft als resultaat een getal dat naar boven is afgerond tot het dichtstbijzijnde veelvoud van "1".',
      },
      COS: {
        name: 'Cos',
        description:
          'Geeft als resultaat de goniometrische cosinus van de opgegeven hoek (in radialen).',
      },
      COSH: {
        name: 'Cosh',
        description: 'Geeft als resultaat de hyperbolische cosinus van de opgegeven waarde.',
      },
      COT: {
        name: 'Cot',
        description:
          'Geeft als resultaat de goniometrische cotangens van de opgegeven hoek (in radialen).',
      },
      EXP: {
        name: 'Exponentieel',
        description: 'Berekent de exponentiële waarde van de opgegeven waarde.',
      },
      FLOOR: {
        name: 'Afronden.naar.beneden',
        description:
          'Geeft als resultaat een getal dat naar beneden is afgerond tot het dichtstbijzijnde veelvoud van "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Geeft als resultaat de logaritme met grondtal e van de gegeven waarde.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Geeft als resultaat de logaritme met grondtal 10 van de gegeven waarde.',
      },
      MOD: {
        name: 'Rest',
        description: 'Geeft als resultaat het restgetal na deling van een getal door een deler.',
      },
      POWER: {
        name: 'Macht',
        description: 'Geeft als resultaat de opgegeven waarde, verheven tot een verstrekte macht.',
      },
      QUOTIENT: {
        name: 'Quotiënt',
        description: 'Geeft als resultaat de uitkomst van een deling als geheel getal.',
      },
      ROUND: {
        name: 'Afronden',
        description: 'Geeft als resultaat een getal afgerond op een bepaald aantal cijfers.',
      },
      SIN: {
        name: 'Sin',
        description:
          'Geeft als resultaat de goniometrische sinus van de opgegeven hoek (in radialen).',
      },
      SINH: {
        name: 'Sinh',
        description: 'Geeft als resultaat de hyperbolische sinus van de opgegeven waarde.',
      },
      SQRT: {
        name: 'Vierkantswortel',
        description: 'Geeft als resultaat de vierkantswortel van de opgegeven waarde.',
      },
      SUM: {
        name: 'Som',
        description: 'Berekent het totaal van de opgegeven waarden.',
        forms: {
          '1': 'Geeft als resultaat het totaal van de aggregatiewaarden van alle geaggregeerde leden van "groep per veld".',
        },
      },
      TAN: {
        name: 'Tan',
        description:
          'Geeft als resultaat de goniometrische tangens van de opgegeven hoek (in radialen).',
      },
      TANH: {
        name: 'Tanh',
        description: 'Geeft als resultaat de hyperbolische tangens van de opgegeven waarde.',
      },
      ADDDAYS: {
        name: 'Dagen optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal dagen.',
      },
      ADDHOURS: {
        name: 'Uren optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal uren.',
      },
      ADDMINUTES: {
        name: 'Minuten optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal minuten.',
      },
      ADDMONTHS: {
        name: 'Maanden optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal maanden.',
      },
      ADDQUARTERS: {
        name: 'Kwartalen optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal kwartalen.',
      },
      ADDSECONDS: {
        name: 'Seconden optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal seconden.',
      },
      ADDYEARS: {
        name: 'Jaren optellen',
        description: 'Retourneert de opgegeven datum/tijd plus het aantal jaren.',
      },
      CURRENTDATE: {
        name: 'Huidige datum',
        description:
          'Retourneert de datum van vandaag, met de tijd ingesteld op 00:00:00. Heeft geen argumenten.',
      },
      DDIFF: {
        name: 'Aantal dagen verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in dagen.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
        calculatedDimension: {
          description: 'Geeft als resultaat het verschil tussen begindatum en einddatum in dagen.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Berekent het verschil tussen de gegevens van deze maand en de gegevens van de vorige maand. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: 'Berekent het verschil tussen de huidige periode en een vorige periode.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Berekent het verschil tussen de gegevens van dit kwartaal en de gegevens van het vorige kwartaal. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Berekent het verschil tussen de gegevens van deze week en de gegevens van de vorige week. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          'Berekent het verschil tussen de gegevens van dit jaar en de gegevens van het vorige jaar. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      GETDAY: {
        name: 'Dag ophalen',
        description:
          'Retourneert een geheel getal dat de dag van de opgegeven datum/tijd aangeeft.',
      },
      GETHOUR: {
        name: 'Uur ophalen',
        description:
          'Retourneert een geheel getal dat het uur van de opgegeven datum/tijd aangeeft.',
      },
      GETMINUTE: {
        name: 'Minuut ophalen',
        description:
          'Retourneert een geheel getal dat de minuut van de opgegeven datum/tijd aangeeft.',
      },
      GETMONTH: {
        name: 'Maand ophalen',
        description:
          'Retourneert een geheel getal dat de maand van de opgegeven datum/tijd aangeeft.',
      },
      GETQUARTER: {
        name: 'Kwartaal ophalen',
        description:
          'Retourneert een geheel getal dat het kwartaal van de opgegeven datum/tijd aangeeft.',
      },
      GETSECOND: {
        name: 'Seconde ophalen',
        description:
          'Retourneert een geheel getal dat de seconde van de opgegeven datum/tijd aangeeft.',
      },
      GETYEAR: {
        name: 'Jaar ophalen',
        description:
          'Retourneert een geheel getal dat het jaar van de opgegeven datum/tijd aangeeft.',
      },
      GROWTH: {
        name: 'Groei',
        description:
          'Berekent groei op termijn. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nBijvoorbeeld:\nAls uw waarde deze maand 12 is en de vorige maand 10 was, is uw groei voor deze maand 20% (0,2).\nBerekening: (12 - 10)/10 = 0,2.\nAls uw waarde dit jaar 80 is en vorig jaar 100 was, is uw groei voor dit jaar -20% (-0,2).\nBerekening: (80 - 100)/100 = -0,2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Berekent de groei van de afgelopen maand tot de huidige maand. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Berekent de groei van het afgelopen kwartaal tot het huidige kwartaal. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Berekent de groei van de afgelopen week tot de huidige week. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Berekent de groei van het afgelopen jaar tot het huidige jaar. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      GROWTHRATE: {
        name: 'Groeicijfer',
        description:
          'Berekent het groeicijfer op termijn. De tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nBijvoorbeeld:\nAls uw waarde deze maand 12 is en de vorige maand 10 was, is uw groeicijfer voor deze maand 12/10 = 120% (1,2).\nBerekening: 12/10 = 1,2.\nAls uw waarde dit jaar 80 is en vorig jaar 100 was, is uw groei voor dit jaar 80/100 = 80% (0,8).\nBerekening: 80/100 = 0,8.',
      },
      HDIFF: {
        name: 'Aantal uren verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in uren.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
        calculatedDimension: {
          description: 'Geeft als resultaat het verschil tussen begindatum en einddatum in uren.',
        },
      },
      MNDIFF: {
        name: 'Aantal minuten verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in minuten.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
      },
      MDIFF: {
        name: 'Aantal maanden verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in maanden.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
        calculatedDimension: {
          description:
            'Geeft als resultaat het verschil tussen begindatum en einddatum in maanden.',
        },
      },
      MTDAVG: {
        name: 'Gemiddelde maand tot dag',
        description:
          'Geeft als resultaat het lopende gemiddelde vanaf het begin van de maand tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren is.',
      },
      MTDSUM: {
        name: 'Som maand tot dag',
        description:
          'Geeft als resultaat het lopende totaal vanaf het begin van de maand tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren is.',
      },
      NEXT: {
        name: 'Volgende',
        description:
          'Geeft als resultaat het periodedeel in het datumveld dat het aantal periodes na het huidige deel ligt.\nDeze functie werkt alleen als een scope-functie en niet op zichzelf.\nHet voorbeeld geeft als resultaat de waarde 2 maanden na het huidige deel.',
      },
      NOW: {
        name: 'Nu',
        description:
          'Geeft als resultaat de waarde voor de huidige periode. Ondersteunt dag, maand, kwartaal of jaar. De Nu-functie ontvangt een datumdimensie en het overeenkomstige niveau en geeft als resultaat alle leden in deze dimensie die passen bij de uitvoeringstijd van de huidige query.\nOpmerking: deze functie werkt alleen als een scope-functie en niet op zichzelf.\nHet voorbeeld geeft als resultaat de waarde voor de huidige dag.',
      },
      PASTDAY: {
        name: 'Afgelopen dag',
        description: 'Berekent de waarde voor de afgelopen (vorige) dag.',
        forms: {
          '1': 'Retourneert de datumwaarde voor de afgelopen (vorige) dag.',
        },
      },
      PASTMONTH: {
        name: 'Afgelopen maand',
        description:
          'Berekent de waarde voor dezelfde periode in de afgelopen (vorige) maand.\nBijvoorbeeld:\nAls u een bepaalde dag bekijkt, zult u de waarde van dezelfde dag een maand geleden zien.',
        forms: {
          '1': 'Retourneert de datumwaarde voor dezelfde periode in de afgelopen (vorige) maand.',
        },
      },
      PASTQUARTER: {
        name: 'Afgelopen kwartaal',
        description:
          'Berekent de waarde voor dezelfde periode in het afgelopen (vorige) kwartaal.\nBijvoorbeeld:\nAls u een bepaalde dag bekijkt, zult u de waarde van dezelfde dag een kwartaal geleden zien.\nAls u een bepaalde maand bekijkt, zult u de waarde van dezelfde maand een kwartaal geleden zien.',
        forms: {
          '1': 'Retourneert de datumwaarde voor dezelfde periode in het afgelopen (vorige) kwartaal.',
        },
      },
      PASTWEEK: {
        name: 'Afgelopen week',
        description: 'Berekent de waarde voor dezelfde periode in de afgelopen (vorige) week.',
        forms: {
          '1': 'Retourneert de datumwaarde voor dezelfde periode in de afgelopen (vorige) week.',
        },
      },
      PASTYEAR: {
        name: 'Afgelopen jaar',
        description:
          'Berekent de waarde voor dezelfde periode in het afgelopen (vorige) jaar.\nBijvoorbeeld:\nAls u een bepaalde dag bekijkt, zult u de waarde van dezelfde dag een jaar geleden zien.\nAls u een bepaalde maand bekijkt, zult u de waarde van dezelfde maand een jaar geleden zien.',
        forms: {
          '1': 'Retourneert de datumwaarde voor dezelfde periode in het afgelopen (vorige) jaar.',
        },
      },
      PREV: {
        name: 'Vorige',
        description:
          'Geeft als resultaat het periodedeel in het datumveld dat het aantal periodes vóór het huidige deel ligt. Deze functie werkt alleen als een scope-functie en niet op zichzelf.\nHet voorbeeld geeft als resultaat de waarde van 2 maanden geleden.',
      },
      QDIFF: {
        name: 'Aantal kwartalen verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in kwartalen.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
      },
      QTDAVG: {
        name: 'Gemiddelde kwartaal tot dag',
        description:
          'Geeft als resultaat het lopende gemiddelde vanaf het begin van het kwartaal tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren is.',
      },
      QTDSUM: {
        name: 'Som kwartaal tot dag',
        description:
          'Geeft als resultaat het lopende totaal vanaf het begin van het kwartaal tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren is.',
      },
      SDIFF: {
        name: 'Aantal seconden verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in seconden.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
      },
      TODATETIME: {
        name: 'Naar datum/tijd',
        description:
          'Converteert een tekstwaarde naar een datum/tijd.\nGeaccepteerde formaten zijn:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nAls de tijd wordt weggelaten, wordt deze ingesteld op 00:00:00.',
      },
      WTDAVG: {
        name: 'Gemiddelde week tot dag',
        description:
          'Geeft als resultaat het lopende gemiddelde vanaf het begin van de week tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren, kwartalen of maanden is.',
      },
      WTDSUM: {
        name: 'Som week tot dag',
        description:
          'Geeft als resultaat het lopende totaal vanaf het begin van de week tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.\nGeeft 0 als resultaat als de actieve tijdsresolutie jaren, kwartalen of maanden is.',
      },
      YDIFF: {
        name: 'Aantal jaren verschil',
        description:
          'Geeft als resultaat het verschil tussen begindatum en einddatum in jaren.\nIn een meting plaatst u de functie binnen een aggregatie, zoals AVG.',
        calculatedDimension: {
          description: 'Geeft als resultaat het verschil tussen begindatum en einddatum in jaren.',
        },
      },
      YTDAVG: {
        name: 'Gemiddelde jaar tot dag',
        description:
          'Geeft als resultaat het lopende gemiddelde vanaf het begin van het jaar tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      YTDSUM: {
        name: 'Som jaar tot dag',
        description:
          'Geeft als resultaat het lopende totaal vanaf het begin van het jaar tot het huidige periodedeel.\nDe tijdsdimensie die moet worden gebruikt, wordt bepaald door de tijdsresolutie in de widget/het dashboard.',
      },
      ALL: {
        name: 'Alle',
        description: 'Negeert de scope-instelling op de dimensie.',
        note: 'Het voorbeeld leest de verkoop over alle landen, ongeacht wat het Country-filter bevat.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Retourneert het resultaat van de eerste voorwaarde die als waar wordt geëvalueerd.\nAls geen enkele voorwaarde waar is, wordt het ELSE-resultaat geretourneerd, als er een is gedefinieerd.',
      },
      IF: {
        name: 'If',
        description:
          'Retourneert "waarde als waar" wanneer de voorwaarde waar is en "waarde als onwaar" wanneer de voorwaarde onwaar is. Geneste voorwaarde-stellingen worden ondersteund.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          'Geeft waar als resultaat als de expressie geen gegevens bevat (Null). Kan worden gebruikt als voorwaarde wanneer u voorwaarde-stellingen schrijft.',
        calculatedDimension: {
          description:
            'Retourneert waar als de expressie leeg is (Null) en onwaar als deze een waarde heeft. Alleen gebruiken in de voorwaarde van een CASE WHEN- of IF-instructie.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'Retourneert waar als de expressie een waarde heeft en onwaar als deze leeg is (Null). Alleen gebruiken in de voorwaarde van een CASE WHEN- of IF-instructie.',
      },
      BETWEEN: {
        name: 'Tussen',
        description:
          'Retourneert waar als de expressie groter dan of gelijk aan de ondergrens en kleiner dan of gelijk aan de bovengrens is, anders onwaar. Beide grenzen tellen mee. Werkt met numerieke velden en datumvelden; retourneert onwaar als de ondergrens groter is dan de bovengrens. Alleen gebruiken in de voorwaarde van een CASE WHEN- of IF-instructie.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Retourneert de eerste expressie die een waarde heeft (niet Null is), van links naar rechts gecontroleerd. Als ze allemaal leeg zijn (Null), wordt Null geretourneerd. Werkt met numerieke velden, tekstvelden en datumvelden; alle argumenten moeten hetzelfde type hebben. Alleen het laatste argument mag een constante waarde zijn.',
      },
      ORDERING: {
        name: 'Sorteren',
        description:
          'Geeft als resultaat de positie van elke rij (1, 2, 3…), alsof de rijen in oplopende volgorde waren gesorteerd op de opgegeven expressies.',
        note: 'Vermenigvuldig met -1 om aflopend te sorteren; elke volgende expressie beslist bij gelijke waarden. Alle expressies moeten geaggregeerd zijn. Wordt meestal gebruikt als het argument sorteren van RDOUBLE en RINT.',
      },
      RDOUBLE: {
        name: 'R-Double',
        description:
          'Stuurt de aggregaties naar R, voert de R-expressie daarop uit en geeft voor elke rij een decimaal getal als resultaat.\nIn de R-expressie is args[[1]] de eerste aggregatie, args[[2]] de tweede, enzovoort; de code moet één waarde per rij retourneren. Het argument sorteren, gemaakt met ORDERING(…), sorteert de rijen voordat ze naar R gaan; het kan worden weggelaten.',
        forms: {
          '1': 'hergebruiken: TRUE hergebruikt het gebufferde resultaat, FALSE voert de R-expressie opnieuw uit; standaard TRUE. Gebruik FALSE als de R-expressie willekeurige elementen bevat.',
        },
      },
      RINT: {
        name: 'R-Int',
        description:
          'Stuurt de aggregaties naar R, voert de R-expressie daarop uit en geeft voor elke rij een geheel getal als resultaat.\nIn de R-expressie is args[[1]] de eerste aggregatie, args[[2]] de tweede, enzovoort; de code moet één waarde per rij retourneren. Het argument sorteren, gemaakt met ORDERING(…), sorteert de rijen voordat ze naar R gaan; het kan worden weggelaten.',
        forms: {
          '1': 'hergebruiken: TRUE hergebruikt het gebufferde resultaat, FALSE voert de R-expressie opnieuw uit; standaard TRUE. Gebruik FALSE als de R-expressie willekeurige elementen bevat.',
        },
      },
      RSUM: {
        name: 'Lopende som',
        description:
          'Lopend totaal van de meting: elke rij telt zijn waarde op bij de rijen ervoor, in de huidige sorteervolgorde van de widget.\nMet twee of meer dimensies in "Rijen" begint het totaal opnieuw voor elke waarde van de buitenste dimensie, bijvoorbeeld elk jaar.',
        forms: {
          '1': 'doorlopend: TRUE blijft optellen over alle dimensies in "Rijen" in plaats van opnieuw te beginnen; standaard FALSE.',
        },
      },
    },
    common: {
      cancel: 'Annuleren',
      close: 'Sluiten',
      back: 'Terug',
      save: 'Opslaan',
      saving: 'Bezig met opslaan…',
      next: 'Volgende',
      ok: 'OK',
      apply: 'Toepassen',
      delete: 'Verwijderen',
      edit: 'Bewerken',
      expand: 'Uitklappen',
      collapse: 'Inklappen',
      duplicate: 'Dupliceren',
      manage: 'Beheren',
      tryAgain: 'Opnieuw proberen',
      showMore: 'Meer weergeven',
      showLess: 'Minder weergeven',
      notSet: 'Niet ingesteld',
      noDescription: 'Geen beschrijving',
      untitled: '(Geen titel)',
      customFormula: 'Aangepaste formule',
    },
    editor: {
      levels: {
        formula: 'Formule',
        editFormula: 'Formule bewerken',
        editDetails: 'Details bewerken',
        details: 'Details',
        setup: 'Configuratie',
        createFormula: 'Formule maken',
        createNewFormula: 'Nieuwe formule maken',
        yourFormula: 'Uw formule',
        newFormula: 'Nieuwe formule',
        saveAsShared: 'Opslaan als gedeelde formule',
        rankBy: 'Rangschikken op',
        filter: 'Filter op {{name}}',
      },
      titleBar: {
        backTo: 'Terug naar {{name}}',
        backToFormula: 'Terug naar de formule',
        backToYourFormula: 'Terug naar uw formule',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'De tussenliggende niveaus',
        showFolded: 'Tussenliggende niveaus weergeven',
      },
      errors: {
        saveFailed: 'Kan de formule niet opslaan.',
        duplicateFailed: 'Kan de formule niet dupliceren.',
        nameTaken: 'Er bestaat al een formule met de naam “{{name}}”.',
      },
      placeholder: {
        measure: 'Begin met het typen van uw expressie...',
        calculatedDimension: 'bijv. {{example}}',
      },
      loading: 'De formule-editor wordt geladen',
      resizePreview: 'Formaat van de voorvertoning van resultaten wijzigen',
    },
    formulaCard: {
      toolbar: {
        title: 'Formule',
        undo: 'Ongedaan maken (Ctrl+Z)',
        redo: 'Opnieuw doen (Ctrl+Y)',
        format: 'Formule opmaken',
      },
      status: {
        valid: 'Geldig',
        empty: 'Lege formule',
        errorCount_one: '{{count}} fout',
        errorCount_few: '{{count}} fouten',
        errorCount_many: '{{count}} fouten',
        errorCount_other: '{{count}} fouten',
        errorWithMore_one: '{{message}} (+{{count}} meer)',
        errorWithMore_few: '{{message}} (+{{count}} meer)',
        errorWithMore_many: '{{message}} (+{{count}} meer)',
        errorWithMore_other: '{{message}} (+{{count}} meer)',
        invalidFormula: 'Ongeldige formule.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Functies',
        columns: 'Kolommen',
        sharedFormulas: 'Gedeelde formules',
        sharedFormulasCompact: 'Formules',
      },
      functions: {
        search: 'Functies zoeken',
        noMatch: 'Geen functie komt overeen met <query></query>',
        noMatchHint: 'De zoekopdracht omvat de naam, het trefwoord en de groep van de functie.',
      },
      columns: {
        search: 'Kolommen zoeken',
        noMatch: 'Geen kolommen gevonden',
        aggregationsFor: 'Aggregaties voor {{table}} {{column}}',
      },
      shared: {
        search: 'Gedeelde formules zoeken',
        none: 'Nog geen gedeelde formules.',
        noMatch: 'Geen gedeelde formule komt overeen met <query></query>',
        editing: 'Wordt bewerkt',
        manageFormula: '{{name}} beheren',
      },
    },
    functionCard: {
      previousForm: 'Vorige variant',
      nextForm: 'Volgende variant',
      formOf: '{{current}} van {{total}}',
      example: 'Voorbeeld',
    },
    preview: {
      title: 'Voorvertoning van resultaten',
      placeholder: 'Voer een formule in om het resultaat te zien',
      queryError: 'Kan de formule niet uitvoeren (controleer de gegevensverbinding)',
      queryErrorReason: 'Kan de formule niet uitvoeren: {{reason}}',
      noValues: 'De formule retourneert geen waarden',
      valueCount_one: '{{count}} waarde',
      valueCount_few: '{{count}} waarden',
      valueCount_many: '{{count}} waarden',
      valueCount_other: '{{count}} waarden',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} van {{total}}',
      previousPage: 'Vorige pagina',
      nextPage: 'Volgende pagina',
    },
    ai: {
      prompt: {
        label: 'Beschrijf de formule die de AI moet genereren',
        placeholder: 'Beschrijf wat u wilt berekenen…',
        generate: 'Genereren',
        generating: 'Bezig met genereren…',
        generatingFrom: 'Bezig met genereren op basis van “{{prompt}}”…',
        stop: 'Stoppen',
      },
      suggestion: {
        title: 'AI-suggestie',
        notInserted: 'Nog niet ingevoegd · alleen-lezen',
        accept: 'Accepteren',
        reject: 'Afwijzen',
        rejectHint: 'Afwijzen — de formule van vóór de prompt herstellen',
      },
      explain: {
        button: 'Uitleggen',
        hint: 'De huidige formule uitleggen',
        hintEmpty: 'Schrijf een formule om deze te laten uitleggen',
        title: 'Hoe deze formule werkt',
        busy: 'Bezig met uitleggen…',
        close: 'Uitleg sluiten',
      },
      errors: {
        requestFailed: 'Het AI-verzoek is mislukt.',
        notConnected: 'Niet verbonden met een Sisense-instantie.',
        quotaExhausted: 'Het AI-gebruiksquotum voor deze instantie is opgebruikt.',
        serviceStatus: 'De AI-service heeft status "{{status}}" geretourneerd.',
        emptyResponse: 'De AI-service heeft een leeg antwoord geretourneerd.',
      },
    },
    engine: {
      completions: 'Aanvullingen',
      selectionDeleted: 'Selectie verwijderd',
    },
    token: {
      name: {
        label: 'Dit token hernoemen',
        hint: 'De naam waaronder dit token wordt weergegeven. Waarnaar het verwijst, verandert nooit.',
      },
      rename: 'Hernoemen',
      detach: 'Loskoppelen',
      table: 'Tabel',
      column: 'Kolom',
      aggregation: {
        label: 'Aggregatie',
        hint: 'Hoe dit token de kolom leest. Als u dit wijzigt, verandert de formule niet.',
      },
      filter: {
        label: 'Filter',
        add: 'Filter toevoegen',
        edit: 'Filter bewerken',
        remove: 'Filter verwijderen',
      },
    },
    columns: {
      ungroupedTable: 'Kolommen',
      aggregationGroup: {
        continuous: 'Continu',
        aggregated: 'Geaggregeerd',
      },
      aggregation: {
        allItems: 'Alle items',
        sum: 'Som',
        countAll: 'Alles tellen',
        countUnique: 'Unieke telling',
        min: 'Min',
        max: 'Max',
        average: 'Gemiddelde',
        median: 'Mediaan',
        variance: 'Variantie',
        standardDeviation: 'Standaarddeviatie',
        years: 'Jaren',
        quarters: 'Kwartalen',
        months: 'Maanden',
        weeks: 'Weken',
        days: 'Dagen',
        countOfYears: 'Aantal jaren',
        countOfQuarters: 'Aantal kwartalen',
        countOfMonths: 'Aantal maanden',
        countOfWeeks: 'Aantal weken',
        countOfDays: 'Aantal dagen',
        time: 'Tijd',
        everyMinute: 'Elke minuut',
        roundTo15Min: 'Afronden op 15 min',
        roundTo30Min: 'Afronden op 30 min',
        hours: 'Uren',
      },
    },
    filter: {
      scope:
        'Filtert alleen wat <name>{{name}}</name> in deze formule leest; de rest van de formule wordt niet gefilterd.',
      waitingForRanking: 'Toepassen wacht tot u kiest waarop {{name}} wordt gerangschikt.',
      appliesToTokenOnly: 'Geldt alleen voor dit token',
      rankedBy: {
        editFormula: 'Rangschikkingsformule bewerken',
        byFormula:
          'Rangschikt {{name}} op de formule hierboven — een veld dat u kiest, vervangt deze',
        byField:
          'Rangschikt {{name}} op het veld dat u kiest — Meer… voor een andere aggregatie, fx voor een formule',
      },
    },
    validation: {
      unclosedBracket: 'Niet-gesloten vierkante haak',
      unmatchedBracket: '"]" zonder openende vierkante haak',
      unmatchedParenthesis: '")" zonder openend haakje',
      unclosedParenthesis: 'Niet-gesloten haakje',
      unknownFunction: 'Onbekende functie "{{name}}"',
      notInMeasure: '{{name}} is niet beschikbaar in een maat',
      notInCalculatedDimension: '{{name}} is niet beschikbaar in een berekende dimensie',
      unknownColumn: 'Onbekende kolom [{{name}}]',
      bareColumn: '{{name}} is een kolom. Schrijf deze als [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Naam',
        formula: 'Formule',
        description: 'Beschrijving',
        aiContext: 'AI-context',
        optional: '(optioneel)',
      },
      save: {
        namePlaceholder: 'bijv. Omzetgroei t.o.v. vorig jaar',
        descriptionPlaceholder: 'Beschrijf wat deze formule berekent en wanneer u deze gebruikt…',
        aiContextPlaceholder:
          'Vertel AI-functies wat deze formule betekent, welke kanttekeningen er zijn en wanneer deze de voorkeur heeft…',
        nameRequired: 'Naam is verplicht.',
        nameTooShort_one: 'Gebruik minimaal {{count}} teken.',
        nameTooShort_few: 'Gebruik minimaal {{count}} tekens.',
        nameTooShort_many: 'Gebruik minimaal {{count}} tekens.',
        nameTooShort_other: 'Gebruik minimaal {{count}} tekens.',
        nameTooLong_one: 'Gebruik maximaal {{count}} teken.',
        nameTooLong_few: 'Gebruik maximaal {{count}} tekens.',
        nameTooLong_many: 'Gebruik maximaal {{count}} tekens.',
        nameTooLong_other: 'Gebruik maximaal {{count}} tekens.',
        nameTaken: 'Er bestaat al een formule met de naam “{{name}}” in {{dataSource}}.',
        charactersLeft_one: 'Nog {{count}} teken over',
        charactersLeft_few: 'Nog {{count}} tekens over',
        charactersLeft_many: 'Nog {{count}} tekens over',
        charactersLeft_other: 'Nog {{count}} tekens over',
        charactersOver_one: '{{count}} teken te veel',
        charactersOver_few: '{{count}} tekens te veel',
        charactersOver_many: '{{count}} tekens te veel',
        charactersOver_other: '{{count}} tekens te veel',
      },
      setup: {
        type: 'Type',
        measure: 'Maat',
        measureLine: 'Berekend over veel rijen — een totaal, een gemiddelde, een aantal.',
        calculatedDimension: 'Berekende dimensie',
        calculatedDimensionLine:
          'Berekend voor elke rij — een waarde om op te groeperen of te filteren.',
        example: 'Voorbeeld',
        dataSource: 'Gegevensbron',
        searchPlaceholder: 'Gegevensbronnen zoeken',
        dataSources: 'Gegevensbronnen',
        loading: 'Gegevensbronnen worden geladen',
        loadFailed: 'Kan de gegevensbronnen niet laden.',
        noDataSources:
          'Er is geen gegevensbron waarop u een formule kunt bouwen. Vraag een beheerder om er een met u te delen.',
        noMatch: 'Geen gegevensbronnen komen overeen met “{{query}}”.',
        live: 'Live',
      },
      manage: {
        label: '{{name}} beheren',
        editFormula: 'Gedeelde formule bewerken',
        details: 'Details',
        editDetails: 'Details bewerken',
        deleteFormula: 'Formule verwijderen',
        duplicating: 'Bezig met dupliceren…',
      },
      modified: {
        on: 'Gewijzigd op {{date}}',
      },
      usedIn: {
        title: 'Gebruikt in',
        titleWithTotal: 'Gebruikt in ({{total}})',
        dashboard: 'Dashboard',
        widget: 'Widget',
        sharedFormula: 'Gedeelde formule',
        alert: 'Waarschuwing',
        open: '{{name}} openen in een nieuw tabblad',
        loading: 'Verwijzingen worden geladen',
        loadFailed: 'Kan niet laden wat naar deze formule verwijst.',
        notUsed: 'Nog niet gebruikt.',
        alerts: 'Waarschuwingen',
        hiddenFormulas_one: '{{count}} andere zonder toegang',
        hiddenFormulas_few: '{{count}} andere zonder toegang',
        hiddenFormulas_many: '{{count}} andere zonder toegang',
        hiddenFormulas_other: '{{count}} andere zonder toegang',
        hiddenDashboards_one: '{{count}} ander dashboard zonder toegang',
        hiddenDashboards_few: '{{count}} andere dashboards zonder toegang',
        hiddenDashboards_many: '{{count}} andere dashboards zonder toegang',
        hiddenDashboards_other: '{{count}} andere dashboards zonder toegang',
        hiddenAlerts_one: '{{count}} andere waarschuwing zonder toegang',
        hiddenAlerts_few: '{{count}} andere waarschuwingen zonder toegang',
        hiddenAlerts_many: '{{count}} andere waarschuwingen zonder toegang',
        hiddenAlerts_other: '{{count}} andere waarschuwingen zonder toegang',
      },
      delete: {
        title: 'Gedeelde formule verwijderen',
        checking: 'Controleren waar deze formule wordt gebruikt…',
        body: '<name></name> wordt uit de bibliotheek verwijderd. Dit kan niet ongedaan worden gemaakt.',
        notUsed:
          'Niet gebruikt door een dashboard, widget, waarschuwing of andere gedeelde formule.',
        usageUnknown:
          'Kan niet controleren waar deze formule wordt gebruikt. Elke plek die deze gebruikt, behoudt een kopie van de huidige definitie.',
        deleting: 'Bezig met verwijderen…',
        failed: 'De formule kan niet worden verwijderd. Probeer het opnieuw.',
      },
      duplicate: {
        copyName: 'Kopie van {{name}}',
        copyNameNumbered: 'Kopie van {{name}} ({{number}})',
      },
      off: {
        message:
          'Gedeelde formules zijn uitgeschakeld. Vraag uw Sisense-beheerder om ze in te schakelen.',
      },
      errors: {
        noConnection:
          'Gedeelde formules vereisen een verbinding met een Sisense-instantie en een gegevensbron.',
        turnedOff: 'Gedeelde formules zijn uitgeschakeld op deze Sisense-instantie.',
      },
    },
    usage: {
      dashboards_one: '{{count}} dashboard',
      dashboards_few: '{{count}} dashboards',
      dashboards_many: '{{count}} dashboards',
      dashboards_other: '{{count}} dashboards',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widgets',
      widgets_many: '{{count}} widgets',
      widgets_other: '{{count}} widgets',
      formulas_one: '{{count}} andere gedeelde formule',
      formulas_few: '{{count}} andere gedeelde formules',
      formulas_many: '{{count}} andere gedeelde formules',
      formulas_other: '{{count}} andere gedeelde formules',
      alerts_one: '{{count}} waarschuwing',
      alerts_few: '{{count}} waarschuwingen',
      alerts_many: '{{count}} waarschuwingen',
      alerts_other: '{{count}} waarschuwingen',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} en {{item}}',
      usedInKeepsCopy:
        'Deze formule wordt gebruikt in {{groups}}. Elk daarvan behoudt een kopie van de huidige definitie en ontvangt geen updates meer van deze formule.',
      reach_one: 'Wijzigingen gelden voor de {{count}} plek waar deze formule wordt gebruikt',
      reach_few: 'Wijzigingen gelden voor alle {{count}} plekken waar deze formule wordt gebruikt',
      reach_many: 'Wijzigingen gelden voor alle {{count}} plekken waar deze formule wordt gebruikt',
      reach_other:
        'Wijzigingen gelden voor alle {{count}} plekken waar deze formule wordt gebruikt',
      reachUnknown: 'Wijzigingen gelden overal waar deze formule wordt gebruikt',
    },
  },
};

export default [
  {
    language: 'nl-NL',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
