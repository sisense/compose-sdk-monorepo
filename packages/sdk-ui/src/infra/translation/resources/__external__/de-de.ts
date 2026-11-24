/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys (a calendar `nextMonth` glyph label and a Time Frame frame name can hold
   the same word). Extracting them to constants would fragment the translations for a
   reviewer walking one section. */
import type { TranslationDictionary } from '../index.js';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index.js';

/**
 * Translation dictionary for German language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Sisense-Kontext ist nicht initialisiert',
    restApiNotReady: 'REST-API ist nicht initialisiert',
    componentRenderError: 'Komponente konnte nicht gerendert werden',
    sisenseContextNoAuthentication: 'Authentifizierungsmethode wurde nicht angegeben',
    chartNoSisenseContext:
      'Sisense-Kontext für Diagramm nicht gefunden. Um dies zu beheben, wickeln Sie die Komponente mit einem Sisense-Kontextanbieter ein oder stellen Sie einen vorhandenen Datensatz über Props bereit.',
    widgetByIdNoSisenseContext:
      'Sisense-Kontext für Dashboard-Widget nicht gefunden. Um dies zu beheben, wickeln Sie die Komponente mit einem Sisense-Kontextanbieter ein.',
    widgetByIdInvalidIdentifier:
      'Widget {{widgetOid}} konnte nicht vom Dashboard {{dashboardOid}} abgerufen werden. ' +
      'Bitte stellen Sie sicher, dass das Dashboard-Widget existiert und zugänglich ist.',
    dashboardWidgetsInvalidIdentifiers:
      'Dashboard-Widgets konnten nicht vom Dashboard {{dashboardOid}} abgerufen werden. ' +
      'Bitte stellen Sie sicher, dass das Dashboard existiert und zugänglich ist.',
    dashboardWidgetQuery: {
      widgetNotFound: 'Das Widget {{widgetId}} ist nicht im Dashboard',
      unsupportedWidgetType:
        'Das Widget {{widgetId}} vom Typ {{widgetType}} hat keine Abfrage: nur Diagramme und Pivot-Tabellen haben eine',
    },
    executeQueryNoSisenseContext:
      'Sisense-Kontext für Abfrageausführung nicht gefunden. Um dies zu beheben, wickeln Sie die Komponente mit einem Sisense-Kontextanbieter ein.',
    executeQueryNoDataSource: 'Keine dataSource zum Ausführen der Abfrage bereitgestellt',
    dataOptions: {
      noDimensionsAndMeasures:
        'Weder Dimensionen noch Measures gefunden. Datenoptionen sollten mindestens eine Dimension oder ein Measure enthalten.',
      attributeNotFound: 'Attribut "{{attributeName}}" nicht in den Daten gefunden',
      measureNotFound: 'Measure "{{measureName}}" nicht in den Daten gefunden',
      filterAttributeNotFound: 'Filterattribut "{{attributeName}}" nicht in den Daten gefunden',
      highlightAttributeNotFound:
        'Hervorhebungsattribut "{{attributeName}}" nicht in den Daten gefunden',
    },
    optionsTranslation: {
      invalidStyleOptions: "Ungültige Stiloptionen für '{{chartType}}'-Diagramm",
      invalidInternalDataOptions:
        "Datenoptionen wurden nicht korrekt für '{{chartType}}'-Diagramm konvertiert",
    },
    themeNotFound: 'Design mit oid {{themeOid}} nicht in der verbundenen Sisense-Umgebung gefunden',
    paletteNotFound: "Palette '{{paletteName}}' nicht in der verbundenen Sisense-Umgebung gefunden",
    chartTypeNotSupported: 'Diagrammtyp {{chartType}} wird nicht unterstützt',
    chartInvalidProps: 'Ungültige Diagramm-Props für Diagrammtyp: {{chartType}}',
    unsupportedWidgetType:
      'Props für nicht unterstützten Widget-Typ können nicht extrahiert werden - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Dashboard {{dashboardOid}} konnte nicht abgerufen werden. Bitte stellen Sie sicher, dass das Dashboard existiert und für den aktuellen Benutzer zugänglich ist.',
    sharedFormula: {
      identifierExpected:
        'Geteilte Formel konnte nicht abgerufen werden. Bitte geben Sie oid oder sowohl name als auch datasource an. ' +
        'Bereitgestellte Werte: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Geteilte Formel konnte nicht über oid {{oid}} abgerufen werden',
      failedToFetchByName:
        'Geteilte Formel konnte nicht über name {{name}} und dataSource {{dataSource}} abgerufen werden',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: Widget kann aufgrund unvollständiger Eigenschaft ({{prop}}) nicht in DTO transformiert werden',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Speichern des Widgets vom Typ {{chartType}} wird nicht unterstützt',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Pivot-Widget wird für Methode {{methodName}} nicht unterstützt',
      textWidgetNotSupported:
        'WidgetModelTranslator: Text-Widget wird für Methode {{methodName}} nicht unterstützt',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Nur Tabellen-Widget wird für Methode {{methodName}} unterstützt',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Nur Pivot-Widget wird für Methode {{methodName}} unterstützt',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Nur Text-Widget wird für Methode {{methodName}} unterstützt',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Nur benutzerdefiniertes Widget wird für Methode {{methodName}} unterstützt',
      unsupportedWidgetType: 'Nicht unterstützter Widget-Typ: {{widgetType}}',
      unsupportedFusionWidgetType: 'Nicht unterstützter Fusion-Widget-Typ: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'Filterbeziehung enthält einen Filter {{filterGuid}}, der in den bereitgestellten Filtern nicht gefunden werden konnte',
    invalidFilterType: 'Ungültiger Filtertyp. Erwartet: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Datums-/Zeitebene 'seconds' wird für diese Datenquelle nicht unterstützt",
    missingMenuRoot: 'Initialisierte Menüwurzel fehlt',
    missingModalRoot: 'Initialisierte modale Wurzel fehlt',
    missingDataSource:
      "Der Wert 'dataSource' fehlt. Er muss explizit bereitgestellt werden, oder ein 'defaultDataSource' sollte im Sisense-Kontextanbieter angegeben werden.",
    incorrectOnDataReadyHandler: "'onDataReady'-Handler muss ein gültiges Datenobjekt zurückgeben",
    emptyModel: 'Leeres Modell',
    missingMetadata: 'Metadaten fehlen',
    missingModelTitle: 'Modelltitel fehlt',
    httpClientNotFound: 'HttpClient nicht gefunden.',
    serverSettingsNotLoaded: 'Servereinstellungen konnten nicht geladen werden',
    requiredColumnMissing: 'Eine erforderliche Spalte fehlt. {{hint}}',
    unexpectedChartType: 'Unerwarteter Diagrammtyp: {{chartType}}',
    noRowNumColumn: 'Daten haben keine row num-Spalte: {{columnName}}',
    tickIntervalCalculationFailed:
      'Tick-Intervall konnte nicht berechnet werden. Versuchen Sie, die Datums-/Zeitgranularität anzugeben.',
    polarChartDesignOptionsExpected:
      'Polardiagramm-Designoptionen werden für Polardiagramm erwartet',
    polarChartDesignOptionsNotExpected:
      'Polardiagramm-Designoptionen werden für Nicht-Polardiagramm nicht erwartet',
    indicatorInvalidRelativeSize: 'Ungültige relative Größenoptionen für Indikatordiagramm',
    unsupportedMapType: 'Nicht unterstützter Kartentyp: {{mapType}}',
    mapLoadingFailed: 'Karte konnte nicht geladen werden',
    cascadingFilterOriginalNotFound:
      'Fehler beim Neuzusammenstellen von Kaskadenfiltern. Ursprünglicher Kaskadenfilter nicht gefunden',
    dashboardLoadFailed: 'Dashboard konnte nicht geladen werden. {{error}}',
    widgetLoadFailed: 'Widget konnte nicht geladen werden. {{error}}',
    failedToAddWidget: 'Widget konnte nicht zum Dashboard hinzugefügt werden',
    widgetEmptyResponse: 'Leere Antwort für Widget mit oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Falscher Operator: {{operator}}',
    synchronizedFilterInvalidProps:
      'Der Hook `useSynchronizedFilter` muss mindestens eines von [non-null `filterFromProps`] oder [`createEmptyFilter`-Funktion] verwenden',
    unexpectedCacheValue: 'Unerwarteter Cache-Wert',
    notAMembersFilter: 'Filter ist kein MembersFilter',
    drilldownNoInitialDimension:
      'Initiale Dimension muss angegeben werden, um Drilldown mit benutzerdefinierten Komponenten zu verwenden',
    otherWidgetTypesNotSupported: 'Andere Widget-Typen werden noch nicht unterstützt',
    dataBrowser: {
      dimensionNotFound: 'Dimension mit id {{dimensionId}} nicht gefunden',
      attributeNotFound: 'Attribut mit id {{attributeId}} nicht gefunden',
    },
    addFilterPopover: {
      noDataSources:
        'Keine Datenquellen verfügbar. Versuchen Sie, `dataSource` in Widgets oder `defaultDataSource` auf Dashboard-Ebene zu definieren.',
    },
    tabberInvalidConfiguration: 'Tabber-Widget-Konfiguration ist ungültig',
  },
  notifications: {
    dismiss: 'Benachrichtigung schließen',
    auth: {
      sessionExpiredTitle: 'Sitzung abgelaufen',
      sessionExpiredMessage:
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um fortzufahren.',
      authenticationFailedTitle: 'Authentifizierung fehlgeschlagen',
      authenticationFailedMessage:
        'Die angegebenen Anmeldedaten wurden von der Sisense-Instanz abgelehnt.',
    },
    permission: {
      forbiddenTitle: 'Zugriff verweigert',
      forbiddenMessage: 'Sie haben keine Berechtigung, auf diese Daten zuzugreifen.',
    },
    network: {
      unreachableTitle: 'Verbindungsproblem',
      unreachableMessage: 'Die Sisense-Instanz konnte nicht erreicht werden.',
    },
    server: {
      errorTitle: 'Serverfehler',
      errorMessage:
        'Die Sisense-Instanz hat einen Fehler zurückgegeben. Versuchen Sie es später erneut.',
    },
    general: {
      requestFailedTitle: 'Anfrage fehlgeschlagen',
      requestFailedMessage: 'Eine Anfrage an die Sisense-Instanz ist fehlgeschlagen.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Keine Ergebnisse',
  filters: 'Filter',
  cancel: 'Abbrechen',
  includeAll: 'Alle einschließen',
  formatting: {
    number: {
      abbreviations: {
        thousand: 'Tsd',
        million: 'Mio',
        billion: 'Mrd',
        trillion: 'Bio',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'Alle Elemente',
    equals: 'Gleich {{val}}',
    notEquals: 'Ungleich {{val}}',
    lessThan: 'Weniger als {{val}}',
    lessThanOrEqual: 'Weniger als oder gleich {{val}}',
    greaterThan: 'Größer als {{val}}',
    greaterThanOrEqual: 'Größer als oder gleich {{val}}',
    between: 'Zwischen {{valA}} und {{valB}}',
    notBetween: 'Nicht zwischen {{valA}} und {{valB}}',
    top: 'Top {{valA}} nach {{valB}}',
    bottom: 'Letzte {{valA}} nach {{valB}}',
    is: 'Ist {{val}}',
    isNot: 'Ist nicht {{val}}',
    contains: 'Enthält {{val}}',
    notContains: `Enthält nicht {{val}}`,
    startsWith: 'Beginnt mit {{val}}',
    notStartsWith: `Beginnt nicht mit {{val}}`,
    endsWith: 'Endet mit {{val}}',
    notEndsWith: `Endet nicht mit {{val}}`,
    like: 'Ist wie {{val}}',
    byMeasure: 'Nach Maß',
    by: 'nach',
  },
  dateFilter: {
    last: 'Letzte',
    next: 'Nächste',
    from: 'Von',
    to: 'Bis',
    count: 'Anzahl',
    select: 'Auswählen',
    today: 'Heute',
    days: 'Tage',
    weeks: 'Wochen',
    months: 'Monate',
    quarters: 'Quartale',
    years: 'Jahre',
    earliestDate: 'Frühestes Datum',
    latestDate: 'Spätestes Datum',
    todayOutOfRange: 'Heute liegt außerhalb des verfügbaren Datumsbereichs',
    dateRange: {
      fromTo: '{{from}} bis {{to}}',
      from: 'Von {{val}}',
      to: 'Bis {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Whiskers',
      box: 'Box',
      min: 'Min',
      median: 'Medianwert',
      max: 'Max',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'der Gesamtsumme',
      of: 'von',
    },
  },
  advanced: {
    tooltip: {
      min: 'Untere Grenze',
      max: 'Obere Grenze',
      forecastValue: 'Prognosewert',
      forecast: 'Prognose',
      trend: 'Trend',
      trendLocalValue: 'Lokaler Wert',
      confidenceInterval: 'Konfidenzintervall',
      trendType: 'Typ',
      trendDataKey: 'Trenddaten',
      trendData: {
        min: 'Min',
        max: 'Max',
        median: 'Medianwert',
        average: 'Mittelwert',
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
      setFilter: 'Filter festlegen',
    },
    dateRange: {
      from: 'Von',
      to: 'Bis',
      invertedFrom: 'Muss vor dem Enddatum liegen',
      invertedTo: 'Muss nach dem Startdatum liegen',
    },
    numberRange: {
      minimum: 'Minimum',
      maximum: 'Maximum',
      notSet: 'Nicht festgelegt',
      clear: '{{field}} löschen',
    },
    rank: {
      rankedBy: 'Sortiert nach {{- field}}',
      rankedByLabel: 'Sortiert nach:',
      topBy: 'Top {{valA}} nach:',
      bottomBy: 'Letzte {{valA}} nach:',
      chooseRankedBy:
        'Wählen Sie ein Feld für die Rangfolge unter: Filtereinstellungen › Sortiert nach',
      direction: 'Richtung der Rangfolge',
      count: 'Anzahl der Mitglieder',
    },
    selectedCount: '{{count}} ausgewählt',
    allExceptCount: 'Alle außer {{count}}',
    setupTitle: 'Filter-Widget einrichten',
    setupSubtitle: 'Wählen Sie eine Dimension und konfigurieren Sie, wie der Filter funktioniert',
    emptySetup: 'Filter einrichten',
    conditionUnsupported: 'Bedingung ist für Text-, numerische und Datumsfelder verfügbar',
    dateCondition: {
      onOrBefore: 'Am oder vor',
      onOrAfter: 'Am oder nach',
      includingCurrent: 'aktuelles einschließen',
      includingCurrentLabel: 'Aktuelles einschließen',
      countMin: 'Geben Sie eine ganze Zahl ab 1 ein',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'Diese Bedingung kann hier nicht bearbeitet werden',
    controls: {
      findInList: 'In der Liste suchen',
      enterValue: 'Wert eingeben...',
      noMatches: 'Keine Übereinstimmungen',
      clearSelection: 'Auswahl löschen',
      overflowCount: '+{{count}}',
      select: 'Auswählen',
      selectDateLevel: 'Datumsebene auswählen',
      selectCondition: 'Bedingung auswählen',
      selectConnector: 'UND/ODER auswählen',
      addCondition: '+ Bedingung hinzufügen',
      fillOrRemoveCondition: 'Ausfüllen oder Bedingung entfernen',
      rangeOrderError: 'Der zweite Wert muss größer als der erste sein',
      betweenMin: 'Minimum',
      betweenMax: 'Maximum',
      increaseCount: 'Erhöhen',
      decreaseCount: 'Verringern',
      selectValues: '{{level}} auswählen',
      clear: 'Löschen',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Wertoptionen',
      moreValues_one: 'Noch {{count}} Wert',
      moreValues_few: 'Noch {{count}} Werte',
      moreValues_many: 'Noch {{count}} Werte',
      moreValues_other: 'Noch {{count}} Werte',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Zeitraumoptionen',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'Noch {{count}} Zeitraum',
      moreFrames_few: 'Noch {{count}} Zeiträume',
      moreFrames_many: 'Noch {{count}} Zeiträume',
      moreFrames_other: 'Noch {{count}} Zeiträume',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'Keine Zeiträume verfügbar. Andere Filter verwenden diese Datumsebenen bereits.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Heute',
        yesterday: 'Gestern',
        tomorrow: 'Morgen',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Diese Woche',
          month: 'Dieser Monat',
          quarter: 'Dieses Quartal',
          year: 'Dieses Jahr',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Letzte Woche',
          week_few: 'Letzte {{count}} Wochen',
          week_many: 'Letzte {{count}} Wochen',
          week_other: 'Letzte {{count}} Wochen',
          month_one: 'Letzter Monat',
          month_few: 'Letzte {{count}} Monate',
          month_many: 'Letzte {{count}} Monate',
          month_other: 'Letzte {{count}} Monate',
          quarter_one: 'Letztes Quartal',
          quarter_few: 'Letzte {{count}} Quartale',
          quarter_many: 'Letzte {{count}} Quartale',
          quarter_other: 'Letzte {{count}} Quartale',
          year_one: 'Letztes Jahr',
          year_few: 'Letzte {{count}} Jahre',
          year_many: 'Letzte {{count}} Jahre',
          year_other: 'Letzte {{count}} Jahre',
          day_few: 'Letzte {{count}} Tage',
          day_many: 'Letzte {{count}} Tage',
          day_other: 'Letzte {{count}} Tage',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Nächste Woche',
          week_few: 'Nächste {{count}} Wochen',
          week_many: 'Nächste {{count}} Wochen',
          week_other: 'Nächste {{count}} Wochen',
          month_one: 'Nächster Monat',
          month_few: 'Nächste {{count}} Monate',
          month_many: 'Nächste {{count}} Monate',
          month_other: 'Nächste {{count}} Monate',
          quarter_one: 'Nächstes Quartal',
          quarter_few: 'Nächste {{count}} Quartale',
          quarter_many: 'Nächste {{count}} Quartale',
          quarter_other: 'Nächste {{count}} Quartale',
          year_one: 'Nächstes Jahr',
          year_few: 'Nächste {{count}} Jahre',
          year_many: 'Nächste {{count}} Jahre',
          year_other: 'Nächste {{count}} Jahre',
          day_few: 'Nächste {{count}} Tage',
          day_many: 'Nächste {{count}} Tage',
          day_other: 'Nächste {{count}} Tage',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Diese & letzte Woche',
          month: 'Dieser & letzter Monat',
          quarter: 'Dieses & letztes Quartal',
          year: 'Dieses & letztes Jahr',
        },
        thisAndNext: {
          week: 'Diese & nächste Woche',
          month: 'Dieser & nächster Monat',
          quarter: 'Dieses & nächstes Quartal',
          year: 'Dieses & nächstes Jahr',
        },
      },
    },
    calendar: {
      selectDates: 'Datumsangaben auswählen',
      multipleDaysHint: 'Sie können mehrere Tage auswählen',
      formatError: 'Format {{- format}} einhalten',
      nonexistent: 'Dieses Datum existiert nicht',
      chooseDate: 'Datum auswählen',
      chooseDates: 'Datumsangaben auswählen',
      previousMonth: 'Vorheriger Monat',
      nextMonth: 'Nächster Monat',
      previousYear: 'Vorheriges Jahr',
      nextYear: 'Nächstes Jahr',
      openCalendar: 'Kalender öffnen',
      clearDate: 'Datum löschen',
    },
  },
  unsupportedFilterMessage: 'Nicht unterstützter Filter (auf Datenabfrage angewendet)',
  unsupportedFilter: 'Nicht unterstützter Filter {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Auswahl löschen',
    selectMenuItem: 'Auswählen',
    unselectMenuItem: 'Auswahl aufheben',
  },
  customFilterTileMessage: 'mit benutzerdefiniertem Filter gefiltert',
  filterRelations: {
    and: 'UND',
    or: 'ODER',
    andOrFormulaApplied: 'UND/ODER-Formel angewendet',
  },
  drilldown: {
    drillMenuItem: 'Drillen',
    breadcrumbsAllSuffix: 'Alle',
    breadcrumbsPrev: 'Zurück',
    breadcrumbsNext: 'Weiter',
    popover: {
      members: 'Mitglieder',
      table: 'Tabelle',
      column: 'Spalte',
    },
  },
  widgetHeader: {
    addTitle: 'Titel hinzufügen',
    info: {
      details: 'Widget-Details',
      tooltip: 'Klicken Sie, um vollständige Details anzuzeigen',
    },
    chartTableToggle: {
      switchToTable: 'Zur Tabelle wechseln',
      switchToChart: 'Zum Diagramm wechseln',
    },
    menu: {
      deleteWidget: 'Widget löschen',
      duplicateWidget: 'Widget duplizieren',
      renameWidget: 'Widget umbenennen',
      distributeEqualWidth: 'In dieser Zeile gleichmäßig verteilen',
      download: 'Herunterladen',
      csvFile: 'CSV-Datei',
      excelFile: 'Excel-Datei',
      repeatRowsRecommended: 'Zeilen wiederholen (Empfohlen)',
      mergeRows: 'Zeilen zusammenführen',
    },
  },
  customWidgets: {
    registerPrompt:
      'Unbekannter benutzerdefinierter Widget-Typ: {{customWidgetType}}. Bitte registrieren Sie dieses benutzerdefinierte Widget.',
  },
  narrativeWidget: {
    generate: 'Narrativ generieren',
    regenerate: 'Neu generieren',
    retry: 'Generierung wiederholen',
    disclaimer: 'Inhalte werden von KI unterstützt, daher sind Fehler möglich.',
    updatedAt: 'Aktualisiert {{timestamp}}',
    copy: 'In die Zwischenablage kopieren',
    copied: 'Kopiert',
    creditsUsed: '{{usagePercentage}}% der KI-Credits wurden verbraucht.',
    aiContextHint: 'Für eine bessere Leistung<br/>fügen Sie <strong>KI-Kontext</strong> hinzu',
    noDataTitle: 'Keine Dashboard-Daten verfügbar',
    noDataDescription: 'Sobald Dashboard-Daten verfügbar sind, können Sie ein Narrativ generieren.',
    failedTitle: 'Das Narrativ konnte nicht generiert werden',
    failedDescription:
      'Bitte versuchen Sie es später erneut. Wenn das Problem weiterhin besteht, wenden Sie sich an Ihren Administrator.',
    widgetUnavailable: 'Das Widget ist nicht mehr verfügbar.',
  },
  ai: {
    analyticsChatbot: 'Analytik-Chatbot',
    dataTopics: 'Daten-Themen',
    chatbotDescription:
      'Der Analytik-Chatbot wurde entwickelt, um Ihnen bei der Interaktion mit Ihren Daten in natürlicher Sprache zu helfen.',
    topicSelectPrompt: 'Wählen Sie ein Thema aus, das Sie erkunden möchten:',
    preview: 'Vorschau',
    clearHistoryPrompt: 'Möchten Sie diesen Chat löschen?',
    config: {
      inputPromptText: 'Stellen Sie eine Frage oder geben Sie "/" für Ideen ein',
      welcomeText:
        'Willkommen beim Analytik-Assistenten! Ich kann Ihnen helfen, Ihre Daten zu erkunden und Erkenntnisse daraus zu gewinnen.',
      suggestionsWelcomeText: 'Einige Fragen, die Sie möglicherweise haben:',
    },
    buttons: {
      insights: 'Erkenntnisse',
      correctResponse: 'Korrekte Antwort',
      incorrectResponse: 'Falsche Antwort',
      clearChat: 'Chat löschen',
      refresh: 'Aktualisieren',
      readMore: 'Mehr anzeigen',
      collapse: 'Einklappen',
      yes: 'Ja',
      no: 'Nein',
      seeMore: 'Mehr anzeigen',
      generateNarrative: 'KI-Narrativ generieren',
      hideNarrative: 'KI-Narrativ ausblenden',
    },
    disclaimer: {
      poweredByAi:
        'Inhalte werden von KI unterstützt, daher sind Überraschungen und Fehler möglich.',
      rateRequest: 'Bitte bewerten Sie Antworten, damit wir uns verbessern können!',
    },
    errors: {
      chatUnavailable: 'Chat nicht verfügbar. Bitte versuchen Sie es später erneut.',
      fetchHistory:
        'Etwas ist schiefgelaufen und wir konnten den Chat-Verlauf nicht abrufen. Lassen Sie uns von vorne beginnen!',
      recommendationsNotAvailable:
        'Empfehlungen sind derzeit nicht verfügbar. Versuchen Sie es in ein paar Minuten erneut.',
      insightsNotAvailable: 'Keine Erkenntnisse verfügbar.',
      VectorDBEmptyResponseError:
        'Die KI-Konfiguration ist noch nicht bereit. Bitte warten Sie einige Minuten und versuchen Sie es erneut.',
      LlmBadConfigurationError:
        'Die LLM-Konfiguration ist falsch. Wenden Sie sich an Ihren Administrator, um die LLM-Provider-Konfiguration zu aktualisieren.',
      ChartTypeUnsupportedError: 'Angeforderter Diagrammtyp wird nicht unterstützt.',
      BlockedByLlmContentFiltering:
        'Diese Frage wird von unserer Content-Management-Richtlinie blockiert. Bitte versuchen Sie, eine andere Frage zu stellen.',
      LlmContextLengthExceedsLimitError:
        'Es sieht so aus, als hätten Sie das Nachrichtenlängenlimit erreicht. Bitte löschen Sie diese Unterhaltung.',
      UserPromptExeedsLimitError:
        'Die Eingabe überschreitet das Limit. Formulieren Sie Ihre Frage um und verwenden Sie eine kürzere Eingabe.',
      unexpectedChatResponse:
        'Oh nein, etwas ist schiefgelaufen. Bitte versuchen Sie es später erneut oder stellen Sie eine andere Frage.',
      unexpected: 'Oh nein, etwas ist schiefgelaufen. Bitte versuchen Sie es später erneut.',
      unknownResponse: 'Unbekannter responseType erhalten, rohe Antwort=',
      invalidInput: 'Ungültige Eingabe',
      noAvailableDataTopics:
        'Keines der bereitgestellten Datenmodelle oder Perspektiven ist verfügbar',
      failedToFetchCreditBalance: 'Kreditguthaben konnte nicht abgerufen werden',
    },
    quota: {
      exceededErrorTitle: 'KI-Antworten sind derzeit nicht verfügbar.',
      exceededErrorDescription:
        'Sie haben Ihr monatliches Unternehmens-KI-Kontingent erreicht. Das Kontingent wird automatisch erneuert, wenn Ihr nächster monatlicher Nutzungszyklus beginnt.',
      warningDescription:
        'Sie haben {{usagePercentage}}% Ihres monatlichen Unternehmens-KI-Kontingents verbraucht.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Jahre in {{columnName}}',
      quarters: 'Quartale in {{columnName}}',
      months: 'Monate in {{columnName}}',
      weeks: 'Wochen in {{columnName}}',
      days: 'Tage in {{columnName}}',
      hours: 'Stunden in {{columnName}}',
      minutes: 'Minuten in {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Anwenden',
      cancel: 'Abbrechen',
      selectAll: 'Alle auswählen',
      clearAll: 'Alle löschen',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Nicht alle Werte werden angezeigt. Scrollen Sie in der Liste nach unten, um die verbleibenden Werte zu laden. Sie können auch die Bedingung "Ist nicht" unten verwenden, um bestimmte Werte auszuschließen.',
    },
    labels: {
      includeAll: 'Alle einschließen (kein Filter angewendet)',
      allowMultiSelection: 'Mehrfachauswahl für Listen zulassen',
      from: 'Von',
      to: 'Bis',
      includeCurrent: 'Aktuelles einschließen',
      rankedBy: 'Sortiert nach',
      selectField: 'Feld auswählen',
    },
    placeholders: {
      selectFromList: 'Aus Liste auswählen',
      enterEntry: 'Geben Sie Ihren Eintrag ein...',
      enterValue: 'Wert eingeben...',
      select: 'Auswählen',
    },
    conditions: {
      exclude: 'Ist nicht',
      contains: 'Enthält',
      notContain: 'Enthält nicht',
      startsWith: 'Beginnt mit',
      notStartsWith: 'Beginnt nicht mit',
      endsWith: 'Endet mit',
      notEndsWith: 'Endet nicht mit',
      equals: 'Gleich',
      notEquals: 'Ungleich',
      isEmpty: 'Ist leer',
      isNotEmpty: 'Ist nicht leer',
      lessThan: 'Kleiner als',
      lessThanOrEqual: 'Gleich oder kleiner als',
      greaterThan: 'Größer als',
      greaterThanOrEqual: 'Gleich oder größer als',
      isWithin: 'Ist innerhalb',
      between: 'Zwischen',
      top: 'Top',
      bottom: 'Letzte',
    },
    validationErrors: {
      invalidNumber: 'Nur Zahlen',
      invalidNumericRange: '"Bis" muss größer als "Von" sein',
    },
    datetimeLevels: {
      year: 'Jahr',
      year_one: 'Jahr',
      year_few: 'Jahre',
      year_many: 'Jahre',
      year_other: 'Jahre',
      quarter: 'Quartal',
      quarter_one: 'Quartal',
      quarter_few: 'Quartale',
      quarter_many: 'Quartale',
      quarter_other: 'Quartale',
      month: 'Monat',
      month_one: 'Monat',
      month_few: 'Monate',
      month_many: 'Monate',
      month_other: 'Monate',
      week: 'Woche',
      week_one: 'Woche',
      week_few: 'Wochen',
      week_many: 'Wochen',
      week_other: 'Wochen',
      day: 'Tag',
      day_one: 'Tag',
      day_few: 'Tage',
      day_many: 'Tage',
      day_other: 'Tage',
      aggrigatedHour: 'Stunde (aggregiert)',
      aggrigatedMinutesRoundTo15: '15 Min (aggregiert)',
    },
    relativeTypes: {
      last: 'Letzte',
      this: 'Dieses',
      next: 'Nächste',
    },
    datetimePositions: {
      before: 'Vor',
      after: 'Nach',
    },
  },
  dataBrowser: {
    addFilter: 'Filter hinzufügen',
    selectField: 'Feld auswählen',
    configureFilter: 'Filter konfigurieren',
    noResults: 'Keine Ergebnisse',
    searchPlaceholder: 'Suchen',
    more: 'Mehr...',
    filter: 'Filter',
    addMeasure: 'Maß hinzufügen',
    formula: 'Formel',
  },
  pivotTable: {
    grandTotal: 'Gesamtsumme',
    subTotal: '{{value}} Gesamt',
    limits: {
      baseNote:
        'Summen können sich auf die vollständigen Daten beziehen, wenn sie vom Dashboard-Besitzer festgelegt wurden. Falls verfügbar, können Sie Filter verwenden, um weniger Zeilen und Spalten anzuzeigen.',
      rowsLimit: 'Die Pivot-Tabelle ist auf {{recordsCount}} Datensätze begrenzt',
      columnsLimit: 'Die Pivot-Tabelle ist auf {{columnsCount}} Spalten begrenzt',
      columnsAndRowsLimit:
        'Die Pivot-Tabelle ist auf {{recordsCount}} Datensätze und {{columnsCount}} Spalten begrenzt',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Rückgängig',
      redo: 'Wiederholen',
      cancel: 'Abbrechen',
      apply: 'Anwenden',
      editLayout: 'Layout bearbeiten',
      viewMode: 'Zum Ansichtsmodus wechseln',
      showFilters: 'Filter anzeigen',
      hideFilters: 'Filter ausblenden',
      columns: 'Spalten',
      column: 'Spalte',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Springen zu',
    jumpableTooltip: 'Dieses Widget ist springbar',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Erster Monat',
      lastMonth: 'Letzter Monat',
      previousMonth: 'Vorheriger Monat',
      nextMonth: 'Nächster Monat',
      previousGroup: 'Vorherige Gruppe',
      nextGroup: 'Nächste Gruppe',
    },
  },
  filterTile: {
    menu: {
      lock: 'Sperren',
      unlock: 'Entsperren',
      lockGroup: 'Gruppe sperren',
      unlockGroup: 'Gruppe entsperren',
    },
    toggleSwitch: 'Filter aktivieren/deaktivieren',
    linkedToWidget: {
      label: 'Mit Filter-Widget verknüpft',
      tooltip:
        'Dieser Filter kann nicht über das Filterfenster bearbeitet werden. Ändern Sie die Werte direkt im Dashboard.',
      infoAriaLabel: 'Info zur Verknüpfung mit dem Filter-Widget',
    },
    convertToWidget: {
      menuItem: 'Zum Dashboard hinzufügen',
      dialog: {
        title: 'Zum Dashboard hinzufügen',
        confirm: 'Hinzufügen',
        question: 'Möchten Sie ihn trotzdem hinzufügen?',
        stem: 'Ein Filter-Widget mit denselben Einstellungen kann nicht konfiguriert werden. Beim Hinzufügen dieses Filters zum Dashboard geschieht Folgendes:',
        single: {
          unlock:
            'Ein Filter-Widget mit denselben Einstellungen kann nicht konfiguriert werden. Beim Hinzufügen dieses Filters zum Dashboard wird er entsperrt.',
          makeRegular:
            'Ein Filter-Widget mit denselben Einstellungen kann nicht konfiguriert werden. Beim Hinzufügen dieses Filters zum Dashboard wird er in einen regulären Filter umgewandelt.',
          includeAll:
            'Ein Filter-Widget mit denselben Einstellungen kann nicht konfiguriert werden. Beim Hinzufügen dieses Filters zum Dashboard wird er in einen Filter „Alle einschließen“ umgewandelt.',
        },
        changes: {
          unlock: 'Er wird entsperrt',
          makeRegular: 'Er wird in einen regulären Filter umgewandelt',
          includeAll: 'Er wird in einen Filter „Alle einschließen“ umgewandelt',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Indikatordiagramm',
    },
    visualization: {
      label: 'Datenvisualisierung',
    },
    pivotTable: {
      label: 'Pivot-Tabelle',
    },
    table: {
      label: 'Datentabelle',
      totalRows: 'Gesamt: {{formattedCount}} Zeilen',
      rowsRange: 'Zeilen {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Dieses Sankey-Diagramm hat {{stageCount}} Stufen; mehr als {{softLimit}} führt oft zu einem unlesbaren Diagramm. Reduzieren Sie die Kategoriespalten oder verschärfen Sie die Filter.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'ggü. Vorjahr',
      vsPriorQuarter: 'ggü. Vorquartal',
      vsPriorMonth: 'ggü. Vormonat',
      vsPriorWeek: 'ggü. Vorwoche',
      vsPriorDay: 'ggü. Vortag',
      vsPriorPeriod: 'ggü. Vorperiode',
      vsBaseline: 'ggü. {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} des Ziels ({{goalValue}})',
      toGo: 'noch {{value}}',
    },
    percentFormat: '{{sign}}{{value}}\u00A0%',
  },
  loadingOverlay: {
    label: 'Inhalt wird geladen',
  },
  queryDefinition: {
    showMorePills: '{{count}} weitere anzeigen',
    showLess: 'Weniger anzeigen',
    connectorBy: 'nach',
    connectorWhere: 'wo',
    tooltipType: 'Typ',
    tooltipColumn: 'Spalte',
    tooltipFormula: 'Formel',
    filterPill: {
      customFilter: 'benutzerdefinierter Filter',
      empty: 'leer',
      notEmpty: 'nicht leer',
      not: 'nicht {{value}}',
      and: 'und',
      or: 'oder',
      moreValues: '{{values}} +{{count}} weitere',
      range: '{{from}} bis {{to}}',
      fromToLatest: '{{from}} bis spätestes Datum',
      earliestTo: 'frühestes Datum bis {{to}}',
      dependentOn: 'abhängig von {{parents}}',
      dependentFilter: 'abhängiger Filter',
      text: {
        contains: 'enthält {{value}}',
        startsWith: 'beginnt mit {{value}}',
        endsWith: 'endet mit {{value}}',
        doesntEqual: 'ungleich {{value}}',
        doesntStartWith: 'beginnt nicht mit {{value}}',
        doesntContain: 'enthält nicht {{value}}',
        doesntEndWith: 'endet nicht mit {{value}}',
        like: 'wie {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Letzte {{count}}',
        by: '{{rank}} nach {{measure}}',
      },
      relative: {
        last: 'letzte {{count}} {{unit}}',
        next: 'nächste {{count}} {{unit}}',
        lastTo: 'letzte {{count}} {{unit}} bis {{date}}',
        nextFrom: 'nächste {{count}} {{unit}} ab {{date}}',
        includingCurrent: '{{period}} einschließlich des aktuellen',
        withOffset: '{{period}}, Versatz {{offset}}',
        today: 'heute',
        thisWeek: 'diese Woche',
        thisMonth: 'dieser Monat',
        thisQuarter: 'dieses Quartal',
        thisYear: 'dieses Jahr',
      },
      units: {
        year_one: 'Jahr',
        year_few: 'Jahre',
        year_many: 'Jahre',
        year_other: 'Jahre',
        quarter_one: 'Quartal',
        quarter_few: 'Quartale',
        quarter_many: 'Quartale',
        quarter_other: 'Quartale',
        month_one: 'Monat',
        month_few: 'Monate',
        month_many: 'Monate',
        month_other: 'Monate',
        week_one: 'Woche',
        week_few: 'Wochen',
        week_many: 'Wochen',
        week_other: 'Wochen',
        day_one: 'Tag',
        day_few: 'Tage',
        day_many: 'Tage',
        day_other: 'Tage',
        hour_one: 'Stunde',
        hour_few: 'Stunden',
        hour_many: 'Stunden',
        hour_other: 'Stunden',
        minute_one: 'Minute',
        minute_few: 'Minuten',
        minute_many: 'Minuten',
        minute_other: 'Minuten',
      },
    },
  },
  measures: {
    countShort: 'Anz. {{level}}',
    countDistinct: 'Anzahl eindeutige',
    count: 'Anzahl alle',
    average: 'Mittelwert',
    sum: 'Summe',
    min: 'Min',
    max: 'Max',
    stdev: 'Standardabweichung',
    median: 'Medianwert',
    variance: 'Varianz',
  },
  measuresAgg: {
    countDistinct: '# eindeutige',
    count: 'Anzahl von',
    sum: 'Gesamt',
    average: 'Mittelwert',
    min: 'Min',
    max: 'Max',
    median: 'Median von',
    variance: 'Varianz von',
    stdev: 'Standardabweichung von',
  },
  formulaEditor: {
    common: {
      cancel: 'Abbrechen',
      close: 'Schließen',
      back: 'Zurück',
      save: 'Speichern',
      saving: 'Wird gespeichert…',
      next: 'Weiter',
      ok: 'OK',
      apply: 'Anwenden',
      delete: 'Löschen',
      edit: 'Bearbeiten',
      expand: 'Aufklappen',
      collapse: 'Einklappen',
      duplicate: 'Duplizieren',
      manage: 'Verwalten',
      tryAgain: 'Erneut versuchen',
      showMore: 'Mehr anzeigen',
      showLess: 'Weniger anzeigen',
      notSet: 'Nicht festgelegt',
      noDescription: 'Keine Beschreibung',
      untitled: 'Unbenannt',
      customFormula: 'Benutzerdefinierte Formel',
    },
    editor: {
      levels: {
        formula: 'Formel',
        editFormula: 'Formel bearbeiten',
        editDetails: 'Details bearbeiten',
        details: 'Details',
        setup: 'Einrichtung',
        createFormula: 'Formel erstellen',
        createNewFormula: 'Neue Formel erstellen',
        yourFormula: 'Ihre Formel',
        newFormula: 'Neue Formel',
        saveAsShared: 'Als geteilte Formel speichern',
        rankBy: 'Sortieren nach',
        filter: 'Filter für {{name}}',
      },
      titleBar: {
        backTo: 'Zurück zu {{name}}',
        backToFormula: 'Zurück zur Formel',
        backToYourFormula: 'Zurück zu Ihrer Formel',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'Die Zwischenebenen',
        showFolded: 'Zwischenebenen anzeigen',
      },
      errors: {
        saveFailed: 'Die Formel konnte nicht gespeichert werden.',
        duplicateFailed: 'Die Formel konnte nicht dupliziert werden.',
        nameTaken: 'Eine Formel mit dem Namen „{{name}}“ ist bereits vorhanden.',
      },
      placeholder: {
        measure: 'Beginnen Sie mit der Eingabe Ihres Ausdrucks...',
        calculatedDimension: 'z. B. {{example}}',
      },
      loading: 'Formeleditor wird geladen',
      resizePreview: 'Größe der Ergebnisvorschau ändern',
    },
    formulaCard: {
      toolbar: {
        title: 'Formel',
        undo: 'Rückgängig (Ctrl+Z)',
        redo: 'Wiederholen (Ctrl+Y)',
        format: 'Formel formatieren (Shift+Alt+F)',
      },
      status: {
        valid: 'Gültig',
        empty: 'Leere Formel',
        errorCount_one: '{{count}} Fehler',
        errorCount_few: '{{count}} Fehler',
        errorCount_many: '{{count}} Fehler',
        errorCount_other: '{{count}} Fehler',
        errorWithMore_one: '{{message}} (+{{count}} weiterer)',
        errorWithMore_few: '{{message}} (+{{count}} weitere)',
        errorWithMore_many: '{{message}} (+{{count}} weitere)',
        errorWithMore_other: '{{message}} (+{{count}} weitere)',
        invalidFormula: 'Ungültige Formel.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Funktionen',
        columns: 'Spalten',
        sharedFormulas: 'Geteilte Formeln',
        sharedFormulasCompact: 'Formeln',
      },
      functions: {
        search: 'Funktionen suchen',
        noMatch: 'Keine Funktion entspricht <query></query>',
        noMatchHint: 'Durchsucht werden der Name der Funktion, ihr Schlüsselwort und ihre Gruppe.',
      },
      columns: {
        search: 'Spalten suchen',
        noMatch: 'Keine Spalten gefunden',
        aggregationsFor: 'Aggregationen für {{table}} {{column}}',
      },
      shared: {
        search: 'Geteilte Formeln suchen',
        none: 'Noch keine geteilten Formeln.',
        noMatch: 'Keine geteilte Formel entspricht <query></query>',
        editing: 'Wird bearbeitet',
        manageFormula: '{{name}} verwalten',
      },
    },
    functionCard: {
      previousForm: 'Vorherige Variante',
      nextForm: 'Nächste Variante',
      formOf: '{{current}} von {{total}}',
      example: 'Beispiel',
      valueKind: {
        number: 'Zahl',
        boolean: 'wahr oder falsch',
      },
    },
    preview: {
      title: 'Ergebnisvorschau',
      placeholder: 'Geben Sie eine Formel ein, um ihr Ergebnis zu sehen',
      queryError: 'Die Formel konnte nicht ausgeführt werden (prüfen Sie die Datenverbindung)',
      noValues: 'Die Formel liefert keine Werte',
      valueCount_one: '{{count}} Wert',
      valueCount_few: '{{count}} Werte',
      valueCount_many: '{{count}} Werte',
      valueCount_other: '{{count}} Werte',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} von {{total}}',
      previousPage: 'Vorherige Seite',
      nextPage: 'Nächste Seite',
    },
    ai: {
      prompt: {
        label: 'Beschreiben Sie die Formel, die die KI generieren soll',
        placeholder: 'Beschreiben Sie, was Sie berechnen möchten…',
        generate: 'Generieren',
        generating: 'Wird generiert…',
        generatingFrom: 'Wird aus „{{prompt}}“ generiert…',
        stop: 'Stoppen',
      },
      suggestion: {
        title: 'KI-Vorschlag',
        notInserted: 'Noch nicht eingefügt · schreibgeschützt',
        accept: 'Akzeptieren',
        reject: 'Ablehnen',
        rejectHint: 'Ablehnen — die Formel wie vor der Eingabe wiederherstellen',
      },
      explain: {
        button: 'Erklären',
        hint: 'Die aktuelle Formel erklären',
        hintEmpty: 'Schreiben Sie eine Formel, um sie erklären zu lassen',
        title: 'So funktioniert diese Formel',
        busy: 'Wird erklärt…',
        close: 'Erklärung schließen',
      },
      errors: {
        requestFailed: 'Die KI-Anfrage ist fehlgeschlagen.',
        notConnected: 'Keine Verbindung zu einer Sisense-Instanz.',
        quotaExhausted: 'Das KI-Nutzungskontingent für diese Instanz ist aufgebraucht.',
        serviceStatus: 'Der KI-Dienst hat den Status "{{status}}" zurückgegeben.',
        emptyResponse: 'Der KI-Dienst hat eine leere Antwort zurückgegeben.',
      },
    },
    engine: {
      completions: 'Vervollständigungen',
      selectionDeleted: 'Auswahl gelöscht',
    },
    token: {
      name: {
        label: 'Dieses Token umbenennen',
        hint: 'Der Name, unter dem dieses Token angezeigt wird. Worauf es verweist, ändert sich nie.',
      },
      rename: 'Umbenennen',
      detach: 'Entkoppeln',
      table: 'Tabelle',
      column: 'Spalte',
      aggregation: {
        label: 'Aggregation',
        hint: 'Wie dieses Token die Spalte auswertet. Eine Änderung wirkt sich nicht auf die Formel aus.',
      },
      filter: {
        label: 'Filter',
        add: 'Filter hinzufügen',
        edit: 'Filter bearbeiten',
        remove: 'Filter entfernen',
      },
    },
    columns: {
      ungroupedTable: 'Spalten',
      aggregationGroup: {
        continuous: 'Kontinuierlich',
        aggregated: 'Aggregiert',
      },
      aggregation: {
        allItems: 'Alle Elemente',
        sum: 'Summe',
        countAll: 'Anzahl alle',
        countUnique: 'Anzahl eindeutige',
        min: 'Min',
        max: 'Max',
        average: 'Mittelwert',
        median: 'Medianwert',
        variance: 'Varianz',
        standardDeviation: 'Standardabweichung',
        years: 'Jahre',
        quarters: 'Quartale',
        months: 'Monate',
        weeks: 'Wochen',
        days: 'Tage',
        countOfYears: 'Anzahl Jahre',
        countOfQuarters: 'Anzahl Quartale',
        countOfMonths: 'Anzahl Monate',
        countOfWeeks: 'Anzahl Wochen',
        countOfDays: 'Anzahl Tage',
        time: 'Zeit',
        everyMinute: 'Jede Minute',
        roundTo15Min: 'Auf 15 Min. runden',
        roundTo30Min: 'Auf 30 Min. runden',
        hours: 'Stunden',
      },
    },
    filter: {
      scope:
        'Filtert nur, was <name>{{name}}</name> in dieser Formel liest; der Rest der Formel wird nicht gefiltert.',
      waitingForRanking: 'Anwenden wartet, bis Sie festlegen, wonach {{name}} sortiert wird.',
      appliesToTokenOnly: 'Gilt nur für dieses Token',
      rankedBy: {
        editFormula: 'Formel für die Rangfolge bearbeiten',
        byFormula: 'Sortiert {{name}} nach der Formel oben — ein ausgewähltes Feld ersetzt sie',
        byField:
          'Sortiert {{name}} nach dem ausgewählten Feld — Mehr… für eine andere Aggregation, fx für eine Formel',
      },
    },
    validation: {
      unclosedBracket: 'Nicht geschlossene eckige Klammer',
      unmatchedBracket: '"]" ohne öffnende eckige Klammer',
      unmatchedParenthesis: '")" ohne öffnende runde Klammer',
      unclosedParenthesis: 'Nicht geschlossene runde Klammer',
      unknownFunction: 'Unbekannte Funktion "{{name}}"',
      notInMeasure: '{{name}} ist in einem Maß nicht verfügbar',
      notInCalculatedDimension: '{{name}} ist in einer berechneten Dimension nicht verfügbar',
      unknownColumn: 'Unbekannte Spalte [{{name}}]',
      bareColumn: '{{name}} ist eine Spalte. Schreiben Sie sie als [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Name',
        formula: 'Formel',
        description: 'Beschreibung',
        aiContext: 'KI-Kontext',
        optional: '(optional)',
      },
      save: {
        namePlaceholder: 'z. B. Umsatzwachstum ggü. Vorjahr',
        descriptionPlaceholder:
          'Beschreiben Sie, was diese Formel berechnet und wann sie verwendet werden sollte…',
        aiContextPlaceholder:
          'Erklären Sie KI-Funktionen, was diese Formel bedeutet, welche Einschränkungen sie hat und wann sie vorzuziehen ist…',
        nameRequired: 'Ein Name ist erforderlich.',
        nameTooShort_one: 'Verwenden Sie mindestens {{count}} Zeichen.',
        nameTooShort_few: 'Verwenden Sie mindestens {{count}} Zeichen.',
        nameTooShort_many: 'Verwenden Sie mindestens {{count}} Zeichen.',
        nameTooShort_other: 'Verwenden Sie mindestens {{count}} Zeichen.',
        nameTooLong_one: 'Verwenden Sie höchstens {{count}} Zeichen.',
        nameTooLong_few: 'Verwenden Sie höchstens {{count}} Zeichen.',
        nameTooLong_many: 'Verwenden Sie höchstens {{count}} Zeichen.',
        nameTooLong_other: 'Verwenden Sie höchstens {{count}} Zeichen.',
        nameTaken: 'Eine Formel mit dem Namen „{{name}}“ ist in {{dataSource}} bereits vorhanden.',
        charactersLeft_one: 'Noch {{count}} Zeichen übrig',
        charactersLeft_few: 'Noch {{count}} Zeichen übrig',
        charactersLeft_many: 'Noch {{count}} Zeichen übrig',
        charactersLeft_other: 'Noch {{count}} Zeichen übrig',
        charactersOver_one: '{{count}} Zeichen zu viel',
        charactersOver_few: '{{count}} Zeichen zu viel',
        charactersOver_many: '{{count}} Zeichen zu viel',
        charactersOver_other: '{{count}} Zeichen zu viel',
      },
      setup: {
        type: 'Typ',
        measure: 'Maß',
        measureLine: 'Über viele Zeilen berechnet — eine Summe, ein Mittelwert, eine Anzahl.',
        calculatedDimension: 'Berechnete Dimension',
        calculatedDimensionLine: 'Für jede Zeile berechnet — ein Wert zum Gruppieren oder Filtern.',
        example: 'Beispiel',
        dataSource: 'Datenquelle',
        searchPlaceholder: 'Datenquellen suchen',
        dataSources: 'Datenquellen',
        loading: 'Datenquellen werden geladen',
        loadFailed: 'Die Datenquellen konnten nicht geladen werden.',
        noDataSources:
          'Es gibt keine Datenquelle, auf der Sie eine Formel erstellen können. Bitten Sie einen Administrator, eine für Sie freizugeben.',
        noMatch: 'Keine Datenquellen entsprechen „{{query}}“.',
        live: 'Live',
      },
      manage: {
        label: '{{name}} verwalten',
        editFormula: 'Geteilte Formel bearbeiten',
        details: 'Details',
        editDetails: 'Details bearbeiten',
        deleteFormula: 'Formel löschen',
        duplicating: 'Wird dupliziert…',
      },
      modified: {
        on: 'Geändert am {{date}}',
      },
      usedIn: {
        title: 'Verwendet in',
        titleWithTotal: 'Verwendet in ({{total}})',
        dashboard: 'Dashboard',
        widget: 'Widget',
        sharedFormula: 'Geteilte Formel',
        alert: 'Warnung',
        open: '{{name}} in einem neuen Tab öffnen',
        loading: 'Verweise werden geladen',
        loadFailed: 'Die Verweise auf diese Formel konnten nicht geladen werden.',
        notUsed: 'Noch nicht verwendet.',
        showAll: 'Alle {{total}} anzeigen',
      },
      delete: {
        title: 'Geteilte Formel löschen',
        checking: 'Verwendung wird geprüft…',
        body: '<name></name> wird aus der Bibliothek entfernt. Dies kann nicht rückgängig gemacht werden.',
        notUsed:
          'Wird von keinem Dashboard, keinem Widget, keiner Warnung und keiner anderen geteilten Formel verwendet.',
        usageUnknown:
          'Die Verwendung konnte nicht geprüft werden. Jede Stelle, an der die Formel verwendet wird, behält eine Kopie ihrer aktuellen Definition.',
        deleting: 'Wird gelöscht…',
        failed: 'Die Formel konnte nicht gelöscht werden. Versuchen Sie es erneut.',
      },
      duplicate: {
        copyName: 'Kopie von {{name}}',
        copyNameNumbered: 'Kopie von {{name}} ({{number}})',
      },
      off: {
        message:
          'Geteilte Formeln sind deaktiviert. Bitten Sie Ihren Sisense-Administrator, sie zu aktivieren.',
      },
      errors: {
        noConnection:
          'Geteilte Formeln benötigen eine Verbindung zu einer Sisense-Instanz und eine Datenquelle.',
        turnedOff: 'Geteilte Formeln sind auf dieser Sisense-Instanz deaktiviert.',
      },
    },
    usage: {
      dashboards_one: '{{count}} Dashboard',
      dashboards_few: '{{count}} Dashboards',
      dashboards_many: '{{count}} Dashboards',
      dashboards_other: '{{count}} Dashboards',
      widgets_one: '{{count}} Widget',
      widgets_few: '{{count}} Widgets',
      widgets_many: '{{count}} Widgets',
      widgets_other: '{{count}} Widgets',
      formulas_one: '{{count}} anderen geteilten Formel',
      formulas_few: '{{count}} anderen geteilten Formeln',
      formulas_many: '{{count}} anderen geteilten Formeln',
      formulas_other: '{{count}} anderen geteilten Formeln',
      alerts_one: '{{count}} Warnung',
      alerts_few: '{{count}} Warnungen',
      alerts_many: '{{count}} Warnungen',
      alerts_other: '{{count}} Warnungen',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} und {{item}}',
      usedInKeepsCopy:
        'Die Formel wird in {{groups}} verwendet. Jedes dieser Elemente behält eine Kopie ihrer aktuellen Definition und erhält keine Aktualisierungen mehr von dieser Formel.',
      reach_one: 'Änderungen gelten für {{count}} Stelle, an der die Formel verwendet wird',
      reach_few: 'Änderungen gelten für alle {{count}} Stellen, an denen die Formel verwendet wird',
      reach_many:
        'Änderungen gelten für alle {{count}} Stellen, an denen die Formel verwendet wird',
      reach_other:
        'Änderungen gelten für alle {{count}} Stellen, an denen die Formel verwendet wird',
      reachUnknown: 'Änderungen gelten überall, wo die Formel verwendet wird',
    },
  },
};

export default [
  {
    language: 'de-DE',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
