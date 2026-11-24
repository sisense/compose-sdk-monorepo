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
    chartInvalidProps: 'Props del grafico non valide per il tipo di grafico: {{chartType}}',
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
          unlock:
            "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard lo sbloccherà.",
          makeRegular:
            "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard lo convertirà in filtro normale.",
          includeAll:
            "Non è possibile configurare un widget filtro con le stesse impostazioni. L'aggiunta di questo filtro alla dashboard lo convertirà in filtro «Includi tutto».",
        },
        changes: {
          unlock: 'lo sbloccherà',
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
      untitled: 'Senza titolo',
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
        format: 'Formatta la formula (Shift+Alt+F)',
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
      valueKind: {
        number: 'numero',
        boolean: 'vero o falso',
      },
    },
    preview: {
      title: 'Anteprima dei risultati',
      placeholder: 'Inserisci una formula per vederne il risultato',
      queryError: 'Impossibile eseguire la formula (verifica la connessione ai dati)',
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
        showAll: 'Mostra tutti ({{total}})',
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
