/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Italian language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'Il contesto Sisense non è inizializzato',
    restApiNotReady: "L'API REST non è inizializzata",
    componentRenderError: 'Impossibile renderizzare il componente',
    sisenseContextNoAuthentication: 'Il metodo di autenticazione non è specificato',
    pivotQueryHttpNotSupported:
      'Questa versione di Sisense non può caricare i dati della tabella pivot tramite HTTP',
    sisenseClient: {
      disposed: 'Il client Sisense è chiuso',
      incompatible:
        'Il client Sisense è stato creato con Compose SDK {{clientVersion}}, ma il provider usa {{version}}',
      urlMismatch:
        "La proprietà url ({{- url}}) non corrisponde all'URL del client Sisense ({{- clientUrl}})",
    },
    chartNoSisenseContext:
      'Contesto Sisense per il grafico non trovato. Per risolvere, avvolgere il componente con un provider di contesto Sisense o fornire un set di dati esistente tramite props.',
    widgetByIdNoSisenseContext:
      'Contesto Sisense per il widget della dashboard non trovato. Per risolvere, avvolgere il componente con un provider di contesto Sisense.',
    widgetByIdInvalidIdentifier:
      'Impossibile recuperare il widget {{widgetOid}} dalla dashboard {{dashboardOid}}. ' +
      'Assicurarsi che il widget della dashboard esista e sia accessibile.',
    dashboardWidgetsInvalidIdentifiers:
      'Impossibile recuperare i widget della dashboard {{dashboardOid}}. ' +
      'Assicurarsi che la dashboard esista e sia accessibile.',
    dashboardWidgetQuery: {
      widgetNotFound: 'Il widget {{widgetId}} non è nella dashboard',
      unsupportedWidgetType:
        'Il widget {{widgetId}} di tipo {{widgetType}} non ha una query: solo i grafici e le tabelle pivot ne hanno una',
    },
    executeQueryNoSisenseContext:
      "Contesto Sisense per l'esecuzione della query non trovato. Per risolvere, avvolgere il componente con un provider di contesto Sisense.",
    executeQueryNoDataSource: 'Nessuna dataSource fornita per eseguire la query',
    dataOptions: {
      noDimensionsAndMeasures:
        'Nessuna dimensione o misura trovata. Le opzioni dei dati devono avere almeno una dimensione o misura.',
      attributeNotFound: 'L\'attributo "{{attributeName}}" non è stato trovato nei dati',
      measureNotFound: 'La misura "{{measureName}}" non è stata trovata nei dati',
      filterAttributeNotFound:
        'L\'attributo del filtro "{{attributeName}}" non è stato trovato nei dati',
      highlightAttributeNotFound:
        'L\'attributo di evidenziazione "{{attributeName}}" non è stato trovato nei dati',
    },
    optionsTranslation: {
      invalidStyleOptions: "Opzioni di stile non valide per il grafico '{{chartType}}'",
      invalidInternalDataOptions:
        "Le opzioni dei dati non sono state convertite correttamente per il grafico '{{chartType}}'",
    },
    themeNotFound: "Tema con oid {{themeOid}} non trovato nell'ambiente Sisense connesso",
    paletteNotFound: "Palette '{{paletteName}}' non trovata nell'ambiente Sisense connesso",
    chartTypeNotSupported: 'Tipo di grafico {{chartType}} non supportato',
    tableNoColumns: "Le opzioni dati della tabella devono contenere un array 'columns'",
    unsupportedWidgetType:
      'Impossibile estrarre le props per il tipo di widget non supportato - {{widgetType}}',
    dashboardInvalidIdentifier:
      "Impossibile recuperare la dashboard {{dashboardOid}}. Assicurarsi che la dashboard esista e sia accessibile all'utente corrente.",
    sharedFormula: {
      identifierExpected:
        'Impossibile recuperare la formula condivisa. Fornire oid o sia name che datasource. ' +
        'Valori forniti: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Impossibile recuperare la formula condivisa per oid {{oid}}',
      failedToFetchByName:
        'Impossibile recuperare la formula condivisa per name {{name}} e dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: Il widget non può essere trasformato in DTO a causa di una proprietà incompleta ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Il salvataggio del widget di tipo {{chartType}} non è supportato',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: Il widget Pivot non è supportato per il metodo {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: Il widget di testo non è supportato per il metodo {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Solo il widget tabella è supportato per il metodo {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Solo il widget Pivot è supportato per il metodo {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Solo il widget di testo è supportato per il metodo {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Solo il widget personalizzato è supportato per il metodo {{methodName}}',
      unsupportedWidgetType: 'Tipo di widget non supportato: {{widgetType}}',
      unsupportedFusionWidgetType: 'Tipo di widget Fusion non supportato: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'La relazione dei filtri contiene un filtro {{filterGuid}} che non è stato trovato nei filtri forniti',
    invalidFilterType: 'Tipo di filtro non valido. Previsto: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Il livello data/ora 'seconds' non è supportato per questa origine dati",
    missingMenuRoot: 'Radice del menu inizializzata mancante',
    missingModalRoot: 'Radice modale inizializzata mancante',
    missingDataSource:
      "Il valore 'dataSource' è mancante. Deve essere fornito esplicitamente o un 'defaultDataSource' deve essere specificato nel provider di contesto Sisense.",
    incorrectOnDataReadyHandler: "Il gestore 'onDataReady' deve restituire un oggetto dati valido",
    emptyModel: 'Modello vuoto',
    missingMetadata: 'Metadati mancanti',
    missingModelTitle: 'Titolo del modello mancante',
    httpClientNotFound: 'HttpClient non trovato.',
    serverSettingsNotLoaded: 'Impossibile caricare le impostazioni del server',
    requiredColumnMissing: 'Una colonna richiesta è mancante. {{hint}}',
    unexpectedChartType: 'Tipo di grafico imprevisto: {{chartType}}',
    noRowNumColumn: 'I dati non hanno la colonna row num: {{columnName}}',
    tickIntervalCalculationFailed:
      "Impossibile calcolare l'intervallo dei tick. Provare a specificare la granularità data/ora.",
    polarChartDesignOptionsExpected:
      'Opzioni di design del grafico polare previste per il grafico polare',
    polarChartDesignOptionsNotExpected:
      'Opzioni di design del grafico polare non previste per grafico non polare',
    indicatorInvalidRelativeSize:
      'Opzioni di dimensione relativa non valide per il grafico indicatore',
    unsupportedMapType: 'Tipo di mappa non supportato: {{mapType}}',
    mapLoadingFailed: 'Errore nel caricamento della mappa',
    cascadingFilterOriginalNotFound:
      'Errore nel riassemblaggio dei filtri a cascata. Filtro a cascata originale non trovato',
    dashboardLoadFailed: 'Errore nel caricamento della dashboard. {{error}}',
    widgetLoadFailed: 'Errore nel caricamento del widget. {{error}}',
    failedToAddWidget: "Errore nell'aggiunta del widget alla dashboard",
    widgetEmptyResponse: 'Risposta vuota per il widget con oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Operatore errato: {{operator}}',
    synchronizedFilterInvalidProps:
      "L'hook `useSynchronizedFilter` deve prendere almeno uno tra [non-null `filterFromProps`] o [funzione `createEmptyFilter`]",
    unexpectedCacheValue: 'Valore della cache imprevisto',
    notAMembersFilter: 'Il filtro non è un MembersFilter',
    drilldownNoInitialDimension:
      'La dimensione iniziale deve essere specificata per utilizzare il drilldown con componenti personalizzati',
    otherWidgetTypesNotSupported: 'Altri tipi di widget non sono ancora supportati',
    dataBrowser: {
      dimensionNotFound: 'Dimensione con id {{dimensionId}} non trovata',
      attributeNotFound: 'Attributo con id {{attributeId}} non trovato',
    },
    addFilterPopover: {
      noDataSources:
        'Nessuna origine dati disponibile. Provare a definire `dataSource` nei widget o `defaultDataSource` a livello di dashboard.',
    },
    tabberInvalidConfiguration: 'La configurazione del widget Tabber non è valida',
  },
  notifications: {
    dismiss: 'Chiudi notifica',
    auth: {
      sessionExpiredTitle: 'Sessione scaduta',
      sessionExpiredMessage: 'La sessione è scaduta. Accedi di nuovo per continuare.',
      authenticationFailedTitle: 'Autenticazione non riuscita',
      authenticationFailedMessage:
        "Le credenziali fornite sono state rifiutate dall'istanza Sisense.",
    },
    permission: {
      forbiddenTitle: 'Accesso negato',
      forbiddenMessage: 'Non hai i permessi per accedere a questi dati.',
    },
    network: {
      unreachableTitle: 'Problema di connessione',
      unreachableMessage: "Impossibile raggiungere l'istanza Sisense.",
    },
    server: {
      errorTitle: 'Errore del server',
      errorMessage: "L'istanza Sisense ha restituito un errore. Riprova più tardi.",
    },
    general: {
      requestFailedTitle: 'Richiesta non riuscita',
      requestFailedMessage: "Una richiesta all'istanza Sisense non è riuscita.",
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Nessun risultato',
  filters: 'Filtri',
  cancel: 'Annulla',
  includeAll: 'Includi tutto',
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
    displayModePrefix: 'Tutti gli elementi',
    equals: 'Uguale a {{val}}',
    notEquals: 'Diverso da {{val}}',
    lessThan: 'Minore di {{val}}',
    lessThanOrEqual: 'Minore o uguale a {{val}}',
    greaterThan: 'Maggiore di {{val}}',
    greaterThanOrEqual: 'Maggiore o uguale a {{val}}',
    between: 'Tra {{valA}} e {{valB}}',
    notBetween: 'Non tra {{valA}} e {{valB}}',
    top: 'Top {{valA}} per {{valB}}',
    bottom: 'Ultimi {{valA}} per {{valB}}',
    is: 'È {{val}}',
    isNot: 'Non è {{val}}',
    contains: 'Contiene {{val}}',
    notContains: `Non contiene {{val}}`,
    startsWith: 'Inizia con {{val}}',
    notStartsWith: `Non inizia con {{val}}`,
    endsWith: 'Termina con {{val}}',
    notEndsWith: `Non termina con {{val}}`,
    like: 'È come {{val}}',
    byMeasure: 'Per misura',
    by: 'per',
  },
  dateFilter: {
    last: 'Ultimo',
    next: 'Prossimo',
    from: 'Da',
    to: 'A',
    count: 'Conta',
    select: 'Seleziona',
    today: 'Oggi',
    days: 'Giorni',
    weeks: 'Settimane',
    months: 'Mesi',
    quarters: 'Trimestri',
    years: 'Anni',
    earliestDate: 'Data meno recente',
    latestDate: 'Data più recente',
    todayOutOfRange: "Oggi è fuori dall'intervallo di date disponibile",
    dateRange: {
      fromTo: '{{from}} a {{to}}',
      from: 'Da {{val}}',
      to: 'A {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Baffi',
      box: 'Scatola',
      min: 'Min',
      median: 'Mediana',
      max: 'Max',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'del totale',
      of: 'di',
    },
  },
  advanced: {
    tooltip: {
      min: 'Limite inferiore',
      max: 'Limite superiore',
      forecastValue: 'Valore previsionale',
      forecast: 'Previsione',
      trend: 'Tendenza',
      trendLocalValue: 'Valore locale',
      confidenceInterval: 'Intervallo di confidenza',
      trendType: 'Tipo',
      trendDataKey: 'Dati tendenza',
      trendData: {
        min: 'Min',
        max: 'Max',
        median: 'Mediana',
        average: 'Media',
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
      setFilter: 'Imposta filtro',
    },
    switch: {
      disable: 'Fare clic per disabilitare',
      enable: 'Fare clic per abilitare',
    },
    lock: {
      locked: 'Bloccato',
      lock: 'Blocca filtro',
      unlock: 'Sblocca filtro',
    },
    dateRange: {
      from: 'Da',
      to: 'A',
      invertedFrom: 'Deve essere precedente alla data di fine',
      invertedTo: 'Deve essere successiva alla data di inizio',
    },
    numberRange: {
      minimum: 'Minimo',
      maximum: 'Massimo',
      notSet: 'Non impostato',
      clear: 'Cancella {{field}}',
    },
    rank: {
      rankedBy: 'Classificato per {{- field}}',
      rankedByLabel: 'Classificato per:',
      topBy: 'Top {{valA}} per:',
      bottomBy: 'Ultimi {{valA}} per:',
      chooseRankedBy:
        'Scegli un campo per la classificazione in: Impostazioni filtro › Classificato per',
      direction: 'Direzione della classifica',
      count: 'Numero di membri',
    },
    selectedCount: '{{count}} selezionati',
    allExceptCount: 'Tutti tranne {{count}}',
    setupTitle: 'Configura un widget filtro',
    setupSubtitle: 'Imposta una dimensione e configura come funziona il filtro',
    emptySetup: 'Imposta filtro',
    conditionUnsupported: 'La condizione è disponibile per i campi di testo, numerici e di data',
    dateCondition: {
      onOrBefore: 'In data o prima',
      onOrAfter: 'In data o dopo',
      includingCurrent: 'includendo corrente',
      includingCurrentLabel: 'Includendo corrente',
      countMin: 'Inserisci un numero intero maggiore o uguale a 1',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'Questa condizione non può essere modificata qui',
    controls: {
      findInList: "Cerca nell'elenco",
      enterValue: 'Inserisci il valore...',
      noMatches: 'Nessuna corrispondenza',
      clearSelection: 'Cancella selezione',
      overflowCount: '+{{count}}',
      select: 'Seleziona',
      selectDateLevel: 'Seleziona il livello di data',
      selectCondition: 'Seleziona condizione',
      selectConnector: 'Seleziona E/O',
      addCondition: '+ Aggiungi condizione',
      fillOrRemoveCondition: 'Compila o rimuovi la condizione',
      rangeOrderError: 'Il secondo valore deve essere superiore al primo',
      betweenMin: 'Minimo',
      betweenMax: 'Massimo',
      increaseCount: 'Aumenta',
      decreaseCount: 'Diminuisci',
      selectValues: 'Seleziona {{level}}',
      clear: 'Cancella',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Opzioni di valore',
      moreValues_one: 'Altro {{count}} valore',
      moreValues_few: 'Altri {{count}} valori',
      moreValues_many: 'Altri {{count}} valori',
      moreValues_other: 'Altri {{count}} valori',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Opzioni periodo',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'Altro {{count}} periodo',
      moreFrames_few: 'Altri {{count}} periodi',
      moreFrames_many: 'Altri {{count}} periodi',
      moreFrames_other: 'Altri {{count}} periodi',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'Nessun periodo disponibile. Altri filtri usano già questi livelli di data.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Oggi',
        yesterday: 'Ieri',
        tomorrow: 'Domani',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Questa settimana',
          month: 'Questo mese',
          quarter: 'Questo trimestre',
          year: "Quest'anno",
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Settimana scorsa',
          week_few: 'Ultime {{count}} settimane',
          week_many: 'Ultime {{count}} settimane',
          week_other: 'Ultime {{count}} settimane',
          month_one: 'Mese scorso',
          month_few: 'Ultimi {{count}} mesi',
          month_many: 'Ultimi {{count}} mesi',
          month_other: 'Ultimi {{count}} mesi',
          quarter_one: 'Trimestre scorso',
          quarter_few: 'Ultimi {{count}} trimestri',
          quarter_many: 'Ultimi {{count}} trimestri',
          quarter_other: 'Ultimi {{count}} trimestri',
          year_one: 'Anno scorso',
          year_few: 'Ultimi {{count}} anni',
          year_many: 'Ultimi {{count}} anni',
          year_other: 'Ultimi {{count}} anni',
          day_few: 'Ultimi {{count}} giorni',
          day_many: 'Ultimi {{count}} giorni',
          day_other: 'Ultimi {{count}} giorni',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Prossima settimana',
          week_few: 'Prossime {{count}} settimane',
          week_many: 'Prossime {{count}} settimane',
          week_other: 'Prossime {{count}} settimane',
          month_one: 'Prossimo mese',
          month_few: 'Prossimi {{count}} mesi',
          month_many: 'Prossimi {{count}} mesi',
          month_other: 'Prossimi {{count}} mesi',
          quarter_one: 'Prossimo trimestre',
          quarter_few: 'Prossimi {{count}} trimestri',
          quarter_many: 'Prossimi {{count}} trimestri',
          quarter_other: 'Prossimi {{count}} trimestri',
          year_one: 'Prossimo anno',
          year_few: 'Prossimi {{count}} anni',
          year_many: 'Prossimi {{count}} anni',
          year_other: 'Prossimi {{count}} anni',
          day_few: 'Prossimi {{count}} giorni',
          day_many: 'Prossimi {{count}} giorni',
          day_other: 'Prossimi {{count}} giorni',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Questa e la scorsa settimana',
          month: 'Questo e lo scorso mese',
          quarter: 'Questo e lo scorso trimestre',
          year: "Quest'anno e lo scorso",
        },
        thisAndNext: {
          week: 'Questa e la prossima settimana',
          month: 'Questo e il prossimo mese',
          quarter: 'Questo e il prossimo trimestre',
          year: "Quest'anno e il prossimo",
        },
      },
    },
    calendar: {
      selectDates: 'Seleziona date',
      multipleDaysHint: 'È possibile selezionare più giorni',
      formatError: 'Rispetta il formato {{- format}}',
      nonexistent: 'Questa data non esiste',
      chooseDate: 'Scegli una data',
      chooseDates: 'Scegli le date',
      previousMonth: 'Mese precedente',
      nextMonth: 'Mese successivo',
      previousYear: 'Anno precedente',
      nextYear: 'Anno successivo',
      openCalendar: 'Apri calendario',
      clearDate: 'Cancella data',
    },
  },
  unsupportedFilterMessage: 'Filtro non supportato (applicato alla query dei dati)',
  unsupportedFilter: 'Filtro non supportato {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Cancella selezione',
    selectMenuItem: 'Seleziona',
    unselectMenuItem: 'Deseleziona',
  },
  customFilterTileMessage: 'filtrato con filtro personalizzato',
  filterRelations: {
    and: 'E',
    or: 'O',
    andOrFormulaApplied: 'Formula E/O applicata',
  },
  drilldown: {
    drillMenuItem: 'Espandi',
    breadcrumbsAllSuffix: 'Tutto',
    breadcrumbsPrev: 'Precedente',
    breadcrumbsNext: 'Successivo',
    popover: {
      members: 'Membri',
      table: 'Tabella',
      column: 'Colonna',
    },
  },
  widgetHeader: {
    addTitle: 'Aggiungi titolo',
    info: {
      details: 'Dettagli widget',
      tooltip: 'Fare clic per visualizzare i dettagli completi',
    },
    chartTableToggle: {
      switchToTable: 'Passa alla tabella',
      switchToChart: 'Passa al grafico',
    },
    menu: {
      deleteWidget: 'Elimina widget',
      duplicateWidget: 'Duplica widget',
      renameWidget: 'Rinomina widget',
      distributeEqualWidth: 'Distribuisci allo stesso modo in questa riga',
      download: 'Scarica',
      csvFile: 'File CSV',
      excelFile: 'File Excel',
      repeatRowsRecommended: 'Ripeti le righe (consigliato)',
      mergeRows: 'Unisci righe',
    },
  },
  customWidgets: {
    registerPrompt:
      'Tipo di widget personalizzato sconosciuto: {{customWidgetType}}. Si prega di registrare questo widget personalizzato.',
  },
  narrativeWidget: {
    generate: 'Genera narrazione',
    regenerate: 'Rigenera',
    retry: 'Riprova generazione',
    disclaimer: "Il contenuto è alimentato dall'IA, quindi sono possibili errori.",
    updatedAt: 'Aggiornato {{timestamp}}',
    copy: 'Copia negli appunti',
    copied: 'Copiato',
    creditsUsed: 'È stato utilizzato il {{usagePercentage}}% dei crediti IA.',
    aiContextHint: 'Per prestazioni migliori,<br/>aggiungi il <strong>Contesto IA</strong>',
    noDataTitle: 'Nessun dato della dashboard disponibile',
    noDataDescription:
      'Quando i dati della dashboard saranno disponibili, potrai generare una narrazione.',
    failedTitle: 'Impossibile generare la narrazione',
    failedDescription: "Riprova più tardi. Se il problema persiste, contatta l'amministratore.",
    widgetUnavailable: 'Il widget non è più disponibile.',
  },
  ai: {
    analyticsChatbot: 'Chatbot di analisi',
    dataTopics: 'Argomenti dei dati',
    chatbotDescription:
      'Il chatbot di analisi è progettato per aiutarti a interagire con i tuoi dati usando il linguaggio naturale.',
    topicSelectPrompt: 'Scegli un argomento che vorresti esplorare:',
    preview: 'Anteprima',
    clearHistoryPrompt: 'Vuoi cancellare questa chat?',
    config: {
      inputPromptText: 'Fai una domanda o digita "/" per idee',
      welcomeText:
        "Benvenuto nell'Assistente di analisi! Posso aiutarti a esplorare e ottenere informazioni dai tuoi dati.",
      suggestionsWelcomeText: 'Alcune domande che potresti avere:',
    },
    buttons: {
      insights: 'Informazioni',
      correctResponse: 'Risposta corretta',
      incorrectResponse: 'Risposta errata',
      clearChat: 'Cancella chat',
      refresh: 'Aggiorna',
      readMore: 'Mostra di più',
      collapse: 'Comprimi',
      yes: 'Sì',
      no: 'No',
      seeMore: 'Vedi di più',
      generateNarrative: 'Genera narrazione IA',
      hideNarrative: 'Nascondi narrazione IA',
    },
    disclaimer: {
      poweredByAi: "Il contenuto è alimentato dall'IA, quindi sono possibili sorprese ed errori.",
      rateRequest: 'Si prega di valutare le risposte in modo che possiamo migliorare!',
    },
    errors: {
      chatUnavailable: 'Chat non disponibile. Si prega di riprovare più tardi.',
      fetchHistory:
        'Qualcosa è andato storto e non siamo riusciti a recuperare il thread della chat. Ricominciamo!',
      recommendationsNotAvailable:
        'Le raccomandazioni non sono disponibili al momento. Riprova tra qualche minuto.',
      insightsNotAvailable: 'Nessuna informazione disponibile.',
      VectorDBEmptyResponseError:
        "La configurazione dell'IA non è pronta, attendere alcuni minuti e riprovare.",
      LlmBadConfigurationError:
        "La configurazione LLM è errata. Contattare l'amministratore per aggiornare la configurazione del provider LLM.",
      ChartTypeUnsupportedError: 'Il tipo di grafico richiesto non è supportato.',
      BlockedByLlmContentFiltering:
        'Questa domanda è bloccata dalla nostra politica di gestione dei contenuti. Si prega di provare a fare una domanda diversa.',
      LlmContextLengthExceedsLimitError:
        'Sembra che tu abbia raggiunto il limite di lunghezza del messaggio, si prega di cancellare questa conversazione.',
      UserPromptExeedsLimitError:
        'La richiesta supera il limite. Riformula la tua domanda e usa una richiesta più breve.',
      unexpectedChatResponse:
        'Ops, qualcosa è andato storto. Si prega di riprovare più tardi o provare a fare una domanda diversa.',
      unexpected: 'Ops, qualcosa è andato storto. Si prega di riprovare più tardi.',
      unknownResponse: 'Ricevuto responseType sconosciuto, risposta non elaborata=',
      invalidInput: 'Input non valido',
      noAvailableDataTopics: 'Nessuno dei modelli di dati o prospettive forniti è disponibile',
      failedToFetchCreditBalance: 'Impossibile recuperare il saldo dei crediti',
    },
    quota: {
      exceededErrorTitle: 'Le risposte IA non sono attualmente disponibili.',
      exceededErrorDescription:
        'Hai raggiunto la quota mensile di IA della tua azienda. La quota verrà rinnovata automaticamente al prossimo ciclo di utilizzo mensile.',
      warningDescription:
        'Hai utilizzato il {{usagePercentage}}% della quota mensile di IA della tua azienda.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Anni in {{columnName}}',
      quarters: 'Trimestri in {{columnName}}',
      months: 'Mesi in {{columnName}}',
      weeks: 'Settimane in {{columnName}}',
      days: 'Giorni in {{columnName}}',
      hours: 'Ore in {{columnName}}',
      minutes: 'Minuti in {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Applica',
      cancel: 'Annulla',
      selectAll: 'Seleziona tutto',
      clearAll: 'Cancella tutto',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Non tutti i valori sono visualizzati. Scorri la lista verso il basso per caricare i valori rimanenti. Puoi anche usare la condizione "Non è" qui sotto per escludere valori specifici.',
    },
    labels: {
      includeAll: 'Includi tutto (nessun filtro applicato)',
      allowMultiSelection: 'Consenti selezione multipla per le liste',
      from: 'Da',
      to: 'A',
      includeCurrent: 'Includendo corrente',
      rankedBy: 'Classificato per',
      selectField: 'Seleziona campo',
    },
    placeholders: {
      selectFromList: "Seleziona dall'elenco",
      enterEntry: 'Digita la tua voce...',
      enterValue: 'Inserisci il valore...',
      select: 'Seleziona',
    },
    conditions: {
      exclude: 'Non è',
      contains: 'Contiene',
      notContain: 'Non contiene',
      startsWith: 'Inizia con',
      notStartsWith: 'Non inizia con',
      endsWith: 'Termina con',
      notEndsWith: 'Non termina con',
      equals: 'Uguale a',
      notEquals: 'Diverso da',
      isEmpty: 'È vuoto',
      isNotEmpty: 'Non è vuoto',
      lessThan: 'Minore di',
      lessThanOrEqual: 'Uguale o minore di',
      greaterThan: 'Maggiore di',
      greaterThanOrEqual: 'Uguale o maggiore di',
      isWithin: "È all'interno",
      between: 'Tra',
      top: 'Top',
      bottom: 'Ultimi',
    },
    validationErrors: {
      invalidNumber: 'Solo numeri',
      invalidNumericRange: '"A" deve essere maggiore di "Da"',
    },
    datetimeLevels: {
      year: 'Anno',
      year_one: 'Anno',
      year_few: 'Anni',
      year_many: 'Anni',
      year_other: 'Anni',
      quarter: 'Trimestre',
      quarter_one: 'Trimestre',
      quarter_few: 'Trimestri',
      quarter_many: 'Trimestri',
      quarter_other: 'Trimestri',
      month: 'Mese',
      month_one: 'Mese',
      month_few: 'Mesi',
      month_many: 'Mesi',
      month_other: 'Mesi',
      week: 'Settimana',
      week_one: 'Settimana',
      week_few: 'Settimane',
      week_many: 'Settimane',
      week_other: 'Settimane',
      day: 'Giorno',
      day_one: 'Giorno',
      day_few: 'Giorni',
      day_many: 'Giorni',
      day_other: 'Giorni',
      aggrigatedHour: 'Ora (aggregata)',
      aggrigatedMinutesRoundTo15: '15 min (aggregato)',
    },
    relativeTypes: {
      last: 'Ultimo',
      this: 'Questo',
      next: 'Prossimo',
    },
    datetimePositions: {
      before: 'Prima',
      after: 'Dopo',
    },
    description: {
      selectedCount_one: '{{count}} selezionato',
      selectedCount_few: '{{count}} selezionati',
      selectedCount_many: '{{count}} selezionati',
      selectedCount_other: '{{count}} selezionati',
      accordingToCondition: 'In base alla condizione',
      range: 'Da {{from}} a {{to}}',
      showing: 'Visualizzazione:',
    },
  },
  dataBrowser: {
    addFilter: 'Aggiungi filtro',
    selectField: 'Seleziona campo',
    configureFilter: 'Configura filtro',
    noResults: 'Nessun risultato',
    searchPlaceholder: 'Cerca',
    more: 'Altro...',
    filter: 'Filtro',
    addMeasure: 'Aggiungi misura',
    formula: 'Formula',
  },
  pivotTable: {
    grandTotal: 'Totale complessivo',
    subTotal: 'Totale {{value}}',
    limits: {
      baseNote:
        'I totali possono riferirsi ai dati completi se impostati dal proprietario della dashboard. Se disponibile, puoi usare i filtri per visualizzare meno righe e colonne.',
      rowsLimit: 'La tabella pivot è limitata a {{recordsCount}} record',
      columnsLimit: 'La tabella pivot è limitata a {{columnsCount}} colonne',
      columnsAndRowsLimit:
        'La tabella pivot è limitata a {{recordsCount}} record e {{columnsCount}} colonne',
    },
    headerFilter: {
      openFilter: 'Filtra {{field}}',
      openFilteredFilter: 'Filtra {{field}}, filtrato',
      lockedNote: 'Bloccato dal proprietario della dashboard',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Annulla',
      redo: 'Ripeti',
      cancel: 'Annulla',
      apply: 'Applica',
      editLayout: 'Modifica layout',
      viewMode: 'Passa alla modalità visualizzazione',
      showFilters: 'Mostra filtri',
      hideFilters: 'Nascondi filtri',
      columns: 'Colonne',
      column: 'Colonna',
    },
    filtersPanel: {
      updateOnEveryChange: 'Aggiorna dopo ogni modifica',
    },
    updateBall: {
      caption: 'AGGIORNA',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Vai a',
    jumpableTooltip: 'Questo widget è navigabile',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Primo mese',
      lastMonth: 'Ultimo mese',
      previousMonth: 'Mese precedente',
      nextMonth: 'Mese successivo',
      previousGroup: 'Gruppo precedente',
      nextGroup: 'Gruppo successivo',
    },
  },
  filterTile: {
    menu: {
      lock: 'Blocca',
      unlock: 'Sblocca',
      lockGroup: 'Blocca gruppo',
      unlockGroup: 'Sblocca gruppo',
    },
    toggleSwitch: 'Attiva/disattiva filtro',
    linkedToWidget: {
      label: 'Collegato al widget filtro',
      tooltip:
        'Questo filtro non può essere modificato dal pannello dei filtri. Modifica i valori direttamente nella dashboard.',
      infoAriaLabel: 'Informazioni sul collegamento al widget filtro',
    },
    convertToWidget: {
      menuItem: 'Aggiungi alla dashboard',
      dialog: {
        title: 'Aggiungi alla dashboard',
        confirm: 'Aggiungi',
        question: 'Vuoi comunque aggiungerlo?',
        stem: "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard:",
        single: {
          makeRegular:
            "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard lo convertirà in filtro normale.",
          includeAll:
            "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard lo convertirà in filtro «Includi tutto».",
        },
        changes: {
          makeRegular: 'lo convertirà in filtro normale',
          includeAll: 'lo convertirà in filtro «Includi tutto»',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Grafico indicatore',
    },
    visualization: {
      label: 'Visualizzazione dati',
    },
    pivotTable: {
      label: 'Tabella pivot',
    },
    table: {
      label: 'Tabella dati',
      totalRows: 'Totale: {{formattedCount}} righe',
      rowsRange: 'Righe {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Il diagramma di Sankey ha {{stageCount}} fasi; più di {{softLimit}} spesso produce un diagramma illeggibile. Riduci le colonne categoria o applica filtri più restrittivi.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'vs anno precedente',
      vsPriorQuarter: 'vs trimestre precedente',
      vsPriorMonth: 'vs mese precedente',
      vsPriorWeek: 'vs settimana precedente',
      vsPriorDay: 'vs giorno precedente',
      vsPriorPeriod: 'vs periodo precedente',
      vsBaseline: 'vs {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: "{{percent}} dell'obiettivo ({{goalValue}})",
      toGo: 'Mancano {{value}}',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} selezionati',
      latestOfSelected: '{{period}} · ultimo di {{count}}',
    },
  },
  loadingOverlay: {
    label: 'Caricamento contenuto',
  },
  queryDefinition: {
    showMorePills: 'Mostra altri {{count}}',
    showLess: 'Mostra meno',
    connectorBy: 'per',
    connectorWhere: 'dove',
    tooltipType: 'Tipo',
    tooltipColumn: 'Colonna',
    tooltipFormula: 'Formula',
    filterPill: {
      customFilter: 'filtro personalizzato',
      empty: 'vuoto',
      notEmpty: 'non vuoto',
      not: 'non {{value}}',
      and: 'e',
      or: 'o',
      moreValues: '{{values}} +{{count}} altri',
      range: '{{from}} a {{to}}',
      fromToLatest: '{{from}} alla data più recente',
      earliestTo: 'data più antica a {{to}}',
      dependentOn: 'dipende da {{parents}}',
      dependentFilter: 'filtro dipendente',
      text: {
        contains: 'contiene {{value}}',
        startsWith: 'inizia con {{value}}',
        endsWith: 'termina con {{value}}',
        doesntEqual: 'diverso da {{value}}',
        doesntStartWith: 'non inizia con {{value}}',
        doesntContain: 'non contiene {{value}}',
        doesntEndWith: 'non termina con {{value}}',
        like: 'simile a {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Ultimi {{count}}',
        by: '{{rank}} per {{measure}}',
      },
      relative: {
        last: 'periodo precedente di {{count}} {{unit}}',
        next: 'periodo successivo di {{count}} {{unit}}',
        lastTo: '{{count}} {{unit}} fino al {{date}}',
        nextFrom: '{{count}} {{unit}} dal {{date}}',
        includingCurrent: '{{period}}, periodo corrente incluso',
        withOffset: '{{period}}, scostamento {{offset}}',
        today: 'oggi',
        thisWeek: 'questa settimana',
        thisMonth: 'questo mese',
        thisQuarter: 'questo trimestre',
        thisYear: "quest'anno",
      },
      units: {
        year_one: 'anno',
        year_few: 'anni',
        year_many: 'anni',
        year_other: 'anni',
        quarter_one: 'trimestre',
        quarter_few: 'trimestri',
        quarter_many: 'trimestri',
        quarter_other: 'trimestri',
        month_one: 'mese',
        month_few: 'mesi',
        month_many: 'mesi',
        month_other: 'mesi',
        week_one: 'settimana',
        week_few: 'settimane',
        week_many: 'settimane',
        week_other: 'settimane',
        day_one: 'giorno',
        day_few: 'giorni',
        day_many: 'giorni',
        day_other: 'giorni',
        hour_one: 'ora',
        hour_few: 'ore',
        hour_many: 'ore',
        hour_other: 'ore',
        minute_one: 'minuto',
        minute_few: 'minuti',
        minute_many: 'minuti',
        minute_other: 'minuti',
      },
    },
  },
  measures: {
    countShort: 'N° di {{level}}',
    countDistinct: 'Conta unici',
    count: 'Conta tutti',
    average: 'Media',
    sum: 'Somma',
    min: 'Min',
    max: 'Max',
    stdev: 'Deviazione standard',
    median: 'Mediana',
    variance: 'Varianza',
  },
  browser: {
    searchPlaceholder: 'Cerca',
    searchAriaLabel: 'Cerca',
    clearSearch: 'Cancella ricerca',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Nessun risultato per “{{query}}”',
    noItems: 'Nessun elemento da mostrare',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Nessun elemento corrisponde a questi filtri',
    clearFilters: 'Cancella filtri',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Cerca in {{filter}}',
      searchPlaceholder: 'Cerca',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Nessun risultato',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Cancella {{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Ordina per',
    },
    nothingSelected: 'Nessuna selezione',
    selectedCount_one: '{{count}} elemento selezionato',
    selectedCount_few: '{{count}} elementi selezionati',
    selectedCount_many: '{{count}} elementi selezionati',
    selectedCount_other: '{{count}} elementi selezionati',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Seleziona elemento',
    clearSelection: 'Cancella selezione',
    confirmButton: 'Seleziona',
    cancelButton: 'Annulla',
    list: {
      nameColumn: 'Nome',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Seleziona tutto in questa pagina',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'ordine crescente',
      sortedDescending: 'ordine decrescente',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Ridimensiona la colonna {{column}}',
    },
    view: {
      label: 'Visualizzazione',
      grid: 'Visualizzazione a griglia',
      list: 'Visualizzazione a elenco',
    },
    pager: {
      label: 'Pagine',
      rowsPerPage: 'Righe per pagina:',
      previous: 'Precedente',
      next: 'Successiva',
      /** Name of a page number button. */
      goToPage: 'Pagina {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} di {{count}} elemento',
      range_few: '{{from}}–{{to}} di {{count}} elementi',
      range_many: '{{from}}–{{to}} di {{count}} elementi',
      range_other: '{{from}}–{{to}} di {{count}} elementi',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Nessun widget da mostrare',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Nessun widget corrisponde a questi filtri',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Origine dati',
        dashboard: 'Dashboard',
        widgetType: 'Tipo di widget',
        chartType: 'Tipo di grafico',
        owner: 'Autore',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Recenti',
        lastModified: 'Ultima modifica',
        name: 'Nome',
        dashboard: 'Dashboard',
        author: 'Autore',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Grafico',
        pivot: 'Tabella pivot',
        text: 'Testo',
        filter: 'Filtro',
        narrative: 'Narrativa',
        custom: 'Personalizzato',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Area',
        areamap: 'Mappa ad aree',
        arearange: 'Intervallo ad area',
        bar: 'Barre',
        boxplot: 'Box plot',
        calendarHeatmap: 'Heatmap calendario',
        column: 'Colonne',
        funnel: 'Imbuto',
        indicator: 'Indicatore',
        kpi: 'KPI',
        line: 'Linee',
        pie: 'Torta',
        polar: 'Polare',
        sankey: 'Sankey',
        scatter: 'Dispersione',
        scattermap: 'Mappa a dispersione',
        streamgraph: 'Streamgraph',
        sunburst: 'Sunburst',
        table: 'Tabella',
        treemap: 'Treemap',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} di {{count}} widget',
      pageRange_few: '{{from}}–{{to}} di {{count}} widget',
      pageRange_many: '{{from}}–{{to}} di {{count}} widget',
      pageRange_other: '{{from}}–{{to}} di {{count}} widget',
      selectedCount_one: '{{count}} widget selezionato',
      selectedCount_few: '{{count}} widget selezionati',
      selectedCount_many: '{{count}} widget selezionati',
      selectedCount_other: '{{count}} widget selezionati',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensioni',
        measures: 'Misure',
        dashboard: 'Dashboard',
        dataSource: 'Origine dati',
        author: 'Autore',
        lastModified: 'Modificato',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# unici',
    count: 'N. di',
    sum: 'Totale',
    average: 'Media',
    min: 'Min',
    max: 'Max',
    median: 'Mediana di',
    variance: 'Varianza di',
    stdev: 'Deviazione standard di',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Statistico',
        text: 'Testo',
        math: 'Matematico',
        datetime: 'Data e ora',
        other: 'Altro',
      },
      args: {
        rExpression: 'espressione R',
        aggregation: 'aggregazione',
        condition: 'condizione',
        continuous: 'continuo',
        cumulative: 'cumulativo',
        dateField: 'campo data',
        decimalPlaces: 'cifre decimali',
        degreesOfFreedom: 'gradi di libertà',
        divisor: 'divisore',
        endDate: 'data di fine',
        expression: 'espressione',
        field: 'campo',
        groupByField: 'gruppo per campo',
        high: 'limite superiore',
        lambda: 'lambda',
        length: 'lunghezza',
        low: 'limite inferiore',
        mean: 'media',
        newString: 'nuova stringa',
        numberOfDays: 'numero di giorni',
        numberOfHours: 'numero di ore',
        numberOfMinutes: 'numero di minuti',
        numberOfMonths: 'numero di mesi',
        numberOfPeriods: 'numero di periodi',
        numberOfQuarters: 'numero di trimestri',
        numberOfSeconds: 'numero di secondi',
        numberOfYears: 'numero di anni',
        numericField: 'campo numerico',
        oldString: 'vecchia stringa',
        ordering: 'ordinamento',
        power: 'potenza',
        rankType: 'tipo di classificazione',
        recycle: 'ricicla',
        result: 'risultato',
        standardDeviation: 'deviazione standard',
        startDate: 'data di inizio',
        startPosition: 'posizione iniziale',
        text: 'testo',
        valueIfFalse: 'valore se falso',
        valueIfTrue: 'valore se vero',
      },
      AVG: {
        name: 'Media',
        description: 'Calcola la media dei valori specificati.',
        forms: {
          '1': "Restituisce la media dei valori dell'aggregazione da tutti i membri del gruppo per campo aggregati.",
        },
      },
      CONTRIBUTION: {
        name: 'Contributo',
        description: 'Calcola la percentuale del totale.',
      },
      CORREL: {
        name: 'Correlazione',
        description: 'Restituisce il coefficiente di correlazione di due campi numerici.',
        forms: {
          '1': 'Restituisce il coefficiente di correlazione di due campi numerici raggruppati per un altro campo.',
        },
      },
      COUNT: {
        name: 'Conta',
        description: 'Conta il numero dei valori unici tra i valori specificati.',
        forms: {
          '1': "Restituisce il numero di valori unici dell'aggregazione da tutti i membri del gruppo per campo aggregati.",
        },
      },
      DUPCOUNT: {
        name: 'Conta tutti',
        description:
          'Restituisce il numero reale di elementi di un elenco di elementi specificato, inclusi i duplicati.',
      },
      COVARP: {
        name: 'Covarianza (popolazione)',
        description:
          'Restituisce la covarianza della popolazione del campo numerico A e del campo numerico B.',
        forms: {
          '1': 'Restituisce la covarianza della popolazione delle due aggregazioni, raggruppate in base al gruppo per campo.',
        },
      },
      COVAR: {
        name: 'Covarianza (campione)',
        description:
          'Restituisce la covarianza del campione del campo numerico A e del campo numerico B.',
        forms: {
          '1': 'Restituisce la covarianza del campione delle due aggregazioni specificate, raggruppate in base al gruppo per campo.',
        },
      },
      EXPONDIST: {
        name: 'Distribuzione esponenziale',
        description:
          'Restituisce la distribuzione esponenziale di un valore specificato e un parametro lambda di distribuzione specificato. Cumulativo: TRUE = funzione di distribuzione cumulativa, FALSE = funzione densità di probabilità.',
      },
      INTERCEPT: {
        name: 'Intercetta',
        description:
          'Restituisce il punto di intersezione della linea della regressione lineare con una serie specificata di valori x e y.',
      },
      LARGEST: {
        name: 'Grande',
        description: 'Restituisce il k-esimo valore più grande di un campo.',
      },
      MAX: {
        name: 'Massimo',
        description: 'Restituisce il valore massimo tra i valori specificati.',
        forms: {
          '1': 'Restituisce la data più recente tra le date specificate.',
          '2': "Restituisce il valore massimo dell'aggregazione da tutti i membri del gruppo per campo aggregati.",
        },
      },
      MEDIAN: {
        name: 'Mediana',
        description: 'Calcola la mediana dei valori specificati.',
      },
      MIN: {
        name: 'Minimo',
        description: 'Restituisce il valore minimo tra i valori specificati.',
        forms: {
          '1': 'Restituisce la data meno recente tra le date specificate.',
          '2': "Restituisce il valore minimo dell'aggregazione da tutti i membri del gruppo per campo aggregati.",
        },
      },
      MODE: {
        name: 'Moda',
        description: 'Restituisce il valore che ricorre più di frequente in un campo.',
      },
      NORMDIST: {
        name: 'Distribuzione normale',
        description:
          'Restituisce la distribuzione normale di un valore specificato, una media della distribuzione specificata e la deviazione standard. Cumulativo: TRUE = funzione di distribuzione normale cumulativa, FALSE = funzione densità di probabilità normale.',
      },
      PERCENTILE: {
        name: 'Percentile',
        description:
          'Restituisce il k-esimo valore percentile del campo specificato. k è un numero compreso tra 0 e 1 (inclusi).',
        forms: {
          '1': "Restituisce il k-esimo percentile dei valori dell'aggregazione sui membri del gruppo per campo. k è un numero compreso tra 0 e 1 (inclusi).",
        },
      },
      POISSONDIST: {
        name: 'Distribuzione di Poisson',
        description:
          'Restituisce la distribuzione di Poisson di un valore specificato e una media di distribuzione specificata. Cumulativo: TRUE = funzione di distribuzione cumulativa, FALSE = funzione massa di probabilità.',
      },
      QUARTILE: {
        name: 'Quartile',
        description:
          'Restituisce il k-esimo quartile del campo specificato.\nk = 0 restituisce il valore minimo.\nk = 1 restituisce il primo quartile (25-esimo percentile).\nk = 2 restituisce il valore mediano (50-esimo percentile).\nk = 3 restituisce il terzo quartile (75-esimo percentile).\nk = 4 restituisce il valore massimo.',
        forms: {
          '1': "Restituisce il k-esimo quartile dell'espressione numerica specificata in base al gruppo per campo.",
        },
      },
      RANK: {
        name: 'Rango',
        description:
          'Restituisce il rango di un valore in un elenco di valori.\n"ASC/DESC" - Facoltativo. Per impostazione predefinita, l\'ordinamento è crescente.\n"tipo di classificazione" - Facoltativo. Per impostazione predefinita, il tipo è la classificazione della concorrenza standard (classificazione "1224"). Supporta anche la classificazione della concorrenza modificata (classificazione "1334"), la classificazione densa (classificazione "1223") e la classificazione ordinale (classificazione "1234").',
        forms: {
          '1': 'Restituisce il rango di un valore in un elenco di valori.\n"ASC/DESC" - Facoltativo. Per impostazione predefinita, l\'ordinamento è crescente.\n"tipo di classificazione" - Facoltativo. Per impostazione predefinita, il tipo è la classificazione della concorrenza standard (classificazione "1224"). Supporta anche la classificazione della concorrenza modificata (classificazione "1334"), la classificazione densa (classificazione "1223") e la classificazione ordinale (classificazione "1234").\ngruppo per campo 1, gruppo per campo 2, … - Campi di partizione del rango; ognuno deve essere anche una dimensione del widget.',
        },
      },
      SKEWP: {
        name: 'Asimmetria (popolazione)',
        description:
          "Restituisce l'asimmetria della distribuzione di un valore specificato nella popolazione. Con un gruppo per campo, quella dell'aggregazione sui suoi membri.",
        forms: {
          '1': "Restituisce l'asimmetria della distribuzione dei valori dell'aggregazione sui membri del gruppo per campo, nella popolazione.",
        },
      },
      SKEW: {
        name: 'Asimmetria (campione)',
        description:
          "Restituisce l'asimmetria della distribuzione di un valore specificato (campione). Con un gruppo per campo, quella dell'aggregazione sui suoi membri.",
        forms: {
          '1': "Restituisce l'asimmetria della distribuzione dei valori dell'aggregazione sui membri del gruppo per campo.",
        },
      },
      SLOPE: {
        name: 'Pendenza',
        description:
          'Restituisce la pendenza di una linea di regressione lineare attraverso la serie fornita di valori x e y.\nNota: i tipi di dati di data e ora non sono previsti. Converti questi tipi in campi numerici personalizzati.',
      },
      STDEVP: {
        name: 'Deviazione standard (popolazione)',
        description: 'Restituisce la deviazione standard dei valori specificati (popolazione).',
      },
      STDEV: {
        name: 'Deviazione standard (campione)',
        description: 'Restituisce la deviazione standard dei valori specificati (campione).',
      },
      TDIST: {
        name: 'Distribuzione t',
        description:
          'Restituisce la distribuzione t di Student di un valore specificato e un numero di gradi di libertà specificato (deve essere ≥ 1). Cumulativo: TRUE = funzione di distribuzione cumulativa, FALSE = funzione densità di probabilità.',
      },
      VARP: {
        name: 'Varianza (popolazione)',
        description: 'Restituisce la varianza dei valori specificati (popolazione).',
      },
      VAR: {
        name: 'Varianza (campione)',
        description: 'Restituisce la varianza dei valori specificati (campione).',
      },
      CONCAT: {
        name: 'Concatena',
        description: "Unisce due o più espressioni separate in un'unica espressione.",
      },
      CONTAINS: {
        name: 'Contiene',
        description:
          "Restituisce vero se l'espressione contiene il testo. Può essere usata solo come condizione in IF o CASE WHEN.",
      },
      ENDSWITH: {
        name: 'Finisce con',
        description:
          "Restituisce vero se l'espressione finisce con il testo. Può essere usata solo come condizione in IF o CASE WHEN.",
      },
      LEFT: {
        name: 'Sinistra',
        description:
          "Restituisce i caratteri più a sinistra di un'espressione, per la lunghezza specificata.",
      },
      LENGTH: {
        name: 'Lunghezza',
        description: "Restituisce la lunghezza di un'espressione.",
      },
      LIKE: {
        name: 'Corrisponde al modello',
        description:
          "Restituisce vero se l'espressione corrisponde al modello nel testo. Usare % per un numero qualsiasi di caratteri e _ per un solo carattere. Può essere usata solo come condizione in IF o CASE WHEN.",
      },
      REPLACEALL: {
        name: 'Sostituisci tutto',
        description:
          "Restituisce l'espressione sostituendo ogni occorrenza della vecchia stringa con la nuova stringa.",
      },
      RIGHT: {
        name: 'Destra',
        description:
          "Restituisce i caratteri più a destra di un'espressione, per la lunghezza specificata.",
      },
      STARTSWITH: {
        name: 'Inizia con',
        description:
          "Restituisce vero se l'espressione inizia con il testo. Può essere usata solo come condizione in IF o CASE WHEN.",
      },
      SUBSTRING: {
        name: 'Sottostringa',
        description:
          "Restituisce i caratteri di un'espressione a partire dalla posizione iniziale. Se la lunghezza viene omessa, restituisce tutti i caratteri fino alla fine. Il primo carattere si trova nella posizione 1.",
      },
      TOSTRING: {
        name: 'Converti in stringa',
        description:
          'Converte il valore di input in formato stringa. I campi di testo vengono restituiti invariati.',
      },
      ABS: {
        name: 'Valore assoluto',
        description: 'Restituisce il valore assoluto del valore specificato.',
      },
      ACOS: {
        name: 'Acos',
        description:
          "Restituisce l'angolo, in radianti, il cui coseno è l'espressione numerica specificata. Viene chiamato anche arcocoseno.",
        note: "ACOS accetta solo valori compresi tra -1 e 1, per questo l'esempio usa il rapporto tra costi e ricavi anziché una somma.",
      },
      ASIN: {
        name: 'Asin',
        description:
          "Restituisce l'angolo, in radianti, il cui seno è l'espressione numerica specificata. Viene chiamato anche arcoseno.",
        note: "ASIN accetta solo valori compresi tra -1 e 1, per questo l'esempio usa il rapporto tra costi e ricavi anziché una somma.",
      },
      ATAN: {
        name: 'Atan',
        description:
          "Restituisce l'angolo, in radianti, la cui tangente è l'espressione numerica specificata. Viene chiamato anche arcotangente.",
      },
      CEILING: {
        name: 'Arrotonda per eccesso',
        description: 'Restituisce il numero arrotondato per eccesso al multiplo di "1" più vicino.',
      },
      COS: {
        name: 'Cos',
        description: "Restituisce il coseno dell'angolo specificato (in radianti).",
      },
      COSH: {
        name: 'Cosh',
        description: 'Restituisce il coseno iperbolico del valore specificato.',
      },
      COT: {
        name: 'Cot',
        description: "Restituisce la cotangente dell'angolo specificato (in radianti).",
      },
      EXP: {
        name: 'Esponenziale',
        description: 'Restituisce il valore esponenziale del valore specificato.',
      },
      FLOOR: {
        name: 'Arrotonda per difetto',
        description: 'Restituisce il numero arrotondato per difetto al multiplo di "1" più vicino.',
      },
      LN: {
        name: 'Ln',
        description: 'Restituisce il logaritmo in base e del valore specificato.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Restituisce il logaritmo in base 10 del valore specificato.',
      },
      MOD: {
        name: 'Modulo',
        description: 'Restituisce il resto della divisione di un numero per un divisore.',
      },
      POWER: {
        name: 'Potenza',
        description: 'Restituisce il valore specificato elevato alla potenza specificata.',
      },
      QUOTIENT: {
        name: 'Quoziente',
        description: 'Restituisce la parte intera di una divisione.',
      },
      ROUND: {
        name: 'Arrotondato',
        description: 'Restituisce il numero arrotondato a un numero di cifre specifico.',
      },
      SIN: {
        name: 'Sin',
        description: "Restituisce il seno dell'angolo specificato (in radianti).",
      },
      SINH: {
        name: 'Sinh',
        description: 'Restituisce il seno iperbolico del valore specificato.',
      },
      SQRT: {
        name: 'Radice quadrata',
        description: 'Restituisce la radice quadrata del valore specificato.',
      },
      SUM: {
        name: 'Somma',
        description: 'Calcola il totale dei valori specificati.',
        forms: {
          '1': "Restituisce il totale dei valori dell'aggregazione da tutti i membri del gruppo per campo aggregati.",
        },
      },
      TAN: {
        name: 'Tan',
        description: "Restituisce la tangente dell'angolo specificato (in radianti).",
      },
      TANH: {
        name: 'Tanh',
        description: 'Restituisce la tangente iperbolica del valore specificato.',
      },
      ADDDAYS: {
        name: 'Aggiungi giorni',
        description: 'Restituisce la data e ora specificata più il numero di giorni.',
      },
      ADDHOURS: {
        name: 'Aggiungi ore',
        description: 'Restituisce la data e ora specificata più il numero di ore.',
      },
      ADDMINUTES: {
        name: 'Aggiungi minuti',
        description: 'Restituisce la data e ora specificata più il numero di minuti.',
      },
      ADDMONTHS: {
        name: 'Aggiungi mesi',
        description: 'Restituisce la data e ora specificata più il numero di mesi.',
      },
      ADDQUARTERS: {
        name: 'Aggiungi trimestri',
        description: 'Restituisce la data e ora specificata più il numero di trimestri.',
      },
      ADDSECONDS: {
        name: 'Aggiungi secondi',
        description: 'Restituisce la data e ora specificata più il numero di secondi.',
      },
      ADDYEARS: {
        name: 'Aggiungi anni',
        description: 'Restituisce la data e ora specificata più il numero di anni.',
      },
      CURRENTDATE: {
        name: 'Data corrente',
        description:
          "Restituisce la data odierna, con l'ora impostata su 00:00:00. Non accetta argomenti.",
      },
      DDIFF: {
        name: 'Differenza giorno',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in giorni.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
        calculatedDimension: {
          description:
            'Restituisce la differenza tra la data di inizio e la data di fine in giorni.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Calcola la differenza tra i dati del mese corrente e i dati del mese precedente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description:
          'Calcola la differenza tra il periodo di tempo corrente e un periodo di tempo precedente.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Calcola la differenza tra i dati del trimestre corrente e i dati del trimestre precedente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Calcola la differenza tra i dati della settimana corrente e i dati della settimana precedente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          "Calcola la differenza tra i dati dell'anno corrente e i dati dell'anno precedente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.",
      },
      GETDAY: {
        name: 'Ottieni giorno',
        description:
          'Restituisce un numero intero che rappresenta il giorno della data e ora specificata.',
      },
      GETHOUR: {
        name: 'Ottieni ora',
        description:
          "Restituisce un numero intero che rappresenta l'ora della data e ora specificata.",
      },
      GETMINUTE: {
        name: 'Ottieni minuto',
        description:
          'Restituisce un numero intero che rappresenta il minuto della data e ora specificata.',
      },
      GETMONTH: {
        name: 'Ottieni mese',
        description:
          'Restituisce un numero intero che rappresenta il mese della data e ora specificata.',
      },
      GETQUARTER: {
        name: 'Ottieni trimestre',
        description:
          'Restituisce un numero intero che rappresenta il trimestre della data e ora specificata.',
      },
      GETSECOND: {
        name: 'Ottieni secondo',
        description:
          'Restituisce un numero intero che rappresenta il secondo della data e ora specificata.',
      },
      GETYEAR: {
        name: 'Ottieni anno',
        description:
          "Restituisce un numero intero che rappresenta l'anno della data e ora specificata.",
      },
      GROWTH: {
        name: 'Crescita',
        description:
          "Calcola la crescita nel tempo. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nAd esempio:\nSe il valore del mese corrente è 12 e il valore del mese precedente era 10, la crescita è del 20% (0,2).\nCalcolo: (12 - 10) / 10 = 0,2.\nSe il valore dell'anno corrente è 80 e il valore dell'anno precedente era 100, la crescita è del -20% (-0,2).\nCalcolo: (80 - 100) / 100 = -0,2.",
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Calcola la crescita dal mese precedente al mese corrente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Calcola la crescita dal trimestre precedente al trimestre corrente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Calcola la crescita dalla settimana precedente alla settimana corrente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          "Calcola la crescita dall'anno precedente all'anno corrente. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.",
      },
      GROWTHRATE: {
        name: 'Tasso di crescita',
        description:
          "Calcola il tasso di crescita nel tempo. La dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nAd esempio:\nSe il valore del mese corrente è 12 e il valore del mese precedente era 10, il tasso di crescita è 12/10 = 120% (1,2).\nCalcolo: 12 / 10 = 1,2.\nSe il valore dell'anno corrente è 80 e il valore dell'anno precedente era 100, la crescita è 80/100 = 80% (0,8).\nCalcolo: 80 / 100 = 0,8.",
      },
      HDIFF: {
        name: 'Differenza ora',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in ore.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
        calculatedDimension: {
          description: 'Restituisce la differenza tra la data di inizio e la data di fine in ore.',
        },
      },
      MNDIFF: {
        name: 'Differenza minuto',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in minuti.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
      },
      MDIFF: {
        name: 'Differenza mese',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in mesi.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
        calculatedDimension: {
          description: 'Restituisce la differenza tra la data di inizio e la data di fine in mesi.',
        },
      },
      MTDAVG: {
        name: 'Media da inizio mese',
        description:
          "Restituisce la media parziale dall'inizio del mese fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni.",
      },
      MTDSUM: {
        name: 'Somma da inizio mese',
        description:
          "Restituisce il totale parziale dall'inizio del mese fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni.",
      },
      NEXT: {
        name: 'Successivo',
        description:
          "Restituisce il membro del periodo di tempo nel campo data spostato in avanti del numero di periodi rispetto al membro corrente.\nQuesta funzione è una funzione solo di ambito.\nL'esempio restituisce il valore di 2 mesi dopo il membro corrente.",
      },
      NOW: {
        name: 'Ora',
        description:
          "Restituisce il valore per il periodo di tempo corrente. Accetta giorni, mesi, trimestri o anni. La funzione Ora richiede di specificare una dimensione della data e il relativo livello e restituisce tutti i membri di quella dimensione che corrispondono al tempo di esecuzione dell'interrogazione corrente.\nNota: questa funzione è una funzione solo di ambito.\nL'esempio restituisce il valore del giorno corrente.",
      },
      PASTDAY: {
        name: 'Giorno precedente',
        description: 'Calcola il valore del giorno precedente.',
        forms: {
          '1': 'Restituisce il valore di data del giorno precedente.',
        },
      },
      PASTMONTH: {
        name: 'Mese precedente',
        description:
          'Calcola il valore dello stesso periodo del mese precedente.\nAd esempio:\nSe si sta cercando in un giorno specifico, viene visualizzato il valore dello stesso giorno del mese precedente.',
        forms: {
          '1': 'Restituisce il valore di data dello stesso periodo del mese precedente.',
        },
      },
      PASTQUARTER: {
        name: 'Trimestre precedente',
        description:
          'Calcola il valore dello stesso periodo del trimestre precedente.\nAd esempio:\nSe si sta cercando in un giorno specifico, viene visualizzato il valore dello stesso giorno del trimestre precedente.\nSe si sta cercando in un mese specifico, viene visualizzato il valore dello stesso mese del trimestre precedente.',
        forms: {
          '1': 'Restituisce il valore di data dello stesso periodo del trimestre precedente.',
        },
      },
      PASTWEEK: {
        name: 'Settimana precedente',
        description: 'Calcola il valore dello stesso periodo della settimana precedente.',
        forms: {
          '1': 'Restituisce il valore di data dello stesso periodo della settimana precedente.',
        },
      },
      PASTYEAR: {
        name: 'Anno precedente',
        description:
          "Calcola il valore dello stesso periodo dell'anno precedente.\nAd esempio:\nSe si sta cercando in un giorno specifico, viene visualizzato il valore dello stesso giorno dell'anno precedente.\nSe si sta cercando in un mese specifico, viene visualizzato il valore dello stesso mese dell'anno precedente.",
        forms: {
          '1': "Restituisce il valore di data dello stesso periodo dell'anno precedente.",
        },
      },
      PREV: {
        name: 'Precedente',
        description:
          "Restituisce il membro del periodo di tempo nel campo data spostato indietro del numero di periodi rispetto al membro corrente. Questa funzione è una funzione solo di ambito.\nL'esempio restituisce il valore di 2 mesi prima.",
      },
      QDIFF: {
        name: 'Differenza trimestre',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in trimestri.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
      },
      QTDAVG: {
        name: 'Media da inizio trimestre',
        description:
          "Restituisce la media parziale dall'inizio del trimestre fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni.",
      },
      QTDSUM: {
        name: 'Somma da inizio trimestre',
        description:
          "Restituisce il totale parziale dall'inizio del trimestre fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni.",
      },
      SDIFF: {
        name: 'Differenza secondo',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in secondi.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
      },
      TODATETIME: {
        name: 'Converti in data e ora',
        description:
          "Converte un valore di testo in data e ora.\nI formati accettati sono:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nSe l'ora viene omessa, viene impostata su 00:00:00.",
      },
      WTDAVG: {
        name: 'Media da inizio settimana',
        description:
          "Restituisce la media parziale dall'inizio della settimana fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni, trimestri o mesi.",
      },
      WTDSUM: {
        name: 'Somma da inizio settimana',
        description:
          "Restituisce il totale parziale dall'inizio della settimana fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.\nRestituisce 0 se la risoluzione temporale attiva è anni, trimestri o mesi.",
      },
      YDIFF: {
        name: 'Differenza anno',
        description:
          "Restituisce la differenza tra la data di inizio e la data di fine in anni.\nIn una misura, racchiuderla in un'aggregazione, ad esempio AVG.",
        calculatedDimension: {
          description: 'Restituisce la differenza tra la data di inizio e la data di fine in anni.',
        },
      },
      YTDAVG: {
        name: 'Media da inizio anno',
        description:
          "Restituisce la media parziale dall'inizio dell'anno fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.",
      },
      YTDSUM: {
        name: 'Somma da inizio anno',
        description:
          "Restituisce il totale parziale dall'inizio dell'anno fino al membro del periodo di tempo corrente.\nLa dimensione temporale da utilizzare è determinata dalla risoluzione temporale del widget/cruscotto.",
      },
      ALL: {
        name: 'Tutto',
        description: "Ignora l'ambito impostato sulla dimensione.",
        note: "L'esempio restituisce le vendite di tutti i paesi, indipendentemente dalla selezione del filtro Country.",
      },
      CASE: {
        name: 'CASE',
        description:
          'Restituisce il risultato della prima condizione valutata come vera.\nSe nessuna condizione è vera, viene restituito il risultato ELSE, se definito.',
      },
      IF: {
        name: 'If',
        description:
          'Restituisce "valore se vero" se la condizione è vera e "valore se falso" se la condizione è falsa. Supporta dichiarazioni condizionali annidate.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          "Restituisce vero se l'espressione non contiene dati (null). Può essere utilizzata come condizione nella scrittura di dichiarazioni condizionali.",
        calculatedDimension: {
          description:
            "Restituisce vero se l'espressione è vuota (null) e falso se contiene un valore. Da usare solo nella condizione di un'istruzione CASE WHEN o IF.",
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          "Restituisce vero se l'espressione contiene un valore e falso se è vuota (null). Da usare solo nella condizione di un'istruzione CASE WHEN o IF.",
      },
      BETWEEN: {
        name: 'Compreso tra',
        description:
          "Restituisce vero se l'espressione è maggiore o uguale al limite inferiore e minore o uguale al limite superiore, altrimenti falso. Entrambi gli estremi sono inclusi. Funziona con campi numerici e di data; restituisce falso se il limite inferiore è maggiore del limite superiore. Da usare solo nella condizione di un'istruzione CASE WHEN o IF.",
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          "Restituisce la prima espressione che ha un valore (non è Null), controllando da sinistra a destra. Se sono tutte vuote (Null), restituisce Null. Funziona con campi numerici, di testo e di data; tutti gli argomenti devono essere dello stesso tipo. Solo l'ultimo argomento può essere un valore costante.",
      },
      ORDERING: {
        name: 'Ordinamento',
        description:
          'Restituisce la posizione di ogni riga, 1, 2, 3…, come se le righe fossero ordinate in base alle espressioni specificate in ordine crescente.',
        note: "Moltiplicare per -1 per ordinare in senso decrescente; in caso di parità decide l'espressione successiva. Tutte le espressioni devono essere aggregate. Usata soprattutto come ordinamento in RDOUBLE e RINT.",
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          "Invia le aggregazioni a R, esegue l'espressione R su di esse e restituisce un numero decimale per ogni riga.\nNell'espressione R, args[[1]] è la prima aggregazione, args[[2]] la seconda e così via; il codice deve restituire un valore per riga. L'argomento ordinamento, creato con ORDERING(…), ordina le righe prima che vengano inviate a R; può essere omesso.",
        forms: {
          '1': "ricicla: TRUE riutilizza il risultato memorizzato nella cache, FALSE esegue di nuovo l'espressione R; TRUE per impostazione predefinita. Usare FALSE quando l'espressione R è casuale.",
        },
      },
      RINT: {
        name: 'Rint',
        description:
          "Invia le aggregazioni a R, esegue l'espressione R su di esse e restituisce un numero intero per ogni riga.\nNell'espressione R, args[[1]] è la prima aggregazione, args[[2]] la seconda e così via; il codice deve restituire un valore per riga. L'argomento ordinamento, creato con ORDERING(…), ordina le righe prima che vengano inviate a R; può essere omesso.",
        forms: {
          '1': "ricicla: TRUE riutilizza il risultato memorizzato nella cache, FALSE esegue di nuovo l'espressione R; TRUE per impostazione predefinita. Usare FALSE quando l'espressione R è casuale.",
        },
      },
      RSUM: {
        name: 'Somma parziale',
        description:
          "Totale parziale della misura: ogni riga aggiunge il proprio valore a quello delle righe precedenti, secondo l'ordinamento corrente del widget.\nCon due o più dimensioni in Righe, il totale riparte da zero per ogni valore della dimensione esterna, ad esempio ogni anno.",
        forms: {
          '1': 'continuo: TRUE continua a sommare su tutte le dimensioni in Righe invece di ripartire da zero; FALSE per impostazione predefinita.',
        },
      },
    },
    common: {
      cancel: 'Annulla',
      close: 'Chiudi',
      back: 'Indietro',
      save: 'Salva',
      saving: 'Salvataggio…',
      next: 'Avanti',
      ok: 'OK',
      apply: 'Applica',
      delete: 'Elimina',
      edit: 'Modifica',
      expand: 'Espandi',
      collapse: 'Comprimi',
      duplicate: 'Duplica',
      manage: 'Gestisci',
      tryAgain: 'Riprova',
      showMore: 'Mostra di più',
      showLess: 'Mostra meno',
      notSet: 'Non impostato',
      noDescription: 'Nessuna descrizione',
      untitled: '(Senza titolo)',
      customFormula: 'Formula personalizzata',
    },
    editor: {
      levels: {
        formula: 'Formula',
        editFormula: 'Modifica formula',
        editDetails: 'Modifica dettagli',
        details: 'Dettagli',
        setup: 'Configurazione',
        createFormula: 'Crea formula',
        createNewFormula: 'Crea nuova formula',
        yourFormula: 'La tua formula',
        newFormula: 'Nuova formula',
        saveAsShared: 'Salva come condivisa',
        rankBy: 'Classifica per',
        filter: 'Filtro {{name}}',
      },
      titleBar: {
        backTo: 'Torna a {{name}}',
        backToFormula: 'Torna alla formula',
        backToYourFormula: 'Torna alla tua formula',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'I livelli intermedi',
        showFolded: 'Mostra i livelli intermedi',
      },
      errors: {
        saveFailed: 'Impossibile salvare la formula.',
        duplicateFailed: 'Impossibile duplicare la formula.',
        nameTaken: 'Esiste già una formula denominata «{{name}}».',
      },
      placeholder: {
        measure: 'Inizia a digitare la tua espressione...',
        calculatedDimension: 'es. {{example}}',
      },
      loading: "Caricamento dell'editor di formule",
      resizePreview: "Ridimensiona l'anteprima dei risultati",
    },
    formulaCard: {
      toolbar: {
        title: 'Formula',
        undo: 'Annulla (Ctrl+Z)',
        redo: 'Ripeti (Ctrl+Y)',
        format: 'Formatta la formula',
      },
      status: {
        valid: 'Valida',
        empty: 'Formula vuota',
        errorCount_one: '{{count}} errore',
        errorCount_few: '{{count}} errori',
        errorCount_many: '{{count}} errori',
        errorCount_other: '{{count}} errori',
        errorWithMore_one: '{{message}} (+{{count}} altro)',
        errorWithMore_few: '{{message}} (+{{count}} altri)',
        errorWithMore_many: '{{message}} (+{{count}} altri)',
        errorWithMore_other: '{{message}} (+{{count}} altri)',
        invalidFormula: 'Formula non valida.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Funzioni',
        columns: 'Colonne',
        sharedFormulas: 'Formule condivise',
        sharedFormulasCompact: 'Formule',
      },
      functions: {
        search: 'Cerca funzioni',
        noMatch: 'Nessuna funzione corrisponde a <query></query>',
        noMatchHint:
          'La ricerca include il nome della funzione, la sua parola chiave e il suo gruppo.',
      },
      columns: {
        search: 'Cerca colonne',
        noMatch: 'Nessuna colonna trovata',
        aggregationsFor: 'Aggregazioni per {{table}} {{column}}',
      },
      shared: {
        search: 'Cerca formule condivise',
        none: 'Non ci sono ancora formule condivise.',
        noMatch: 'Nessuna formula condivisa corrisponde a <query></query>',
        editing: 'In modifica',
        manageFormula: 'Gestisci {{name}}',
      },
    },
    functionCard: {
      previousForm: 'Sintassi precedente',
      nextForm: 'Sintassi successiva',
      formOf: '{{current}} di {{total}}',
      example: 'Esempio',
    },
    preview: {
      title: 'Anteprima dei risultati',
      placeholder: 'Inserisci una formula per vederne il risultato',
      queryError: 'Impossibile eseguire la formula (verifica la connessione ai dati)',
      queryErrorReason: 'Impossibile eseguire la formula: {{reason}}',
      noValues: 'La formula non restituisce alcun valore',
      valueCount_one: '{{count}} valore',
      valueCount_few: '{{count}} valori',
      valueCount_many: '{{count}} valori',
      valueCount_other: '{{count}} valori',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} di {{total}}',
      previousPage: 'Pagina precedente',
      nextPage: 'Pagina successiva',
    },
    ai: {
      prompt: {
        label: "Descrivi la formula che l'IA deve generare",
        placeholder: 'Descrivi cosa vuoi calcolare…',
        generate: 'Genera',
        generating: 'Generazione in corso…',
        generatingFrom: 'Generazione a partire da «{{prompt}}»…',
        stop: 'Interrompi',
      },
      suggestion: {
        title: 'Suggerimento IA',
        notInserted: 'Non ancora inserito · sola lettura',
        accept: 'Accetta',
        reject: 'Rifiuta',
        rejectHint: 'Rifiuta — ripristina la formula precedente alla richiesta',
      },
      explain: {
        button: 'Spiega',
        hint: 'Spiega la formula corrente',
        hintEmpty: 'Scrivi prima una formula da spiegare',
        title: 'Come funziona questa formula',
        busy: 'Spiegazione in corso…',
        close: 'Chiudi la spiegazione',
      },
      errors: {
        requestFailed: "La richiesta all'IA non è riuscita.",
        notConnected: "Non connesso a un'istanza Sisense.",
        quotaExhausted: "La quota di utilizzo dell'IA per questa istanza è esaurita.",
        serviceStatus: 'Il servizio IA ha restituito lo stato "{{status}}".',
        emptyResponse: 'Il servizio IA ha restituito una risposta vuota.',
      },
    },
    engine: {
      completions: 'Suggerimenti',
      selectionDeleted: 'Selezione eliminata',
    },
    token: {
      name: {
        label: 'Rinomina questo token',
        hint: 'Il nome con cui appare questo token. Ciò a cui fa riferimento non cambia mai.',
      },
      rename: 'Rinomina',
      detach: 'Scollega',
      table: 'Tabella',
      column: 'Colonna',
      aggregation: {
        label: 'Aggregazione',
        hint: 'Come questo token legge la colonna. Modificarla non cambia la formula.',
      },
      filter: {
        label: 'Filtro',
        add: 'Aggiungi filtro',
        edit: 'Modifica filtro',
        remove: 'Rimuovi filtro',
      },
    },
    columns: {
      ungroupedTable: 'Colonne',
      aggregationGroup: {
        continuous: 'Continuo',
        aggregated: 'Aggregato',
      },
      aggregation: {
        allItems: 'Tutti gli elementi',
        sum: 'Somma',
        countAll: 'Conta tutti',
        countUnique: 'Conta unici',
        min: 'Min',
        max: 'Max',
        average: 'Media',
        median: 'Mediana',
        variance: 'Varianza',
        standardDeviation: 'Deviazione standard',
        years: 'Anni',
        quarters: 'Trimestri',
        months: 'Mesi',
        weeks: 'Settimane',
        days: 'Giorni',
        countOfYears: 'N° di anni',
        countOfQuarters: 'N° di trimestri',
        countOfMonths: 'N° di mesi',
        countOfWeeks: 'N° di settimane',
        countOfDays: 'N° di giorni',
        time: 'Ora',
        everyMinute: 'Ogni minuto',
        roundTo15Min: 'Arrotonda a 15 min',
        roundTo30Min: 'Arrotonda a 30 min',
        hours: 'Ore',
      },
    },
    filter: {
      scope:
        'Filtra solo i dati letti da <name>{{name}}</name> in questa formula; il resto della formula non viene filtrato.',
      waitingForRanking: 'Per applicare, scegli in base a cosa classificare {{name}}.',
      appliesToTokenOnly: 'Si applica solo a questo token',
      rankedBy: {
        editFormula: 'Modifica formula di classificazione',
        byFormula:
          'Classifica {{name}} in base alla formula sopra — un campo scelto la sostituisce',
        byField:
          "Classifica {{name}} in base al campo scelto — Altro… per un'altra aggregazione, fx per una formula",
      },
    },
    validation: {
      unclosedBracket: 'Parentesi quadra non chiusa',
      unmatchedBracket: '"]" senza corrispondenza',
      unmatchedParenthesis: '")" senza corrispondenza',
      unclosedParenthesis: 'Parentesi non chiusa',
      unknownFunction: 'Funzione sconosciuta "{{name}}"',
      notInMeasure: '{{name}} non è disponibile in una misura',
      notInCalculatedDimension: '{{name}} non è disponibile in una dimensione calcolata',
      unknownColumn: 'Colonna sconosciuta [{{name}}]',
      bareColumn: '{{name}} è una colonna. Scrivila come [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Nome',
        formula: 'Formula',
        description: 'Descrizione',
        aiContext: 'Contesto IA',
        optional: '(facoltativo)',
      },
      save: {
        namePlaceholder: 'es. Crescita dei ricavi anno su anno',
        descriptionPlaceholder: 'Descrivi cosa calcola questa formula e quando usarla…',
        aiContextPlaceholder:
          'Spiega alle funzionalità IA cosa significa questa formula, i suoi limiti e quando preferirla…',
        nameRequired: 'Il nome è obbligatorio.',
        nameTooShort_one: 'Usa almeno {{count}} carattere.',
        nameTooShort_few: 'Usa almeno {{count}} caratteri.',
        nameTooShort_many: 'Usa almeno {{count}} caratteri.',
        nameTooShort_other: 'Usa almeno {{count}} caratteri.',
        nameTooLong_one: 'Usa al massimo {{count}} carattere.',
        nameTooLong_few: 'Usa al massimo {{count}} caratteri.',
        nameTooLong_many: 'Usa al massimo {{count}} caratteri.',
        nameTooLong_other: 'Usa al massimo {{count}} caratteri.',
        nameTaken: 'Esiste già una formula denominata «{{name}}» in {{dataSource}}.',
        charactersLeft_one: '{{count}} carattere rimanente',
        charactersLeft_few: '{{count}} caratteri rimanenti',
        charactersLeft_many: '{{count}} caratteri rimanenti',
        charactersLeft_other: '{{count}} caratteri rimanenti',
        charactersOver_one: '{{count}} carattere oltre il limite',
        charactersOver_few: '{{count}} caratteri oltre il limite',
        charactersOver_many: '{{count}} caratteri oltre il limite',
        charactersOver_other: '{{count}} caratteri oltre il limite',
      },
      setup: {
        type: 'Tipo',
        measure: 'Misura',
        measureLine: 'Calcolata su molte righe — un totale, una media, un conteggio.',
        calculatedDimension: 'Dimensione calcolata',
        calculatedDimensionLine:
          'Calcolata per ogni riga — un valore in base a cui raggruppare o filtrare.',
        example: 'Esempio',
        dataSource: 'Origine dati',
        searchPlaceholder: 'Cerca origini dati',
        dataSources: 'Origini dati',
        loading: 'Caricamento delle origini dati',
        loadFailed: 'Impossibile caricare le origini dati.',
        noDataSources:
          'Non esiste alcuna origine dati su cui puoi creare una formula. Chiedi a un amministratore di condividerne una con te.',
        noMatch: 'Nessuna origine dati corrisponde a «{{query}}».',
        live: 'Live',
      },
      manage: {
        label: 'Gestisci {{name}}',
        editFormula: 'Modifica formula condivisa',
        details: 'Dettagli',
        editDetails: 'Modifica dettagli',
        deleteFormula: 'Elimina formula',
        duplicating: 'Duplicazione…',
      },
      modified: {
        on: 'Modificata il {{date}}',
      },
      usedIn: {
        title: 'Utilizzata in',
        titleWithTotal: 'Utilizzata in ({{total}})',
        dashboard: 'Dashboard',
        widget: 'Widget',
        sharedFormula: 'Formula condivisa',
        alert: 'Avviso',
        open: 'Apri {{name}} in una nuova scheda',
        loading: 'Caricamento dei riferimenti',
        loadFailed: 'Impossibile caricare gli elementi che fanno riferimento a questa formula.',
        notUsed: 'Non ancora utilizzata.',
        alerts: 'Avvisi',
        hiddenFormulas_one: '{{count}} altra senza accesso',
        hiddenFormulas_few: '{{count}} altre senza accesso',
        hiddenFormulas_many: '{{count}} altre senza accesso',
        hiddenFormulas_other: '{{count}} altre senza accesso',
        hiddenDashboards_one: '{{count}} altra dashboard senza accesso',
        hiddenDashboards_few: '{{count}} altre dashboard senza accesso',
        hiddenDashboards_many: '{{count}} altre dashboard senza accesso',
        hiddenDashboards_other: '{{count}} altre dashboard senza accesso',
        hiddenAlerts_one: '{{count}} altro avviso senza accesso',
        hiddenAlerts_few: '{{count}} altri avvisi senza accesso',
        hiddenAlerts_many: '{{count}} altri avvisi senza accesso',
        hiddenAlerts_other: '{{count}} altri avvisi senza accesso',
      },
      delete: {
        title: 'Elimina formula condivisa',
        checking: 'Verifica degli utilizzi in corso…',
        body: 'La formula <name></name> verrà rimossa dalla libreria. Questa operazione non può essere annullata.',
        notUsed: 'Non è utilizzata in nessuna dashboard, widget, avviso o altra formula condivisa.',
        usageUnknown:
          'Impossibile verificare dove è utilizzata. Ogni elemento che la utilizza manterrà una copia della definizione attuale.',
        deleting: 'Eliminazione…',
        failed: 'Impossibile eliminare la formula. Riprova.',
      },
      duplicate: {
        copyName: 'Copia di {{name}}',
        copyNameNumbered: 'Copia di {{name}} ({{number}})',
      },
      off: {
        message:
          "Le formule condivise sono disattivate. Chiedi all'amministratore Sisense di attivarle.",
      },
      errors: {
        noConnection:
          "Le formule condivise richiedono una connessione a un'istanza Sisense e un'origine dati.",
        turnedOff: 'Le formule condivise sono disattivate su questa istanza Sisense.',
      },
    },
    usage: {
      dashboards_one: '{{count}} dashboard',
      dashboards_few: '{{count}} dashboard',
      dashboards_many: '{{count}} dashboard',
      dashboards_other: '{{count}} dashboard',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widget',
      widgets_many: '{{count}} widget',
      widgets_other: '{{count}} widget',
      formulas_one: '{{count}} altra formula condivisa',
      formulas_few: '{{count}} altre formule condivise',
      formulas_many: '{{count}} altre formule condivise',
      formulas_other: '{{count}} altre formule condivise',
      alerts_one: '{{count}} avviso',
      alerts_few: '{{count}} avvisi',
      alerts_many: '{{count}} avvisi',
      alerts_other: '{{count}} avvisi',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} e {{item}}',
      usedInKeepsCopy:
        'È utilizzata in {{groups}}. Ognuno di essi manterrà una copia della definizione attuale e non riceverà più gli aggiornamenti di questa formula.',
      reach_one: 'Le modifiche si applicano a {{count}} elemento che la utilizza',
      reach_few: 'Le modifiche si applicano a tutti i {{count}} elementi che la utilizzano',
      reach_many: 'Le modifiche si applicano a tutti i {{count}} elementi che la utilizzano',
      reach_other: 'Le modifiche si applicano a tutti i {{count}} elementi che la utilizzano',
      reachUnknown: 'Le modifiche si applicano ovunque sia utilizzata',
    },
  },
};

export default [
  {
    language: 'it-IT',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
