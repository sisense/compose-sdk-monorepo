/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Spanish language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'El contexto de Sisense no está inicializado',
    restApiNotReady: 'La API REST no está inicializada',
    componentRenderError: 'No se puede renderizar el componente',
    sisenseContextNoAuthentication: 'No se especificó el método de autenticación',
    chartNoSisenseContext:
      'No se encontró el contexto de Sisense para el gráfico. Para solucionarlo, envuelva el componente con un proveedor de contexto de Sisense o proporcione un conjunto de datos existente mediante props.',
    widgetByIdNoSisenseContext:
      'No se encontró el contexto de Sisense para el widget del panel. Para solucionarlo, envuelva el componente con un proveedor de contexto de Sisense.',
    widgetByIdInvalidIdentifier:
      'No se pudo recuperar el widget {{widgetOid}} del panel {{dashboardOid}}. ' +
      'Asegúrese de que el widget del panel existe y es accesible.',
    dashboardWidgetsInvalidIdentifiers:
      'No se pudieron recuperar los widgets del panel {{dashboardOid}}. ' +
      'Asegúrese de que el panel existe y es accesible.',
    dashboardWidgetQuery: {
      widgetNotFound: 'El widget {{widgetId}} no está en el panel',
      unsupportedWidgetType:
        'El widget {{widgetId}} de tipo {{widgetType}} no tiene consulta: solo los gráficos y las tablas dinámicas la tienen',
    },
    executeQueryNoSisenseContext:
      'No se encontró el contexto de Sisense para la ejecución de consultas. Para solucionarlo, envuelva el componente con un proveedor de contexto de Sisense.',
    executeQueryNoDataSource: 'No se proporcionó dataSource para ejecutar la consulta',
    dataOptions: {
      noDimensionsAndMeasures:
        'No se encontraron dimensiones ni medidas. Las opciones de datos deben tener al menos una dimensión o medida.',
      attributeNotFound: 'El atributo "{{attributeName}}" no se encontró en los datos',
      measureNotFound: 'La medida "{{measureName}}" no se encontró en los datos',
      filterAttributeNotFound:
        'El atributo de filtro "{{attributeName}}" no se encontró en los datos',
      highlightAttributeNotFound:
        'El atributo de resaltado "{{attributeName}}" no se encontró en los datos',
    },
    optionsTranslation: {
      invalidStyleOptions: "Opciones de estilo no válidas para el gráfico '{{chartType}}'",
      invalidInternalDataOptions:
        "Las opciones de datos no se convirtieron correctamente para el gráfico '{{chartType}}'",
    },
    themeNotFound: 'No se encontró el tema con oid {{themeOid}} en el entorno de Sisense conectado',
    paletteNotFound:
      "No se encontró la paleta '{{paletteName}}' en el entorno de Sisense conectado",
    chartTypeNotSupported: 'El tipo de gráfico {{chartType}} no es compatible',
    chartInvalidProps: 'Props de gráfico no válidos para el tipo de gráfico: {{chartType}}',
    unsupportedWidgetType:
      'No se pueden extraer las props para el tipo de widget no compatible - {{widgetType}}',
    dashboardInvalidIdentifier:
      'No se pudo recuperar el panel {{dashboardOid}}. Asegúrese de que el panel existe y es accesible para el usuario actual.',
    sharedFormula: {
      identifierExpected:
        'No se pudo recuperar la fórmula compartida. Proporcione oid o tanto name como datasource. ' +
        'Valores proporcionados: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'No se pudo obtener la fórmula compartida por oid {{oid}}',
      failedToFetchByName:
        'No se pudo obtener la fórmula compartida por name {{name}} y dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: El widget no se puede transformar a DTO debido a una propiedad incompleta ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: No se admite guardar el widget de tipo {{chartType}}',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: El widget Pivot no es compatible con el método {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: El widget de texto no es compatible con el método {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Solo el widget de tabla es compatible con el método {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Solo el widget Pivot es compatible con el método {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Solo el widget de texto es compatible con el método {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Solo el widget personalizado es compatible con el método {{methodName}}',
      unsupportedWidgetType: 'Tipo de widget no compatible: {{widgetType}}',
      unsupportedFusionWidgetType: 'Tipo de widget Fusion no compatible: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'La relación de filtros contiene un filtro {{filterGuid}} que no se pudo encontrar en los filtros proporcionados',
    invalidFilterType: 'Tipo de filtro no válido. Esperado: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "El nivel de fecha y hora 'seconds' no es compatible con esta fuente de datos",
    missingMenuRoot: 'Falta la raíz del menú inicializada',
    missingModalRoot: 'Falta la raíz modal inicializada',
    missingDataSource:
      "Falta el valor 'dataSource'. Debe proporcionarse explícitamente o se debe especificar un 'defaultDataSource' en el proveedor de contexto de Sisense.",
    incorrectOnDataReadyHandler:
      "El controlador 'onDataReady' debe devolver un objeto de datos válido",
    emptyModel: 'Modelo vacío',
    missingMetadata: 'Faltan metadatos',
    missingModelTitle: 'Falta el título del modelo',
    httpClientNotFound: 'No se encontró HttpClient.',
    serverSettingsNotLoaded: 'Error al cargar la configuración del servidor',
    requiredColumnMissing: 'Falta una columna requerida. {{hint}}',
    unexpectedChartType: 'Tipo de gráfico inesperado: {{chartType}}',
    noRowNumColumn: 'Los datos no tienen columna row num: {{columnName}}',
    tickIntervalCalculationFailed:
      'No se pudo calcular el intervalo de marcas. Intente especificar la granularidad de fecha y hora.',
    polarChartDesignOptionsExpected:
      'Se esperan opciones de diseño de gráfico polar para el gráfico polar',
    polarChartDesignOptionsNotExpected:
      'No se esperan opciones de diseño de gráfico polar para gráfico no polar',
    indicatorInvalidRelativeSize:
      'Opciones de tamaño relativo no válidas para el gráfico de indicador',
    unsupportedMapType: 'Tipo de mapa no compatible: {{mapType}}',
    mapLoadingFailed: 'Error al cargar el mapa',
    cascadingFilterOriginalNotFound:
      'Error al reensamblar los filtros en cascada. No se encontró el filtro en cascada original',
    dashboardLoadFailed: 'Error al cargar el panel. {{error}}',
    widgetLoadFailed: 'Error al cargar el widget. {{error}}',
    failedToAddWidget: 'Error al agregar el widget al panel',
    widgetEmptyResponse: 'Respuesta vacía para el widget con oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Operador incorrecto: {{operator}}',
    synchronizedFilterInvalidProps:
      'El hook `useSynchronizedFilter` debe tomar al menos uno de [non-null `filterFromProps`] o [función `createEmptyFilter`]',
    unexpectedCacheValue: 'Valor de caché inesperado',
    notAMembersFilter: 'El filtro no es un MembersFilter',
    drilldownNoInitialDimension:
      'Se debe especificar la dimensión inicial para usar drilldown con componentes personalizados',
    otherWidgetTypesNotSupported: 'Otros tipos de widgets aún no son compatibles',
    dataBrowser: {
      dimensionNotFound: 'No se encontró la dimensión con id {{dimensionId}}',
      attributeNotFound: 'No se encontró el atributo con id {{attributeId}}',
    },
    addFilterPopover: {
      noDataSources:
        'No hay fuentes de datos disponibles. Intente definir `dataSource` en los widgets o `defaultDataSource` a nivel de panel.',
    },
    tabberInvalidConfiguration: 'La configuración del widget Tabber no es válida',
  },
  notifications: {
    dismiss: 'Descartar notificación',
    auth: {
      sessionExpiredTitle: 'Sesión expirada',
      sessionExpiredMessage: 'Su sesión ha expirado. Inicie sesión de nuevo para continuar.',
      authenticationFailedTitle: 'Error de autenticación',
      authenticationFailedMessage:
        'La instancia de Sisense rechazó las credenciales proporcionadas.',
    },
    permission: {
      forbiddenTitle: 'Acceso denegado',
      forbiddenMessage: 'No tiene permiso para acceder a estos datos.',
    },
    network: {
      unreachableTitle: 'Problema de conexión',
      unreachableMessage: 'No se pudo conectar con la instancia de Sisense.',
    },
    server: {
      errorTitle: 'Error del servidor',
      errorMessage: 'La instancia de Sisense devolvió un error. Inténtelo de nuevo más tarde.',
    },
    general: {
      requestFailedTitle: 'Solicitud fallida',
      requestFailedMessage: 'Una solicitud a la instancia de Sisense ha fallado.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'No hay resultados',
  filters: 'Filtros',
  cancel: 'Cancelar',
  includeAll: 'Incluir todo',
  formatting: {
    number: {
      abbreviations: {
        thousand: 'M',
        million: 'MM',
        billion: 'B',
        trillion: 'T',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'Todos los elementos',
    equals: 'Igual a {{val}}',
    notEquals: 'No igual a {{val}}',
    lessThan: 'Menor que {{val}}',
    lessThanOrEqual: 'Menor o igual que {{val}}',
    greaterThan: 'Mayor que {{val}}',
    greaterThanOrEqual: 'Mayor o igual que {{val}}',
    between: 'Entre {{valA}} y {{valB}}',
    notBetween: 'No entre {{valA}} y {{valB}}',
    top: 'Top {{valA}} por {{valB}}',
    bottom: 'Últimos {{valA}} por {{valB}}',
    is: 'Es {{val}}',
    isNot: 'No es {{val}}',
    contains: 'Contiene {{val}}',
    notContains: `No contiene {{val}}`,
    startsWith: 'Comienza con {{val}}',
    notStartsWith: `No comienza con {{val}}`,
    endsWith: 'Termina con {{val}}',
    notEndsWith: `No termina con {{val}}`,
    like: 'Es como {{val}}',
    byMeasure: 'Por medida',
    by: 'por',
  },
  dateFilter: {
    last: 'Último',
    next: 'Siguiente',
    from: 'Desde',
    to: 'Hasta',
    count: 'Recuento',
    select: 'Seleccionar',
    today: 'Hoy',
    days: 'Días',
    weeks: 'Semanas',
    months: 'Meses',
    quarters: 'Trimestres',
    years: 'Años',
    earliestDate: 'Fecha más temprana',
    latestDate: 'Fecha más tardía',
    todayOutOfRange: 'Hoy está fuera del rango de fechas disponible',
    dateRange: {
      fromTo: '{{from}} hasta {{to}}',
      from: 'Desde {{val}}',
      to: 'Hasta {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Bigotes',
      box: 'Caja',
      min: 'Mín.',
      median: 'Mediana',
      max: 'Máx',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'del total',
      of: 'de',
    },
  },
  advanced: {
    tooltip: {
      min: 'Límite inferior',
      max: 'Límite superior',
      forecastValue: 'Valor de pronóstico',
      forecast: 'Pronóstico',
      trend: 'Tendencia',
      trendLocalValue: 'Valor local',
      confidenceInterval: 'Intervalo de confianza',
      trendType: 'Tipo',
      trendDataKey: 'Datos de tendencia',
      trendData: {
        min: 'Mín.',
        max: 'Máx',
        median: 'Mediana',
        average: 'Promedio',
      },
    },
  },
  arearange: {
    tooltip: {
      min: 'Mín.',
      max: 'Máx',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'Establecer filtro',
    },
    dateRange: {
      from: 'Desde',
      to: 'Hasta',
      invertedFrom: 'Debe ser anterior a la fecha de fin',
      invertedTo: 'Debe ser posterior a la fecha de inicio',
    },
    numberRange: {
      minimum: 'Mínimo',
      maximum: 'Máximo',
      notSet: 'Sin definir',
      clear: 'Borrar {{field}}',
    },
    rank: {
      rankedBy: 'Clasificado por {{- field}}',
      rankedByLabel: 'Clasificado por:',
      topBy: 'Top {{valA}} por:',
      bottomBy: 'Últimos {{valA}} por:',
      chooseRankedBy:
        'Elija un campo por el cual clasificar en: Configuración del filtro › Clasificado por',
      direction: 'Dirección de la clasificación',
      count: 'Número de miembros',
    },
    selectedCount: '{{count}} seleccionados',
    allExceptCount: 'Todos excepto {{count}}',
    setupTitle: 'Configurar un widget de filtro',
    setupSubtitle: 'Establezca una dimensión y configure cómo funciona el filtro',
    emptySetup: 'Configurar filtro',
    conditionUnsupported: 'La condición está disponible para campos de texto, numéricos y de fecha',
    dateCondition: {
      onOrBefore: 'En o antes',
      onOrAfter: 'En o después',
      includingCurrent: 'incluyendo actual',
      includingCurrentLabel: 'Incluyendo actual',
      countMin: 'Introduzca un número entero mayor o igual que 1',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} de {{- date}}',
      },
    },
    conditionNotRepresentable: 'Esta condición no se puede editar aquí',
    controls: {
      findInList: 'Buscar en la lista',
      enterValue: 'Ingrese el valor...',
      noMatches: 'Sin coincidencias',
      clearSelection: 'Borrar selección',
      overflowCount: '+{{count}}',
      select: 'Seleccionar',
      selectDateLevel: 'Seleccionar nivel de fecha',
      selectCondition: 'Seleccionar condición',
      selectConnector: 'Seleccionar Y/O',
      addCondition: '+ Añadir condición',
      fillOrRemoveCondition: 'Completar o quitar la condición',
      rangeOrderError: 'El segundo valor debe ser mayor que el primero',
      betweenMin: 'Mínimo',
      betweenMax: 'Máximo',
      increaseCount: 'Aumentar',
      decreaseCount: 'Disminuir',
      selectValues: 'Seleccionar {{level}}',
      clear: 'Borrar',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Opciones de valor',
      moreValues_one: '{{count}} valor más',
      moreValues_few: '{{count}} valores más',
      moreValues_many: '{{count}} valores más',
      moreValues_other: '{{count}} valores más',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Opciones de período',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '{{count}} período más',
      moreFrames_few: '{{count}} períodos más',
      moreFrames_many: '{{count}} períodos más',
      moreFrames_other: '{{count}} períodos más',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'No hay períodos disponibles. Otros filtros ya usan estos niveles de fecha.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Hoy',
        yesterday: 'Ayer',
        tomorrow: 'Mañana',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Esta semana',
          month: 'Este mes',
          quarter: 'Este trimestre',
          year: 'Este año',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Última semana',
          week_few: 'Últimas {{count}} semanas',
          week_many: 'Últimas {{count}} semanas',
          week_other: 'Últimas {{count}} semanas',
          month_one: 'Último mes',
          month_few: 'Últimos {{count}} meses',
          month_many: 'Últimos {{count}} meses',
          month_other: 'Últimos {{count}} meses',
          quarter_one: 'Último trimestre',
          quarter_few: 'Últimos {{count}} trimestres',
          quarter_many: 'Últimos {{count}} trimestres',
          quarter_other: 'Últimos {{count}} trimestres',
          year_one: 'Último año',
          year_few: 'Últimos {{count}} años',
          year_many: 'Últimos {{count}} años',
          year_other: 'Últimos {{count}} años',
          day_few: 'Últimos {{count}} días',
          day_many: 'Últimos {{count}} días',
          day_other: 'Últimos {{count}} días',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Próxima semana',
          week_few: 'Próximas {{count}} semanas',
          week_many: 'Próximas {{count}} semanas',
          week_other: 'Próximas {{count}} semanas',
          month_one: 'Próximo mes',
          month_few: 'Próximos {{count}} meses',
          month_many: 'Próximos {{count}} meses',
          month_other: 'Próximos {{count}} meses',
          quarter_one: 'Próximo trimestre',
          quarter_few: 'Próximos {{count}} trimestres',
          quarter_many: 'Próximos {{count}} trimestres',
          quarter_other: 'Próximos {{count}} trimestres',
          year_one: 'Próximo año',
          year_few: 'Próximos {{count}} años',
          year_many: 'Próximos {{count}} años',
          year_other: 'Próximos {{count}} años',
          day_few: 'Próximos {{count}} días',
          day_many: 'Próximos {{count}} días',
          day_other: 'Próximos {{count}} días',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Esta y la última semana',
          month: 'Este y el último mes',
          quarter: 'Este y el último trimestre',
          year: 'Este y el último año',
        },
        thisAndNext: {
          week: 'Esta y la próxima semana',
          month: 'Este y el próximo mes',
          quarter: 'Este y el próximo trimestre',
          year: 'Este y el próximo año',
        },
      },
    },
    calendar: {
      selectDates: 'Seleccionar fechas',
      multipleDaysHint: 'Puede seleccionar varios días',
      formatError: 'Siga el formato {{- format}}',
      nonexistent: 'Esta fecha no existe',
      chooseDate: 'Elegir fecha',
      chooseDates: 'Elegir fechas',
      previousMonth: 'Mes anterior',
      nextMonth: 'Mes siguiente',
      previousYear: 'Año anterior',
      nextYear: 'Año siguiente',
      openCalendar: 'Abrir calendario',
      clearDate: 'Borrar fecha',
    },
  },
  unsupportedFilterMessage: 'Filtro no compatible (aplicado a la consulta de datos)',
  unsupportedFilter: 'Filtro no compatible {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Borrar selección',
    selectMenuItem: 'Seleccionar',
    unselectMenuItem: 'Deseleccionar',
  },
  customFilterTileMessage: 'filtrado con filtro personalizado',
  filterRelations: {
    and: 'Y',
    or: 'O',
    andOrFormulaApplied: 'Fórmula Y/O aplicada',
  },
  drilldown: {
    drillMenuItem: 'Explorar',
    breadcrumbsAllSuffix: 'Todo',
    breadcrumbsPrev: 'Anterior',
    breadcrumbsNext: 'Siguiente',
    popover: {
      members: 'Miembros',
      table: 'Tabla',
      column: 'Columna',
    },
  },
  widgetHeader: {
    addTitle: 'Agregar título',
    info: {
      details: 'Detalles del widget',
      tooltip: 'Haga clic para ver los detalles completos',
    },
    chartTableToggle: {
      switchToTable: 'Cambiar a tabla',
      switchToChart: 'Cambiar a gráfico',
    },
    menu: {
      deleteWidget: 'Eliminar widget',
      duplicateWidget: 'Duplicar widget',
      renameWidget: 'Renombrar widget',
      distributeEqualWidth: 'Distribuir equitativamente en esta fila',
      download: 'Descargar',
      csvFile: 'Archivo CSV',
      excelFile: 'Archivo Excel',
      repeatRowsRecommended: 'Repetir filas (Recomendado)',
      mergeRows: 'Fusionar filas',
    },
  },
  customWidgets: {
    registerPrompt:
      'Tipo de widget personalizado desconocido: {{customWidgetType}}. Por favor, registre este widget personalizado.',
  },
  narrativeWidget: {
    generate: 'Generar narrativa',
    regenerate: 'Volver a generar',
    retry: 'Reintentar generación',
    disclaimer: 'El contenido está impulsado por IA, por lo que pueden ocurrir errores.',
    updatedAt: 'Actualizado {{timestamp}}',
    copy: 'Copiar al portapapeles',
    copied: 'Copiado',
    creditsUsed: 'Se ha utilizado el {{usagePercentage}}% de los créditos de IA.',
    aiContextHint: 'Para un mejor rendimiento,<br/>añada <strong>Contexto de IA</strong>',
    noDataTitle: 'No hay datos del panel disponibles',
    noDataDescription: 'Cuando los datos del panel estén disponibles, podrá generar una narrativa.',
    failedTitle: 'No se ha podido generar la narrativa',
    failedDescription:
      'Vuelva a intentarlo más tarde. Si el problema persiste, comuníquese con su administrador.',
    widgetUnavailable: 'El widget ya no está disponible.',
  },
  ai: {
    analyticsChatbot: 'Chatbot de análisis',
    dataTopics: 'Temas de datos',
    chatbotDescription:
      'El chatbot de análisis está diseñado para ayudarle a interactuar con sus datos usando lenguaje natural.',
    topicSelectPrompt: 'Seleccione un tema que le gustaría explorar:',
    preview: 'Vista previa',
    clearHistoryPrompt: '¿Desea borrar este chat?',
    config: {
      inputPromptText: 'Haga una pregunta o escriba "/" para obtener ideas',
      welcomeText:
        '¡Bienvenido al Asistente de Análisis! Puedo ayudarle a explorar y obtener información de sus datos.',
      suggestionsWelcomeText: 'Algunas preguntas que puede tener:',
    },
    buttons: {
      insights: 'Información',
      correctResponse: 'Respuesta correcta',
      incorrectResponse: 'Respuesta incorrecta',
      clearChat: 'Borrar chat',
      refresh: 'Actualizar',
      readMore: 'Mostrar más',
      collapse: 'Contraer',
      yes: 'Sí',
      no: 'No',
      seeMore: 'Ver más',
      generateNarrative: 'Generar narrativa de IA',
      hideNarrative: 'Ocultar narrativa de IA',
    },
    disclaimer: {
      poweredByAi:
        'El contenido está impulsado por IA, por lo que pueden ocurrir sorpresas y errores.',
      rateRequest: '¡Por favor, califique las respuestas para que podamos mejorar!',
    },
    errors: {
      chatUnavailable: 'Chat no disponible. Por favor, intente de nuevo más tarde.',
      fetchHistory: 'Algo salió mal y no pudimos recuperar el hilo del chat. ¡Empecemos de nuevo!',
      recommendationsNotAvailable:
        'Las recomendaciones no están disponibles en este momento. Intente de nuevo en unos minutos.',
      insightsNotAvailable: 'No hay información disponible.',
      VectorDBEmptyResponseError:
        'La configuración de IA no está lista, por favor espere unos minutos e intente de nuevo.',
      LlmBadConfigurationError:
        'La configuración de LLM es incorrecta. Comuníquese con su administrador para actualizar la configuración del proveedor de LLM.',
      ChartTypeUnsupportedError: 'El tipo de gráfico solicitado no es compatible.',
      BlockedByLlmContentFiltering:
        'Esta pregunta está bloqueada por nuestra política de gestión de contenido. Por favor, intente hacer una pregunta diferente.',
      LlmContextLengthExceedsLimitError:
        'Parece que ha alcanzado el límite de longitud del mensaje, por favor borre esta conversación.',
      UserPromptExeedsLimitError:
        'La solicitud excede el límite. Reformule su pregunta y use una solicitud más corta.',
      unexpectedChatResponse:
        'Vaya, algo salió mal. Por favor, intente de nuevo más tarde o intente hacer una pregunta diferente.',
      unexpected: 'Vaya, algo salió mal. Por favor, intente de nuevo más tarde.',
      unknownResponse: 'Se recibió un responseType desconocido, respuesta sin procesar=',
      invalidInput: 'Entrada no válida',
      noAvailableDataTopics:
        'Ninguno de los modelos de datos o perspectivas proporcionados está disponible',
      failedToFetchCreditBalance: 'No se pudo obtener el saldo de créditos',
    },
    quota: {
      exceededErrorTitle: 'Las respuestas de IA no están disponibles actualmente.',
      exceededErrorDescription:
        'Ha alcanzado la cuota mensual de IA de su empresa. La cuota se renovará automáticamente en su próximo ciclo de uso mensual.',
      warningDescription:
        'Ha utilizado el {{usagePercentage}}% de la cuota mensual de IA de su empresa.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Años en {{columnName}}',
      quarters: 'Trimestres en {{columnName}}',
      months: 'Meses en {{columnName}}',
      weeks: 'Semanas en {{columnName}}',
      days: 'Días en {{columnName}}',
      hours: 'Horas en {{columnName}}',
      minutes: 'Minutos en {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Aplicar',
      cancel: 'Cancelar',
      selectAll: 'Seleccionar todo',
      clearAll: 'Borrar todo',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'No se muestran todos los valores. Desplácese hacia abajo en la lista para cargar los valores restantes. También puede utilizar la condición "No es" a continuación para excluir valores específicos.',
    },
    labels: {
      includeAll: 'Incluir todo (sin filtro aplicado)',
      allowMultiSelection: 'Permitir selección múltiple para listas',
      from: 'Desde',
      to: 'Hasta',
      includeCurrent: 'Incluyendo actual',
      rankedBy: 'Clasificado por',
      selectField: 'Seleccionar campo',
    },
    placeholders: {
      selectFromList: 'Seleccionar de la lista',
      enterEntry: 'Escriba su entrada...',
      enterValue: 'Ingrese el valor...',
      select: 'Seleccionar',
    },
    conditions: {
      exclude: 'No es',
      contains: 'Contiene',
      notContain: 'No contiene',
      startsWith: 'Comienza con',
      notStartsWith: 'No comienza con',
      endsWith: 'Termina con',
      notEndsWith: 'No termina con',
      equals: 'Igual a',
      notEquals: 'No igual a',
      isEmpty: 'Está vacío',
      isNotEmpty: 'No está vacío',
      lessThan: 'Menor que',
      lessThanOrEqual: 'Igual o menor que',
      greaterThan: 'Mayor que',
      greaterThanOrEqual: 'Igual o mayor que',
      isWithin: 'Está dentro',
      between: 'Entre',
      top: 'Top',
      bottom: 'Últimos',
    },
    validationErrors: {
      invalidNumber: 'Solo números',
      invalidNumericRange: '"Hasta" debe ser mayor que "Desde"',
    },
    datetimeLevels: {
      year: 'Año',
      year_one: 'Año',
      year_few: 'Años',
      year_many: 'Años',
      year_other: 'Años',
      quarter: 'Trimestre',
      quarter_one: 'Trimestre',
      quarter_few: 'Trimestres',
      quarter_many: 'Trimestres',
      quarter_other: 'Trimestres',
      month: 'Mes',
      month_one: 'Mes',
      month_few: 'Meses',
      month_many: 'Meses',
      month_other: 'Meses',
      week: 'Semana',
      week_one: 'Semana',
      week_few: 'Semanas',
      week_many: 'Semanas',
      week_other: 'Semanas',
      day: 'Día',
      day_one: 'Día',
      day_few: 'Días',
      day_many: 'Días',
      day_other: 'Días',
      aggrigatedHour: 'Hora (agregada)',
      aggrigatedMinutesRoundTo15: '15 min (agregado)',
    },
    relativeTypes: {
      last: 'Último',
      this: 'Este',
      next: 'Siguiente',
    },
    datetimePositions: {
      before: 'Antes',
      after: 'Después',
    },
  },
  dataBrowser: {
    addFilter: 'Agregar filtro',
    selectField: 'Seleccionar campo',
    configureFilter: 'Configurar filtro',
    noResults: 'Sin resultados',
    searchPlaceholder: 'Buscar',
    more: 'Más...',
    filter: 'Filtro',
    addMeasure: 'Añadir medida',
    formula: 'Fórmula',
  },
  pivotTable: {
    grandTotal: 'Total general',
    subTotal: 'Total {{value}}',
    limits: {
      baseNote:
        'Los totales pueden referirse a los datos completos si los establece el propietario del panel. Si está disponible, puede usar filtros para mostrar menos filas y columnas.',
      rowsLimit: 'La tabla dinámica está limitada a {{recordsCount}} registros',
      columnsLimit: 'La tabla dinámica está limitada a {{columnsCount}} columnas',
      columnsAndRowsLimit:
        'La tabla dinámica está limitada a {{recordsCount}} registros y {{columnsCount}} columnas',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Deshacer',
      redo: 'Rehacer',
      cancel: 'Cancelar',
      apply: 'Aplicar',
      editLayout: 'Editar diseño',
      viewMode: 'Cambiar al modo de vista',
      showFilters: 'Mostrar filtros',
      hideFilters: 'Ocultar filtros',
      columns: 'Columnas',
      column: 'Columna',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Saltar a',
    jumpableTooltip: 'Este widget es saltable',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Primer mes',
      lastMonth: 'Último mes',
      previousMonth: 'Mes anterior',
      nextMonth: 'Mes siguiente',
      previousGroup: 'Grupo anterior',
      nextGroup: 'Grupo siguiente',
    },
  },
  filterTile: {
    menu: {
      lock: 'Bloquear',
      unlock: 'Desbloquear',
      lockGroup: 'Bloquear grupo',
      unlockGroup: 'Desbloquear grupo',
    },
    toggleSwitch: 'Activar/desactivar filtro',
    linkedToWidget: {
      label: 'Vinculado al widget de filtro',
      tooltip:
        'Este filtro no se puede editar desde el panel de filtros. Cambie sus valores directamente en el panel.',
      infoAriaLabel: 'Información sobre el vínculo con el widget de filtro',
    },
    convertToWidget: {
      menuItem: 'Agregar al panel',
      dialog: {
        title: 'Agregar al panel',
        confirm: 'Agregar',
        question: '¿Desea agregarlo de todos modos?',
        stem: 'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel:',
        single: {
          unlock:
            'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel, se desbloqueará.',
          makeRegular:
            'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel, se convertirá en un filtro normal.',
          includeAll:
            'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel, se convertirá en un filtro «Incluir todo».',
        },
        changes: {
          unlock: 'se desbloqueará',
          makeRegular: 'se convertirá en un filtro normal',
          includeAll: 'se convertirá en un filtro «Incluir todo»',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Gráfico de indicador',
    },
    visualization: {
      label: 'Visualización de datos',
    },
    pivotTable: {
      label: 'Tabla dinámica',
    },
    table: {
      label: 'Tabla de datos',
      totalRows: 'Total: {{formattedCount}} filas',
      rowsRange: 'Filas {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'El gráfico Sankey tiene {{stageCount}} etapas; más de {{softLimit}} suele producir un diagrama ilegible. Use menos columnas de categoría o filtros más estrictos.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'vs año anterior',
      vsPriorQuarter: 'vs trimestre anterior',
      vsPriorMonth: 'vs mes anterior',
      vsPriorWeek: 'vs semana anterior',
      vsPriorDay: 'vs día anterior',
      vsPriorPeriod: 'vs período anterior',
      vsBaseline: 'vs {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} del objetivo ({{goalValue}})',
      toGo: 'Quedan {{value}}',
    },
    percentFormat: '{{sign}}{{value}}\u00A0%',
  },
  loadingOverlay: {
    label: 'Cargando contenido',
  },
  queryDefinition: {
    showMorePills: 'Mostrar {{count}} más',
    showLess: 'Mostrar menos',
    connectorBy: 'por',
    connectorWhere: 'donde',
    tooltipType: 'Tipo',
    tooltipColumn: 'Columna',
    tooltipFormula: 'Fórmula',
    filterPill: {
      customFilter: 'filtro personalizado',
      empty: 'vacío',
      notEmpty: 'no vacío',
      not: 'no {{value}}',
      and: 'y',
      or: 'o',
      moreValues: '{{values}} +{{count}} más',
      range: '{{from}} a {{to}}',
      fromToLatest: '{{from}} a la fecha más reciente',
      earliestTo: 'fecha más temprana a {{to}}',
      dependentOn: 'depende de {{parents}}',
      dependentFilter: 'filtro dependiente',
      text: {
        contains: 'contiene {{value}}',
        startsWith: 'comienza con {{value}}',
        endsWith: 'termina con {{value}}',
        doesntEqual: 'no igual a {{value}}',
        doesntStartWith: 'no comienza con {{value}}',
        doesntContain: 'no contiene {{value}}',
        doesntEndWith: 'no termina con {{value}}',
        like: 'como {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Últimos {{count}}',
        by: '{{rank}} por {{measure}}',
      },
      relative: {
        last: 'período anterior de {{count}} {{unit}}',
        next: 'próximo período de {{count}} {{unit}}',
        lastTo: '{{count}} {{unit}} hasta {{date}}',
        nextFrom: '{{count}} {{unit}} desde {{date}}',
        includingCurrent: '{{period}}, incluyendo el actual',
        withOffset: '{{period}}, desplazamiento {{offset}}',
        today: 'hoy',
        thisWeek: 'esta semana',
        thisMonth: 'este mes',
        thisQuarter: 'este trimestre',
        thisYear: 'este año',
      },
      units: {
        year_one: 'año',
        year_few: 'años',
        year_many: 'años',
        year_other: 'años',
        quarter_one: 'trimestre',
        quarter_few: 'trimestres',
        quarter_many: 'trimestres',
        quarter_other: 'trimestres',
        month_one: 'mes',
        month_few: 'meses',
        month_many: 'meses',
        month_other: 'meses',
        week_one: 'semana',
        week_few: 'semanas',
        week_many: 'semanas',
        week_other: 'semanas',
        day_one: 'día',
        day_few: 'días',
        day_many: 'días',
        day_other: 'días',
        hour_one: 'hora',
        hour_few: 'horas',
        hour_many: 'horas',
        hour_other: 'horas',
        minute_one: 'minuto',
        minute_few: 'minutos',
        minute_many: 'minutos',
        minute_other: 'minutos',
      },
    },
  },
  measures: {
    countShort: 'Cant. de {{level}}',
    countDistinct: 'Recuento único',
    count: 'Recuento total',
    average: 'Promedio',
    sum: 'Suma',
    min: 'Mín.',
    max: 'Máx',
    stdev: 'Desviación estándar',
    median: 'Mediana',
    variance: 'Varianza',
  },
  measuresAgg: {
    countDistinct: '# únicos',
    count: 'n.º de',
    sum: 'Total',
    average: 'Promedio',
    min: 'Mín.',
    max: 'Máx',
    median: 'Mediana de',
    variance: 'Varianza de',
    stdev: 'Desviación estándar de',
  },
  formulaEditor: {
    common: {
      cancel: 'Cancelar',
      close: 'Cerrar',
      back: 'Atrás',
      save: 'Guardar',
      saving: 'Guardando…',
      next: 'Siguiente',
      ok: 'Aceptar',
      apply: 'Aplicar',
      delete: 'Eliminar',
      edit: 'Editar',
      expand: 'Expandir',
      collapse: 'Contraer',
      duplicate: 'Duplicar',
      manage: 'Administrar',
      tryAgain: 'Reintentar',
      showMore: 'Mostrar más',
      showLess: 'Mostrar menos',
      notSet: 'Sin definir',
      noDescription: 'Sin descripción',
      untitled: 'Sin título',
      customFormula: 'Fórmula personalizada',
    },
    editor: {
      levels: {
        formula: 'Fórmula',
        editFormula: 'Editar fórmula',
        editDetails: 'Editar detalles',
        details: 'Detalles',
        setup: 'Configuración',
        createFormula: 'Crear fórmula',
        createNewFormula: 'Crear nueva fórmula',
        yourFormula: 'Su fórmula',
        newFormula: 'Nueva fórmula',
        saveAsShared: 'Guardar como compartida',
        rankBy: 'Clasificar por',
        filter: 'Filtro de {{name}}',
      },
      titleBar: {
        backTo: 'Volver a {{name}}',
        backToFormula: 'Volver a la fórmula',
        backToYourFormula: 'Volver a su fórmula',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'Los niveles intermedios',
        showFolded: 'Mostrar los niveles intermedios',
      },
      errors: {
        saveFailed: 'No se pudo guardar la fórmula.',
        duplicateFailed: 'No se pudo duplicar la fórmula.',
        nameTaken: 'Ya existe una fórmula llamada «{{name}}».',
      },
      placeholder: {
        measure: 'Empiece a escribir su expresión...',
        calculatedDimension: 'p. ej., {{example}}',
      },
      loading: 'Cargando el editor de fórmulas',
      resizePreview: 'Cambiar el tamaño de la vista previa de resultados',
    },
    formulaCard: {
      toolbar: {
        title: 'Fórmula',
        undo: 'Deshacer (Ctrl+Z)',
        redo: 'Rehacer (Ctrl+Y)',
        format: 'Dar formato a la fórmula (Shift+Alt+F)',
      },
      status: {
        valid: 'Válida',
        empty: 'Fórmula vacía',
        errorCount_one: '{{count}} error',
        errorCount_few: '{{count}} errores',
        errorCount_many: '{{count}} errores',
        errorCount_other: '{{count}} errores',
        errorWithMore_one: '{{message}} (+{{count}} más)',
        errorWithMore_few: '{{message}} (+{{count}} más)',
        errorWithMore_many: '{{message}} (+{{count}} más)',
        errorWithMore_other: '{{message}} (+{{count}} más)',
        invalidFormula: 'Fórmula no válida.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Funciones',
        columns: 'Columnas',
        sharedFormulas: 'Fórmulas compartidas',
        sharedFormulasCompact: 'Fórmulas',
      },
      functions: {
        search: 'Buscar funciones',
        noMatch: 'Ninguna función coincide con <query></query>',
        noMatchHint: 'La búsqueda abarca el nombre de la función, su palabra clave y su grupo.',
      },
      columns: {
        search: 'Buscar columnas',
        noMatch: 'No se encontraron columnas',
        aggregationsFor: 'Agregaciones para {{table}} {{column}}',
      },
      shared: {
        search: 'Buscar fórmulas compartidas',
        none: 'Aún no hay fórmulas compartidas.',
        noMatch: 'Ninguna fórmula compartida coincide con <query></query>',
        editing: 'En edición',
        manageFormula: 'Administrar {{name}}',
      },
    },
    functionCard: {
      previousForm: 'Variante anterior',
      nextForm: 'Variante siguiente',
      formOf: '{{current}} de {{total}}',
      example: 'Ejemplo',
      valueKind: {
        number: 'número',
        boolean: 'verdadero o falso',
      },
    },
    preview: {
      title: 'Vista previa de resultados',
      placeholder: 'Introduzca una fórmula para ver su resultado',
      queryError: 'No se pudo ejecutar la fórmula (compruebe la conexión de datos)',
      noValues: 'La fórmula no devuelve valores',
      valueCount_one: '{{count}} valor',
      valueCount_few: '{{count}} valores',
      valueCount_many: '{{count}} valores',
      valueCount_other: '{{count}} valores',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} de {{total}}',
      previousPage: 'Página anterior',
      nextPage: 'Página siguiente',
    },
    ai: {
      prompt: {
        label: 'Describa la fórmula que generará la IA',
        placeholder: 'Describa qué desea calcular…',
        generate: 'Generar',
        generating: 'Generando…',
        generatingFrom: 'Generando a partir de «{{prompt}}»…',
        stop: 'Detener',
      },
      suggestion: {
        title: 'Sugerencia de IA',
        notInserted: 'Aún no insertada · solo lectura',
        accept: 'Aceptar',
        reject: 'Rechazar',
        rejectHint: 'Rechazar — restaurar la fórmula anterior a la solicitud',
      },
      explain: {
        button: 'Explicar',
        hint: 'Explicar la fórmula actual',
        hintEmpty: 'Escriba una fórmula para explicarla',
        title: 'Cómo funciona esta fórmula',
        busy: 'Explicando…',
        close: 'Cerrar explicación',
      },
      errors: {
        requestFailed: 'La solicitud de IA ha fallado.',
        notConnected: 'No hay conexión con una instancia de Sisense.',
        quotaExhausted: 'Se ha agotado la cuota de uso de IA de esta instancia.',
        serviceStatus: 'El servicio de IA devolvió el estado "{{status}}".',
        emptyResponse: 'El servicio de IA devolvió una respuesta vacía.',
      },
    },
    engine: {
      completions: 'Sugerencias de autocompletado',
      selectionDeleted: 'Selección eliminada',
    },
    token: {
      name: {
        label: 'Renombrar este token',
        hint: 'El nombre con el que se muestra este token. Aquello a lo que apunta nunca cambia.',
      },
      rename: 'Renombrar',
      detach: 'Desvincular',
      table: 'Tabla',
      column: 'Columna',
      aggregation: {
        label: 'Agregación',
        hint: 'Cómo lee la columna este token. Cambiarla no cambia la fórmula.',
      },
      filter: {
        label: 'Filtro',
        add: 'Agregar filtro',
        edit: 'Editar filtro',
        remove: 'Quitar filtro',
      },
    },
    columns: {
      ungroupedTable: 'Columnas',
      aggregationGroup: {
        continuous: 'Continuos',
        aggregated: 'Agregados',
      },
      aggregation: {
        allItems: 'Todos los elementos',
        sum: 'Suma',
        countAll: 'Recuento total',
        countUnique: 'Recuento único',
        min: 'Mín.',
        max: 'Máx',
        average: 'Promedio',
        median: 'Mediana',
        variance: 'Varianza',
        standardDeviation: 'Desviación estándar',
        years: 'Años',
        quarters: 'Trimestres',
        months: 'Meses',
        weeks: 'Semanas',
        days: 'Días',
        countOfYears: 'Cant. de años',
        countOfQuarters: 'Cant. de trimestres',
        countOfMonths: 'Cant. de meses',
        countOfWeeks: 'Cant. de semanas',
        countOfDays: 'Cant. de días',
        time: 'Hora',
        everyMinute: 'Cada minuto',
        roundTo15Min: 'Redondear a 15 min',
        roundTo30Min: 'Redondear a 30 min',
        hours: 'Horas',
      },
    },
    filter: {
      scope:
        'Filtra solo lo que <name>{{name}}</name> lee en esta fórmula; el resto de la fórmula no se filtra.',
      waitingForRanking: 'Para aplicar, elija por qué clasificar {{name}}.',
      appliesToTokenOnly: 'Se aplica solo a este token',
      rankedBy: {
        editFormula: 'Editar fórmula de clasificación',
        byFormula: 'Clasifica {{name}} por la fórmula de arriba — un campo que elija la reemplaza',
        byField:
          'Clasifica {{name}} por el campo que elija — Más… para otra agregación, fx para una fórmula',
      },
    },
    validation: {
      unclosedBracket: 'Corchete sin cerrar',
      unmatchedBracket: '"]" sin "[" de apertura',
      unmatchedParenthesis: '")" sin "(" de apertura',
      unclosedParenthesis: 'Paréntesis sin cerrar',
      unknownFunction: 'Función desconocida "{{name}}"',
      notInMeasure: '{{name}} no está disponible en una medida',
      notInCalculatedDimension: '{{name}} no está disponible en una dimensión calculada',
      unknownColumn: 'Columna desconocida [{{name}}]',
      bareColumn: '{{name}} es una columna. Escríbala como [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Nombre',
        formula: 'Fórmula',
        description: 'Descripción',
        aiContext: 'Contexto de IA',
        optional: '(opcional)',
      },
      save: {
        namePlaceholder: 'p. ej., Crecimiento interanual de ingresos',
        descriptionPlaceholder: 'Describa qué calcula esta fórmula y cuándo usarla…',
        aiContextPlaceholder:
          'Explique a las funciones de IA qué significa esta fórmula, sus limitaciones y cuándo preferirla…',
        nameRequired: 'El nombre es obligatorio.',
        nameTooShort_one: 'Use al menos {{count}} carácter.',
        nameTooShort_few: 'Use al menos {{count}} caracteres.',
        nameTooShort_many: 'Use al menos {{count}} caracteres.',
        nameTooShort_other: 'Use al menos {{count}} caracteres.',
        nameTooLong_one: 'Use como máximo {{count}} carácter.',
        nameTooLong_few: 'Use como máximo {{count}} caracteres.',
        nameTooLong_many: 'Use como máximo {{count}} caracteres.',
        nameTooLong_other: 'Use como máximo {{count}} caracteres.',
        nameTaken: 'Ya existe una fórmula llamada «{{name}}» en {{dataSource}}.',
        charactersLeft_one: 'Queda {{count}} carácter',
        charactersLeft_few: 'Quedan {{count}} caracteres',
        charactersLeft_many: 'Quedan {{count}} caracteres',
        charactersLeft_other: 'Quedan {{count}} caracteres',
        charactersOver_one: '{{count}} carácter de más',
        charactersOver_few: '{{count}} caracteres de más',
        charactersOver_many: '{{count}} caracteres de más',
        charactersOver_other: '{{count}} caracteres de más',
      },
      setup: {
        type: 'Tipo',
        measure: 'Medida',
        measureLine: 'Se calcula sobre muchas filas — un total, un promedio, un recuento.',
        calculatedDimension: 'Dimensión calculada',
        calculatedDimensionLine:
          'Se calcula para cada fila — un valor por el que agrupar o filtrar.',
        example: 'Ejemplo',
        dataSource: 'Fuente de datos',
        searchPlaceholder: 'Buscar fuentes de datos',
        dataSources: 'Fuentes de datos',
        loading: 'Cargando las fuentes de datos',
        loadFailed: 'No se pudieron cargar las fuentes de datos.',
        noDataSources:
          'No hay ninguna fuente de datos sobre la que pueda crear una fórmula. Pida a un administrador que comparta una con usted.',
        noMatch: 'Ninguna fuente de datos coincide con «{{query}}».',
        live: 'Live',
      },
      manage: {
        label: 'Administrar {{name}}',
        editFormula: 'Editar fórmula compartida',
        details: 'Detalles',
        editDetails: 'Editar detalles',
        deleteFormula: 'Eliminar fórmula',
        duplicating: 'Duplicando…',
      },
      modified: {
        on: 'Modificada el {{date}}',
      },
      usedIn: {
        title: 'Se usa en',
        titleWithTotal: 'Se usa en ({{total}})',
        dashboard: 'Panel',
        widget: 'Widget',
        sharedFormula: 'Fórmula compartida',
        alert: 'Alerta',
        open: 'Abrir {{name}} en una pestaña nueva',
        loading: 'Cargando referencias',
        loadFailed: 'No se pudieron cargar las referencias a esta fórmula.',
        notUsed: 'Aún no se usa.',
        showAll: 'Mostrar los {{total}}',
      },
      delete: {
        title: 'Eliminar fórmula compartida',
        checking: 'Comprobando dónde se usa…',
        body: '<name></name> se eliminará de la biblioteca. Esta acción no se puede deshacer.',
        notUsed: 'No se usa en ningún panel, widget, alerta ni otra fórmula compartida.',
        usageUnknown:
          'No se pudo comprobar dónde se usa. Cualquier lugar que la use conservará una copia de su definición actual.',
        deleting: 'Eliminando…',
        failed: 'No se pudo eliminar la fórmula. Inténtelo de nuevo.',
      },
      duplicate: {
        copyName: 'Copia de {{name}}',
        copyNameNumbered: 'Copia de {{name}} ({{number}})',
      },
      off: {
        message:
          'Las fórmulas compartidas están desactivadas. Pida a su administrador de Sisense que las active.',
      },
      errors: {
        noConnection:
          'Las fórmulas compartidas requieren una conexión con una instancia de Sisense y una fuente de datos.',
        turnedOff: 'Las fórmulas compartidas están desactivadas en esta instancia de Sisense.',
      },
    },
    usage: {
      dashboards_one: '{{count}} panel',
      dashboards_few: '{{count}} paneles',
      dashboards_many: '{{count}} paneles',
      dashboards_other: '{{count}} paneles',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widgets',
      widgets_many: '{{count}} widgets',
      widgets_other: '{{count}} widgets',
      formulas_one: '{{count}} fórmula compartida más',
      formulas_few: 'otras {{count}} fórmulas compartidas',
      formulas_many: 'otras {{count}} fórmulas compartidas',
      formulas_other: 'otras {{count}} fórmulas compartidas',
      alerts_one: '{{count}} alerta',
      alerts_few: '{{count}} alertas',
      alerts_many: '{{count}} alertas',
      alerts_other: '{{count}} alertas',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} y {{item}}',
      usedInKeepsCopy:
        'Se usa en {{groups}}. Cada uno conservará una copia de su definición actual y dejará de recibir actualizaciones de esta fórmula.',
      reach_one: 'Los cambios se aplican a {{count}} lugar que la usa',
      reach_few: 'Los cambios se aplican a los {{count}} lugares que la usan',
      reach_many: 'Los cambios se aplican a los {{count}} lugares que la usan',
      reach_other: 'Los cambios se aplican a los {{count}} lugares que la usan',
      reachUnknown: 'Los cambios se aplican a todos los lugares donde se usa',
    },
  },
};

export default [
  {
    language: 'es-ES',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
