/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Spanish (Argentina) language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'El contexto de Sisense no está inicializado',
    restApiNotReady: 'La API REST no está inicializada',
    componentRenderError: 'No se puede renderizar el componente',
    sisenseContextNoAuthentication: 'No se especificó el método de autenticación',
    pivotQueryHttpNotSupported:
      'Esta versión de Sisense no puede cargar los datos de la tabla dinámica por HTTP',
    sisenseClient: {
      disposed: 'El cliente de Sisense está cerrado',
      incompatible:
        'El cliente de Sisense se creó con Compose SDK {{clientVersion}}, pero el proveedor usa {{version}}',
      urlMismatch:
        'La propiedad url ({{- url}}) no coincide con la URL del cliente de Sisense ({{- clientUrl}})',
    },
    chartNoSisenseContext:
      'No se encontró el contexto de Sisense para el gráfico. Para solucionarlo, envolvés el componente con un proveedor de contexto de Sisense o proporcionás un conjunto de datos existente mediante props.',
    widgetByIdNoSisenseContext:
      'No se encontró el contexto de Sisense para el widget del panel. Para solucionarlo, envolvés el componente con un proveedor de contexto de Sisense.',
    widgetByIdInvalidIdentifier:
      'No se pudo recuperar el widget {{widgetOid}} del panel {{dashboardOid}}. ' +
      'Asegurate de que el widget del panel existe y es accesible.',
    dashboardWidgetsInvalidIdentifiers:
      'No se pudieron recuperar los widgets del panel {{dashboardOid}}. ' +
      'Asegurate de que el panel existe y es accesible.',
    dashboardWidgetQuery: {
      widgetNotFound: 'El widget {{widgetId}} no está en el panel',
      unsupportedWidgetType:
        'El widget {{widgetId}} de tipo {{widgetType}} no tiene consulta: solo los gráficos y las tablas dinámicas la tienen',
    },
    executeQueryNoSisenseContext:
      'No se encontró el contexto de Sisense para la ejecución de consultas. Para solucionarlo, envolvés el componente con un proveedor de contexto de Sisense.',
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
    tableNoColumns: "Las opciones de datos de la tabla deben tener un arreglo 'columns'",
    unsupportedWidgetType:
      'No se pueden extraer las props para el tipo de widget no compatible - {{widgetType}}',
    dashboardInvalidIdentifier:
      'No se pudo recuperar el panel {{dashboardOid}}. Asegurate de que el panel existe y es accesible para el usuario actual.',
    sharedFormula: {
      identifierExpected:
        'No se pudo recuperar la fórmula compartida. Proporcioná oid o tanto name como datasource. ' +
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
      'No se pudo calcular el intervalo de marcas. Intentá especificar la granularidad de fecha y hora.',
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
        'No hay fuentes de datos disponibles. Intentá definir `dataSource` en los widgets o `defaultDataSource` a nivel de panel.',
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
  chartNoData: 'Sin resultados',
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
      min: 'Mín',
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
      forecastValue: 'Valor del pronóstico',
      forecast: 'Pronóstico',
      trend: 'Tendencia',
      trendLocalValue: 'Valor local',
      confidenceInterval: 'Intervalo de confianza',
      trendType: 'Tipo',
      trendDataKey: 'Datos de tendencia',
      trendData: {
        min: 'Mín',
        max: 'Máx',
        median: 'Mediana',
        average: 'Promedio',
      },
    },
  },
  arearange: {
    tooltip: {
      min: 'Mín',
      max: 'Máx',
    },
  },
  filterWidget: {
    placeholders: {
      setFilter: 'Establecer filtro',
    },
    switch: {
      disable: 'Hacer clic para deshabilitar',
      enable: 'Hacer clic para habilitar',
    },
    lock: {
      locked: 'Bloqueado',
      lock: 'Bloquear filtro',
      unlock: 'Desbloquear filtro',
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
      countMin: 'Ingresá un número entero mayor o igual a 1',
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
      enterValue: 'Ingresá el valor...',
      noMatches: 'Sin coincidencias',
      clearSelection: 'Borrar selección',
      overflowCount: '+{{count}}',
      select: 'Seleccionar',
      selectDateLevel: 'Seleccionar nivel de fecha',
      selectCondition: 'Seleccionar condición',
      selectConnector: 'Seleccionar Y/O',
      addCondition: '+ Agregar condición',
      fillOrRemoveCondition: 'Completá o quitá la condición',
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
    unselectMenuItem: 'Cancelar la selección',
  },
  customFilterTileMessage: 'filtrado con filtro personalizado',
  filterRelations: {
    and: 'Y',
    or: 'O',
    andOrFormulaApplied: 'Fórmula Y/O aplicada',
  },
  drilldown: {
    drillMenuItem: 'Detalles',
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
      tooltip: 'Hacé clic para ver los detalles completos',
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
      'Tipo de widget personalizado desconocido: {{customWidgetType}}. Por favor, registrá este widget personalizado.',
  },
  narrativeWidget: {
    generate: 'Generar narrativa',
    regenerate: 'Volver a generar',
    retry: 'Reintentar generación',
    disclaimer: 'El contenido está impulsado por IA, por lo que pueden ocurrir errores.',
    updatedAt: 'Actualizado {{timestamp}}',
    copy: 'Copiar al portapapeles',
    copied: 'Copiado',
    creditsUsed: 'Se usó el {{usagePercentage}}% de los créditos de IA.',
    aiContextHint: 'Para un mejor rendimiento,<br/>agregá <strong>Contexto de IA</strong>',
    noDataTitle: 'No hay datos del panel disponibles',
    noDataDescription:
      'Cuando los datos del panel estén disponibles, podrás generar una narrativa.',
    failedTitle: 'No se pudo generar la narrativa',
    failedDescription:
      'Volvé a intentarlo más tarde. Si el problema persiste, comunicate con tu administrador.',
    widgetUnavailable: 'El widget ya no está disponible.',
  },
  ai: {
    analyticsChatbot: 'Chatbot de análisis',
    dataTopics: 'Temas de datos',
    chatbotDescription:
      'El chatbot de análisis está diseñado para ayudarte a interactuar con tus datos usando lenguaje natural.',
    topicSelectPrompt: 'Seleccioná un tema que te gustaría explorar:',
    preview: 'Vista previa',
    clearHistoryPrompt: '¿Querés borrar este chat?',
    config: {
      inputPromptText: 'Hacé una pregunta o escribí "/" para obtener ideas',
      welcomeText:
        '¡Bienvenido al Asistente de Análisis! Puedo ayudarte a explorar y obtener información de tus datos.',
      suggestionsWelcomeText: 'Algunas preguntas que podés tener:',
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
      rateRequest: '¡Por favor, calificá las respuestas para que podamos mejorar!',
    },
    errors: {
      chatUnavailable: 'Chat no disponible. Por favor, intentá de nuevo más tarde.',
      fetchHistory: 'Algo salió mal y no pudimos recuperar el hilo del chat. ¡Empecemos de nuevo!',
      recommendationsNotAvailable:
        'Las recomendaciones no están disponibles en este momento. Intentá de nuevo en unos minutos.',
      insightsNotAvailable: 'No hay información disponible.',
      VectorDBEmptyResponseError:
        'La configuración de IA no está lista, por favor esperá unos minutos e intentá de nuevo.',
      LlmBadConfigurationError:
        'La configuración de LLM es incorrecta. Comunicate con tu administrador para actualizar la configuración del proveedor de LLM.',
      ChartTypeUnsupportedError: 'El tipo de gráfico solicitado no es compatible.',
      BlockedByLlmContentFiltering:
        'Esta pregunta está bloqueada por nuestra política de gestión de contenido. Por favor, intentá hacer una pregunta diferente.',
      LlmContextLengthExceedsLimitError:
        'Parece que alcanzaste el límite de longitud del mensaje, por favor borrá esta conversación.',
      UserPromptExeedsLimitError:
        'La solicitud excede el límite. Reformulá tu pregunta y usá una solicitud más corta.',
      unexpectedChatResponse:
        'Vaya, algo salió mal. Por favor, intentá de nuevo más tarde o intentá hacer una pregunta diferente.',
      unexpected: 'Vaya, algo salió mal. Por favor, intentá de nuevo más tarde.',
      unknownResponse: 'Se recibió un responseType desconocido, respuesta sin procesar=',
      invalidInput: 'Entrada no válida',
      noAvailableDataTopics:
        'Ninguno de los modelos de datos o perspectivas proporcionados está disponible',
      failedToFetchCreditBalance: 'No se pudo obtener el saldo de créditos',
    },
    quota: {
      exceededErrorTitle: 'Las respuestas de IA no están disponibles actualmente.',
      exceededErrorDescription:
        'Alcanzaste la cuota mensual de IA de tu empresa. La cuota se renovará automáticamente en tu próximo ciclo de uso mensual.',
      warningDescription: 'Usaste el {{usagePercentage}}% de la cuota mensual de IA de tu empresa.',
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
        'No se muestran todos los valores. Desplácese hacia abajo en la lista para cargar los valores restantes. También puede usar la condición "No es" a continuación para excluir valores específicos.',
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
      enterEntry: 'Escribí tu entrada...',
      enterValue: 'Ingresá el valor...',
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
    description: {
      selectedCount_one: '{{count}} seleccionado',
      selectedCount_few: '{{count}} seleccionados',
      selectedCount_many: '{{count}} seleccionados',
      selectedCount_other: '{{count}} seleccionados',
      accordingToCondition: 'Según la condición',
      range: 'De {{from}} a {{to}}',
      showing: 'Mostrando:',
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
    addMeasure: 'Agregar medida',
    formula: 'Fórmula',
  },
  pivotTable: {
    grandTotal: 'Total general',
    subTotal: 'Total {{value}}',
    limits: {
      baseNote:
        'Los totales pueden referirse a los datos completos si los establece el propietario del panel. Si está disponible, podés usar filtros para mostrar menos filas y columnas.',
      rowsLimit: 'La tabla dinámica está limitada a {{recordsCount}} registros',
      columnsLimit: 'La tabla dinámica está limitada a {{columnsCount}} columnas',
      columnsAndRowsLimit:
        'La tabla dinámica está limitada a {{recordsCount}} registros y {{columnsCount}} columnas',
    },
    headerFilter: {
      openFilter: 'Filtrar {{field}}',
      openFilteredFilter: 'Filtrar {{field}}, filtrado',
      lockedNote: 'Bloqueado por el propietario del panel',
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
    filtersPanel: {
      updateOnEveryChange: 'Actualizar en cada cambio',
    },
    updateBall: {
      caption: 'ACTUALIZAR',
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
          makeRegular:
            'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel, se convertirá en un filtro normal.',
          includeAll:
            'No se puede configurar un widget de filtro con los mismos ajustes. Al agregar este filtro al panel, se convertirá en un filtro «Incluir todo».',
        },
        changes: {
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
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} seleccionados',
      latestOfSelected: '{{period}} · último de {{count}}',
    },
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
    min: 'Mín',
    max: 'Máx',
    stdev: 'Desviación estándar',
    median: 'Mediana',
    variance: 'Varianza',
  },
  browser: {
    searchPlaceholder: 'Buscar',
    searchAriaLabel: 'Buscar',
    clearSearch: 'Borrar búsqueda',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'No hay resultados para “{{query}}”',
    noItems: 'No hay elementos para mostrar',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Ningún elemento coincide con estos filtros',
    clearFilters: 'Borrar filtros',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Buscar en {{filter}}',
      searchPlaceholder: 'Buscar',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Sin coincidencias',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Borrar {{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Ordenar por',
    },
    nothingSelected: 'No hay nada seleccionado',
    selectedCount_one: '{{count}} elemento seleccionado',
    selectedCount_few: '{{count}} elementos seleccionados',
    selectedCount_many: '{{count}} elementos seleccionados',
    selectedCount_other: '{{count}} elementos seleccionados',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Seleccionar elemento',
    clearSelection: 'Borrar selección',
    confirmButton: 'Seleccionar',
    cancelButton: 'Cancelar',
    list: {
      nameColumn: 'Nombre',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Seleccionar todo en esta página',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'orden ascendente',
      sortedDescending: 'orden descendente',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Cambiar el ancho de la columna {{column}}',
    },
    view: {
      label: 'Vista',
      grid: 'Vista de cuadrícula',
      list: 'Vista de lista',
    },
    pager: {
      label: 'Páginas',
      rowsPerPage: 'Filas por página:',
      previous: 'Anterior',
      next: 'Siguiente',
      /** Name of a page number button. */
      goToPage: 'Página {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} de {{count}} elemento',
      range_few: '{{from}}–{{to}} de {{count}} elementos',
      range_many: '{{from}}–{{to}} de {{count}} elementos',
      range_other: '{{from}}–{{to}} de {{count}} elementos',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'No hay widgets para mostrar',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Ningún widget coincide con estos filtros',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Fuente de datos',
        dashboard: 'Panel',
        widgetType: 'Tipo de widget',
        chartType: 'Tipo de gráfico',
        owner: 'Autor',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Recientes',
        lastModified: 'Última modificación',
        name: 'Nombre',
        dashboard: 'Panel',
        author: 'Autor',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Gráfico',
        pivot: 'Tabla dinámica',
        text: 'Texto',
        filter: 'Filtro',
        narrative: 'Narrativa',
        custom: 'Personalizado',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Área',
        areamap: 'Mapa de áreas',
        arearange: 'Rango de área',
        bar: 'Barras',
        boxplot: 'Diagrama de caja',
        calendarHeatmap: 'Mapa de calor de calendario',
        column: 'Columnas',
        funnel: 'Embudo',
        indicator: 'Indicador',
        kpi: 'KPI',
        line: 'Líneas',
        pie: 'Circular',
        polar: 'Polar',
        sankey: 'Sankey',
        scatter: 'Dispersión',
        scattermap: 'Mapa de dispersión',
        streamgraph: 'Gráfico de flujo',
        sunburst: 'Rayos de sol',
        table: 'Tabla',
        treemap: 'Mapa de árbol',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} de {{count}} widget',
      pageRange_few: '{{from}}–{{to}} de {{count}} widgets',
      pageRange_many: '{{from}}–{{to}} de {{count}} widgets',
      pageRange_other: '{{from}}–{{to}} de {{count}} widgets',
      selectedCount_one: '{{count}} widget seleccionado',
      selectedCount_few: '{{count}} widgets seleccionados',
      selectedCount_many: '{{count}} widgets seleccionados',
      selectedCount_other: '{{count}} widgets seleccionados',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensiones',
        measures: 'Medidas',
        dashboard: 'Panel',
        dataSource: 'Fuente de datos',
        author: 'Autor',
        lastModified: 'Modificado',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# únicos',
    count: 'N.º de',
    sum: 'Total',
    average: 'Promedio',
    min: 'Mín',
    max: 'Máx',
    median: 'Mediana de',
    variance: 'Varianza de',
    stdev: 'Desviación estándar de',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Estadística',
        text: 'Texto',
        math: 'Matemáticas',
        datetime: 'Fecha y hora',
        other: 'Otro',
      },
      args: {
        rExpression: 'expresión R',
        aggregation: 'agregación',
        condition: 'condición',
        continuous: 'continuo',
        cumulative: 'acumulativo',
        dateField: 'campo de fecha',
        decimalPlaces: 'decimales',
        degreesOfFreedom: 'grados de libertad',
        divisor: 'divisor',
        endDate: 'fecha de finalización',
        expression: 'expresión',
        field: 'campo',
        groupByField: 'agrupar por campo',
        high: 'límite superior',
        lambda: 'lambda',
        length: 'longitud',
        low: 'límite inferior',
        mean: 'media',
        newString: 'cadena nueva',
        numberOfDays: 'número de días',
        numberOfHours: 'número de horas',
        numberOfMinutes: 'número de minutos',
        numberOfMonths: 'número de meses',
        numberOfPeriods: 'número de períodos',
        numberOfQuarters: 'número de trimestres',
        numberOfSeconds: 'número de segundos',
        numberOfYears: 'número de años',
        numericField: 'campo numérico',
        oldString: 'cadena antigua',
        ordering: 'disposición',
        power: 'potencia',
        rankType: 'tipo de clasificación',
        recycle: 'reciclar',
        result: 'resultado',
        standardDeviation: 'desviación estándar',
        startDate: 'fecha de inicio',
        startPosition: 'posición inicial',
        text: 'texto',
        valueIfFalse: 'valor si falso',
        valueIfTrue: 'valor si verdadero',
      },
      AVG: {
        name: 'Promedio',
        description: 'Calcula la media de los valores dados.',
        forms: {
          '1': 'Devuelve el promedio de los valores de agregación de todos los miembros agregados de agrupar por campo.',
        },
      },
      CONTRIBUTION: {
        name: 'Contribución',
        description: 'Calcula el porcentaje del total.',
      },
      CORREL: {
        name: 'Correlación',
        description: 'Devuelve el coeficiente de correlación de dos campos numéricos.',
        forms: {
          '1': 'Devuelve el coeficiente de correlación de dos campos numéricos agrupados por otro campo.',
        },
      },
      COUNT: {
        name: 'Recuento',
        description: 'Calcula el número de valores únicos entre los valores dados.',
        forms: {
          '1': 'Devuelve el número de valores de agregación únicos entre todos los miembros agregados de agrupar por campo.',
        },
      },
      DUPCOUNT: {
        name: 'Recuento total',
        description:
          'Devuelve el recuento de elementos real de la lista de elementos dados, incluidos los duplicados.',
      },
      COVARP: {
        name: 'Covarianza (Población)',
        description:
          'Devuelve la covarianza de población del campo numérico A y el campo numérico B.',
        forms: {
          '1': 'Devuelve la covarianza de población de las dos agregaciones, agrupadas según agrupar por campo.',
        },
      },
      COVAR: {
        name: 'Covarianza (Muestra)',
        description:
          'Devuelve la covarianza de la muestra del campo numérico A y el campo numérico B.',
        forms: {
          '1': 'Devuelve la covarianza de la muestra de las dos agregaciones suministradas, agrupadas según agrupar por campo.',
        },
      },
      EXPONDIST: {
        name: 'Distribución exponencial',
        description:
          'Devuelve la distribución exponencial para un valor dado y un lambda del parámetro de distribución suministrado. Acumulativo: TRUE = Función de distribución acumulativa, FALSE = Función de densidad de probabilidad.',
      },
      INTERCEPT: {
        name: 'Intersección',
        description:
          'Devuelve la intersección de la línea de regresión lineal a través de una serie de valores de x- e y- suministrados.',
      },
      LARGEST: {
        name: 'Mayor',
        description: 'Devuelve el k-avo valor mayor en un campo.',
      },
      MAX: {
        name: 'Máximo',
        description: 'Devuelve el valor máximo de los valores dados.',
        forms: {
          '1': 'Devuelve la fecha más reciente de las fechas dadas.',
          '2': 'Devuelve el valor máximo de agregación de todos los miembros agregados de agrupar por campo.',
        },
      },
      MEDIAN: {
        name: 'Mediana',
        description: 'Calcula la mediana de los valores dados.',
      },
      MIN: {
        name: 'Mínimo',
        description: 'Devuelve el valor mínimo de los valores dados.',
        forms: {
          '1': 'Devuelve la fecha más antigua de las fechas dadas.',
          '2': 'Devuelve el valor mínimo de agregación de todos los miembros agregados de agrupar por campo.',
        },
      },
      MODE: {
        name: 'Moda',
        description: 'Devuelve el valor que aparece con más frecuencia en un campo.',
      },
      NORMDIST: {
        name: 'Distribución normal',
        description:
          'Devuelve la distribución normal para un valor dado, una media de distribución y una desviación estándar suministradas. Acumulativo: TRUE = Función de distribución normal acumulativa, FALSE = Función de densidad de probabilidad normal.',
      },
      PERCENTILE: {
        name: 'Percentil',
        description:
          'Devuelve el valor del percentil k-avo del campo dado. k es cualquier valor comprendido entre 0 y 1, ambos incluidos.',
        forms: {
          '1': 'Devuelve el percentil k-avo de los valores de agregación sobre los miembros de agrupar por campo. k es cualquier valor comprendido entre 0 y 1, ambos incluidos.',
        },
      },
      POISSONDIST: {
        name: 'Distribución de Poisson',
        description:
          'Devuelve la distribución de Poisson para un valor dado y una media de distribución suministrada. Acumulativo: TRUE = Función de distribución acumulativa, FALSE = Función de masa de probabilidad.',
      },
      QUARTILE: {
        name: 'Cuartil',
        description:
          'Devuelve el cuartil k-avo del campo dado.\nk = 0 devuelve el valor Mínimo.\nk = 1 devuelve el primer cuartil (percentil 25avo).\nk = 2 devuelve el valor de la Mediana (percentil 50avo).\nk = 3 devuelve el tercer cuartil (percentil 75avo).\nk = 4 devuelve el valor Máximo.',
        forms: {
          '1': 'Devuelve el cuartil k-avo para la expresión numérica dada según agrupar por campo.',
        },
      },
      RANK: {
        name: 'Clasificación',
        description:
          'Devuelve la clasificación de un valor en una lista de valores.\n"ASC/DESC" - Opcional. De forma predeterminada, el orden de clasificación es ascendente.\n"tipo de clasificación" - Opcional. De forma predeterminada, el tipo es clasificación de competencia estándar (clasificación "1224"). También admite clasificación de competencia modificada (clasificación "1334"), clasificación densa (clasificación "1223") y clasificación ordinal (clasificación "1234").',
        forms: {
          '1': 'Devuelve la clasificación de un valor en una lista de valores.\n"ASC/DESC" - Opcional. De forma predeterminada, el orden de clasificación es ascendente.\n"tipo de clasificación" - Opcional. De forma predeterminada, el tipo es clasificación de competencia estándar (clasificación "1224"). También admite clasificación de competencia modificada (clasificación "1334"), clasificación densa (clasificación "1223") y clasificación ordinal (clasificación "1234").\nagrupar por campo 1, agrupar por campo 2, … - Campos de particiones de clasificación; cada uno debe ser también una dimensión del widget.',
        },
      },
      SKEWP: {
        name: 'Asimetría (Población)',
        description:
          'Devuelve la asimetría de la distribución de un valor dado en la población. Si se indica agrupar por campo, devuelve la de la agregación sobre sus miembros.',
        forms: {
          '1': 'Devuelve la asimetría de la distribución de los valores de agregación sobre los miembros de agrupar por campo, en la población.',
        },
      },
      SKEW: {
        name: 'Asimetría (Muestra)',
        description:
          'Devuelve la asimetría de la distribución de un valor dado (muestra). Si se indica agrupar por campo, devuelve la de la agregación sobre sus miembros.',
        forms: {
          '1': 'Devuelve la asimetría de la distribución de los valores de agregación sobre los miembros de agrupar por campo.',
        },
      },
      SLOPE: {
        name: 'Pendiente',
        description:
          'Devuelve la pendiente de una línea de regresión lineal a través de las series proporcionadas de valores x e y.\nNota: Los tipos de datos de fecha y hora no son compatibles. Convierta estos tipos a campos numéricos personalizados.',
      },
      STDEVP: {
        name: 'Desviación estándar (Población)',
        description: 'Devuelve la Desviación estándar de los valores dados (Población).',
      },
      STDEV: {
        name: 'Desviación estándar (Muestra)',
        description: 'Devuelve la Desviación estándar de los valores dados (Muestra).',
      },
      TDIST: {
        name: 'Distribución T',
        description:
          'Devuelve la distribución T de Student para un valor dado y un número de grados de libertad suministrado (debe ser mayor o igual que 1). Acumulativo: TRUE = Función de distribución acumulativa, FALSE = Función de densidad de probabilidad.',
      },
      VARP: {
        name: 'Varianza (Población)',
        description: 'Devuelve la Varianza de los valores dados (Población).',
      },
      VAR: {
        name: 'Varianza (Muestra)',
        description: 'Devuelve la Varianza de los valores dados (Muestra).',
      },
      CONCAT: {
        name: 'Concatenar',
        description: 'Combina dos o más expresiones independientes en una única expresión.',
      },
      CONTAINS: {
        name: 'Contiene',
        description:
          'Devuelve verdadero si la expresión contiene el texto. Solo se puede usar como condición en IF o CASE WHEN.',
      },
      ENDSWITH: {
        name: 'Termina con',
        description:
          'Devuelve verdadero si la expresión termina con el texto. Solo se puede usar como condición en IF o CASE WHEN.',
      },
      LEFT: {
        name: 'Izquierda',
        description:
          'Devuelve los caracteres ubicados más a la izquierda de una expresión; longitud indica cuántos.',
      },
      LENGTH: {
        name: 'Longitud',
        description: 'Devuelve la longitud de la expresión.',
      },
      LIKE: {
        name: 'Coincide con patrón',
        description:
          'Devuelve verdadero si la expresión coincide con el patrón del texto. Use % para cualquier cantidad de caracteres y _ para un solo carácter. Solo se puede usar como condición en IF o CASE WHEN.',
      },
      REPLACEALL: {
        name: 'Reemplazar todo',
        description:
          'Devuelve la expresión con todas las apariciones de la cadena antigua reemplazadas por la cadena nueva.',
      },
      RIGHT: {
        name: 'Derecha',
        description:
          'Devuelve los caracteres ubicados más a la derecha de una expresión; longitud indica cuántos.',
      },
      STARTSWITH: {
        name: 'Comienza con',
        description:
          'Devuelve verdadero si la expresión comienza con el texto. Solo se puede usar como condición en IF o CASE WHEN.',
      },
      SUBSTRING: {
        name: 'Subcadena',
        description:
          'Devuelve los caracteres de una expresión a partir de la posición inicial. Si se omite longitud, devuelve todos los caracteres hasta el final. El primer carácter está en la posición 1.',
      },
      TOSTRING: {
        name: 'Convertir a cadena',
        description:
          'Convierte el valor de entrada a formato de cadena. Los campos de texto se devuelven sin cambios.',
      },
      ABS: {
        name: 'Valor absoluto',
        description: 'Devuelve el valor absoluto del valor dado.',
      },
      ACOS: {
        name: 'Arcocoseno',
        description:
          'Devuelve el ángulo, en radianes, cuyo coseno es la expresión numérica dada. También se conoce como arcocoseno.',
        note: 'ACOS solo admite valores de -1 a 1, por lo que el ejemplo usa el cociente entre el costo y los ingresos en lugar de una suma.',
      },
      ASIN: {
        name: 'Arcoseno',
        description:
          'Devuelve el ángulo, en radianes, cuyo seno es la expresión numérica dada. También se conoce como arcoseno.',
        note: 'ASIN solo admite valores de -1 a 1, por lo que el ejemplo usa el cociente entre el costo y los ingresos en lugar de una suma.',
      },
      ATAN: {
        name: 'Arcotangente',
        description:
          'Devuelve el ángulo, en radianes, cuya tangente es la expresión numérica dada. También se conoce como arcotangente.',
      },
      CEILING: {
        name: 'Techo',
        description: 'Devuelve un número redondeado hacia arriba al múltiplo más cercano de "1".',
      },
      COS: {
        name: 'Coseno',
        description: 'Devuelve el coseno trigonométrico del ángulo dado (en radianes).',
      },
      COSH: {
        name: 'Coseno hiperbólico',
        description: 'Devuelve el coseno hiperbólico del valor dado.',
      },
      COT: {
        name: 'Cotangente',
        description: 'Devuelve la cotangente trigonométrica del ángulo dado (en radianes).',
      },
      EXP: {
        name: 'Exponencial',
        description: 'Devuelve el valor exponencial del valor dado.',
      },
      FLOOR: {
        name: 'Piso',
        description: 'Devuelve el número redondeado hacia abajo al múltiplo más cercano de "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Devuelve el logaritmo en base-e del valor dado.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Devuelve el logaritmo en base-10 del valor dado.',
      },
      MOD: {
        name: 'Mod',
        description: 'Devuelve el resto después de que un número es dividido por un divisor.',
      },
      POWER: {
        name: 'Potencia',
        description: 'Devuelve el resultado del valor dado elevado a una potencia suministrada.',
      },
      QUOTIENT: {
        name: 'Cociente',
        description: 'Devuelve la parte entera de una división.',
      },
      ROUND: {
        name: 'Redondear',
        description: 'Devuelve el número redondeado a una cantidad de dígitos especificada.',
      },
      SIN: {
        name: 'Seno',
        description: 'Devuelve el seno trigonométrico del ángulo dado (en radianes).',
      },
      SINH: {
        name: 'Seno hiperbólico',
        description: 'Devuelve el seno hiperbólico del valor dado.',
      },
      SQRT: {
        name: 'Raíz cuadrada',
        description: 'Devuelve la raíz cuadrada del valor dado.',
      },
      SUM: {
        name: 'Suma',
        description: 'Calcula el total de los valores dados.',
        forms: {
          '1': 'Devuelve el total de los valores de agregación de todos los miembros agregados de agrupar por campo.',
        },
      },
      TAN: {
        name: 'Tangente',
        description: 'Devuelve la tangente trigonométrica del ángulo dado (en radianes).',
      },
      TANH: {
        name: 'Tanh',
        description: 'Devuelve la tangente hiperbólica del valor dado.',
      },
      ADDDAYS: {
        name: 'Sumar días',
        description: 'Devuelve la fecha y hora especificada más el número de días.',
      },
      ADDHOURS: {
        name: 'Sumar horas',
        description: 'Devuelve la fecha y hora especificada más el número de horas.',
      },
      ADDMINUTES: {
        name: 'Sumar minutos',
        description: 'Devuelve la fecha y hora especificada más el número de minutos.',
      },
      ADDMONTHS: {
        name: 'Sumar meses',
        description: 'Devuelve la fecha y hora especificada más el número de meses.',
      },
      ADDQUARTERS: {
        name: 'Sumar trimestres',
        description: 'Devuelve la fecha y hora especificada más el número de trimestres.',
      },
      ADDSECONDS: {
        name: 'Sumar segundos',
        description: 'Devuelve la fecha y hora especificada más el número de segundos.',
      },
      ADDYEARS: {
        name: 'Sumar años',
        description: 'Devuelve la fecha y hora especificada más el número de años.',
      },
      CURRENTDATE: {
        name: 'Fecha actual',
        description:
          'Devuelve la fecha de hoy, con la hora establecida en 00:00:00. No recibe argumentos.',
      },
      DDIFF: {
        name: 'Diferencia diaria',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en días.\nEn una medida, úsela dentro de una agregación, como AVG.',
        calculatedDimension: {
          description:
            'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en días.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Calcula la diferencia entre los datos de este mes y los del mes anterior. La resolución del tiempo en el widget/panel determina la dimensión del tiempo que se va a utilizar.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description:
          'Calcula la diferencia entre el período de tiempo actual y un período anterior.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Calcula la diferencia entre los datos de este trimestre y los del trimestre anterior. La resolución del tiempo en el widget/panel determina la dimensión del tiempo que se va a utilizar.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Calcula la diferencia entre los datos de esta semana y los de la semana anterior. La resolución del tiempo en el widget/panel determina la dimensión del tiempo que se va a utilizar.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          'Calcula la diferencia entre los datos de este año y los del año anterior. La resolución del tiempo en el widget/panel determina la dimensión del tiempo que se va a utilizar.',
      },
      GETDAY: {
        name: 'Obtener día',
        description:
          'Devuelve un número entero que representa el día de la fecha y hora especificada.',
      },
      GETHOUR: {
        name: 'Obtener hora',
        description:
          'Devuelve un número entero que representa la hora de la fecha y hora especificada.',
      },
      GETMINUTE: {
        name: 'Obtener minuto',
        description:
          'Devuelve un número entero que representa el minuto de la fecha y hora especificada.',
      },
      GETMONTH: {
        name: 'Obtener mes',
        description:
          'Devuelve un número entero que representa el mes de la fecha y hora especificada.',
      },
      GETQUARTER: {
        name: 'Obtener trimestre',
        description:
          'Devuelve un número entero que representa el trimestre de la fecha y hora especificada.',
      },
      GETSECOND: {
        name: 'Obtener segundo',
        description:
          'Devuelve un número entero que representa el segundo de la fecha y hora especificada.',
      },
      GETYEAR: {
        name: 'Obtener año',
        description:
          'Devuelve un número entero que representa el año de la fecha y hora especificada.',
      },
      GROWTH: {
        name: 'Crecimiento',
        description:
          'Calcula el crecimiento a lo largo del tiempo. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nPor ejemplo:\nSi en este mes su valor es 12, y en el mes anterior fue 10, su Crecimiento para este mes es 20% (0.2).\nCálculo: (12 - 10) / 10 = 0.2.\nSi en este año su valor es 80, y en el año anterior fue 100, su Crecimiento para este año es -20% ( -0.2).\nCálculo: (80 - 100) / 100 = -0.2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Calcula el crecimiento desde el mes anterior hasta el mes actual. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Calcula el crecimiento desde el trimestre anterior hasta el trimestre actual. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Calcula el crecimiento desde la semana anterior hasta la semana actual. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Calcula el crecimiento desde el año anterior hasta el año actual. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      GROWTHRATE: {
        name: 'Tasa de crecimiento',
        description:
          'Calcula la tasa de crecimiento a lo largo del tiempo. La resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nPor ejemplo:\nSi en este mes su valor es 12, y en el mes anterior fue 10, su Tasa de crecimiento para este mes es 12/10 = 120% (1.2).\nCálculo: 12 / 10 = 1.2.\nSi en este año su valor es 80, y en el año anterior fue 100, su Crecimiento para este año es 80/100 = 80% ( 0.8).\nCálculo: 80 / 100 = 0.8.',
      },
      HDIFF: {
        name: 'Diferencia horaria',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en horas.\nEn una medida, úsela dentro de una agregación, como AVG.',
        calculatedDimension: {
          description:
            'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en horas.',
        },
      },
      MNDIFF: {
        name: 'Diferencia en minutos',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en minutos.\nEn una medida, úsela dentro de una agregación, como AVG.',
      },
      MDIFF: {
        name: 'Diferencia mensual',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en meses.\nEn una medida, úsela dentro de una agregación, como AVG.',
        calculatedDimension: {
          description:
            'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en meses.',
        },
      },
      MTDAVG: {
        name: 'Promedio del mes a la fecha',
        description:
          'Devuelve el promedio móvil a partir del inicio del mes y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años.',
      },
      MTDSUM: {
        name: 'Suma del mes a la fecha',
        description:
          'Devuelve el total móvil a partir del inicio del mes y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años.',
      },
      NEXT: {
        name: 'Siguiente',
        description:
          'Devuelve el miembro del período de tiempo en el campo de fecha que se encuentra el número de períodos indicado después del miembro actual.\nEsta función solamente funciona como una función indicadora y no por sí misma.\nEl ejemplo devuelve el valor de 2 meses hacia adelante a partir del miembro actual.',
      },
      NOW: {
        name: 'Ahora',
        description:
          'Devuelve el valor para el período de tiempo actual. Admite día, mes, trimestre o año. La función Ahora recibe una dimensión de fecha y su nivel y devuelve todos los miembros de esa dimensión que coinciden con el tiempo de ejecución de la consulta actual.\nNota: Esta función solamente funciona como una función indicadora y no por sí misma.\nEl ejemplo devuelve el valor del día actual.',
      },
      PASTDAY: {
        name: 'Día anterior',
        description: 'Calcula el valor para el día anterior (previo).',
        forms: {
          '1': 'Devuelve el valor de fecha para el día anterior (previo).',
        },
      },
      PASTMONTH: {
        name: 'Mes anterior',
        description:
          'Calcula el valor para el mismo período en el mes anterior (previo).\nPor ejemplo:\nSi está buscando un día específico, verá el valor del mismo día en el mes anterior.',
        forms: {
          '1': 'Devuelve el valor de fecha para el mismo período en el mes anterior (previo).',
        },
      },
      PASTQUARTER: {
        name: 'Trimestre anterior',
        description:
          'Calcula el valor para el mismo período en el trimestre anterior (previo).\nPor ejemplo:\nSi está buscando un día específico, verá el valor del mismo día en el trimestre anterior.\nSi está buscando un mes específico, verá el valor del mismo mes en el trimestre anterior.',
        forms: {
          '1': 'Devuelve el valor de fecha para el mismo período en el trimestre anterior (previo).',
        },
      },
      PASTWEEK: {
        name: 'Semana anterior',
        description: 'Calcula el valor para el mismo período en la semana anterior (previa).',
        forms: {
          '1': 'Devuelve el valor de fecha para el mismo período en la semana anterior (previa).',
        },
      },
      PASTYEAR: {
        name: 'Año anterior',
        description:
          'Calcula el valor para el mismo período en el año anterior (previo).\nPor ejemplo:\nSi está buscando un día específico, verá el valor del mismo día en el año anterior.\nSi está buscando un mes específico, verá el valor del mismo mes en el año anterior.',
        forms: {
          '1': 'Devuelve el valor de fecha para el mismo período en el año anterior (previo).',
        },
      },
      PREV: {
        name: 'Anterior',
        description:
          'Devuelve el miembro del período de tiempo en el campo de fecha que se encuentra el número de períodos indicado antes del miembro actual. Esta función solamente funciona como una función indicadora y no por sí misma.\nEl ejemplo devuelve el valor de 2 meses atrás.',
      },
      QDIFF: {
        name: 'Diferencia trimestral',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en trimestres.\nEn una medida, úsela dentro de una agregación, como AVG.',
      },
      QTDAVG: {
        name: 'Promedio del trimestre a la fecha',
        description:
          'Devuelve el promedio móvil a partir del inicio del trimestre y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años.',
      },
      QTDSUM: {
        name: 'Suma del trimestre a la fecha',
        description:
          'Devuelve el total móvil a partir del inicio del trimestre y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años.',
      },
      SDIFF: {
        name: 'Diferencia en segundos',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en segundos.\nEn una medida, úsela dentro de una agregación, como AVG.',
      },
      TODATETIME: {
        name: 'Convertir a fecha y hora',
        description:
          'Convierte un valor de texto en una fecha y hora.\nLos formatos aceptados son:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nSi se omite la hora, se establece en 00:00:00.',
      },
      WTDAVG: {
        name: 'Promedio de la semana a la fecha',
        description:
          'Devuelve el promedio móvil a partir del inicio de la semana y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años, trimestres o meses.',
      },
      WTDSUM: {
        name: 'Suma de la semana a la fecha',
        description:
          'Devuelve el total móvil a partir del inicio de la semana y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.\nDevuelve 0 si la resolución de tiempo activa es años, trimestres o meses.',
      },
      YDIFF: {
        name: 'Diferencia anual',
        description:
          'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en años.\nEn una medida, úsela dentro de una agregación, como AVG.',
        calculatedDimension: {
          description:
            'Devuelve la diferencia entre la fecha de inicio y la fecha de finalización en años.',
        },
      },
      YTDAVG: {
        name: 'Promedio del año a la fecha',
        description:
          'Devuelve el promedio móvil a partir del inicio del año y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      YTDSUM: {
        name: 'Suma del año a la fecha',
        description:
          'Devuelve el total móvil a partir del inicio del año y hasta el miembro del período de tiempo actual.\nLa resolución de tiempo en el widget/panel determina la dimensión de tiempo que se va a utilizar.',
      },
      ALL: {
        name: 'Todos',
        description: 'Ignora el alcance definido en la dimensión.',
        note: 'El ejemplo obtiene las ventas de todos los países, independientemente de lo que contenga el filtro Country.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Devuelve el resultado de la primera condición que se evalúa como verdadera.\nSi ninguna condición es verdadera, se devuelve el resultado de ELSE, si está definido.',
      },
      IF: {
        name: 'If',
        description:
          'Devuelve "valor si verdadero" cuando la condición se cumple y "valor si falso" cuando no se cumple. Se admiten declaraciones condicionales anidadas.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          'Devuelve true (verdadero) si la expresión no contiene datos (Null). Se puede utilizar como una condición cuando se escriben declaraciones condicionales.',
        calculatedDimension: {
          description:
            'Devuelve verdadero si la expresión está vacía (Null) y falso si tiene un valor. Úsela solo en la condición de una instrucción CASE WHEN o IF.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'Devuelve verdadero si la expresión tiene un valor y falso si está vacía (Null). Úsela solo en la condición de una instrucción CASE WHEN o IF.',
      },
      BETWEEN: {
        name: 'Entre',
        description:
          'Devuelve verdadero si la expresión es mayor o igual que el límite inferior y menor o igual que el límite superior; de lo contrario, falso. Ambos extremos están incluidos. Funciona con campos numéricos y de fecha; devuelve falso si el límite inferior es mayor que el límite superior. Úsela solo en la condición de una instrucción CASE WHEN o IF.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Devuelve la primera expresión que tiene un valor (no es Null), comprobando de izquierda a derecha. Si todas están vacías (Null), devuelve Null. Funciona con campos numéricos, de texto y de fecha; todos los argumentos deben ser del mismo tipo. Solo el último argumento puede ser un valor constante.',
      },
      ORDERING: {
        name: 'Disposición',
        description:
          'Devuelve la posición de cada fila, 1, 2, 3…, como si las filas se hubieran ordenado según las expresiones dadas en orden ascendente.',
        note: 'Multiplique por -1 para ordenar de forma descendente; cada expresión siguiente deshace los empates. Todas las expresiones deben estar agregadas. Se usa sobre todo como argumento disposición de RDOUBLE y RINT.',
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          'Envía las agregaciones a R, ejecuta la expresión R sobre ellas y devuelve un número decimal para cada fila.\nEn la expresión R, args[[1]] es la primera agregación, args[[2]] la segunda, y así sucesivamente; el código debe devolver un valor por fila. El argumento disposición, creado con ORDERING(…), ordena las filas antes de que se envíen a R; se puede omitir.',
        forms: {
          '1': 'reciclar: TRUE reutiliza el resultado almacenado en caché, FALSE vuelve a ejecutar la expresión R; TRUE de forma predeterminada. Utilice FALSE cuando la expresión R sea aleatoria.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          'Envía las agregaciones a R, ejecuta la expresión R sobre ellas y devuelve un número entero para cada fila.\nEn la expresión R, args[[1]] es la primera agregación, args[[2]] la segunda, y así sucesivamente; el código debe devolver un valor por fila. El argumento disposición, creado con ORDERING(…), ordena las filas antes de que se envíen a R; se puede omitir.',
        forms: {
          '1': 'reciclar: TRUE reutiliza el resultado almacenado en caché, FALSE vuelve a ejecutar la expresión R; TRUE de forma predeterminada. Utilice FALSE cuando la expresión R sea aleatoria.',
        },
      },
      RSUM: {
        name: 'Suma móvil',
        description:
          'Total móvil de la medida: cada fila suma su valor al de las filas anteriores, según el orden de clasificación actual del widget.\nCon dos o más dimensiones en Filas, el total vuelve a empezar con cada valor de la dimensión exterior, por ejemplo, cada año.',
        forms: {
          '1': 'continuo: TRUE sigue acumulando la suma en todas las dimensiones de Filas en lugar de volver a empezar; FALSE de forma predeterminada.',
        },
      },
    },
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
      untitled: '(Sin título)',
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
        yourFormula: 'Tu fórmula',
        newFormula: 'Nueva fórmula',
        saveAsShared: 'Guardar como compartida',
        rankBy: 'Clasificar por',
        filter: 'Filtro de {{name}}',
      },
      titleBar: {
        backTo: 'Volver a {{name}}',
        backToFormula: 'Volver a la fórmula',
        backToYourFormula: 'Volver a tu fórmula',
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
        measure: 'Empezá a escribir tu expresión...',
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
        format: 'Dar formato a la fórmula',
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
    },
    preview: {
      title: 'Vista previa de resultados',
      placeholder: 'Ingresá una fórmula para ver su resultado',
      queryError: 'No se pudo ejecutar la fórmula (revisá la conexión de datos)',
      queryErrorReason: 'No se pudo ejecutar la fórmula: {{reason}}',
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
        label: 'Describí la fórmula que generará la IA',
        placeholder: 'Describí qué querés calcular…',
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
        hintEmpty: 'Escribí una fórmula para explicarla',
        title: 'Cómo funciona esta fórmula',
        busy: 'Explicando…',
        close: 'Cerrar explicación',
      },
      errors: {
        requestFailed: 'La solicitud de IA falló.',
        notConnected: 'No hay conexión con una instancia de Sisense.',
        quotaExhausted: 'Se agotó la cuota de uso de IA de esta instancia.',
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
        min: 'Mín',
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
      waitingForRanking: 'Para aplicar, elegí por qué clasificar {{name}}.',
      appliesToTokenOnly: 'Se aplica solo a este token',
      rankedBy: {
        editFormula: 'Editar fórmula de clasificación',
        byFormula: 'Clasifica {{name}} por la fórmula de arriba — un campo que elijas la reemplaza',
        byField:
          'Clasifica {{name}} por el campo que elijas — Más… para otra agregación, fx para una fórmula',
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
      bareColumn: '{{name}} es una columna. Escribila como [{{name}}].',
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
        descriptionPlaceholder: 'Describí qué calcula esta fórmula y cuándo usarla…',
        aiContextPlaceholder:
          'Explicá a las funciones de IA qué significa esta fórmula, sus limitaciones y cuándo preferirla…',
        nameRequired: 'El nombre es obligatorio.',
        nameTooShort_one: 'Usá al menos {{count}} carácter.',
        nameTooShort_few: 'Usá al menos {{count}} caracteres.',
        nameTooShort_many: 'Usá al menos {{count}} caracteres.',
        nameTooShort_other: 'Usá al menos {{count}} caracteres.',
        nameTooLong_one: 'Usá como máximo {{count}} carácter.',
        nameTooLong_few: 'Usá como máximo {{count}} caracteres.',
        nameTooLong_many: 'Usá como máximo {{count}} caracteres.',
        nameTooLong_other: 'Usá como máximo {{count}} caracteres.',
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
          'No hay ninguna fuente de datos sobre la que puedas crear una fórmula. Pedile a un administrador que comparta una con vos.',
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
        alerts: 'Alertas',
        hiddenFormulas_one: '{{count}} más sin acceso',
        hiddenFormulas_few: '{{count}} más sin acceso',
        hiddenFormulas_many: '{{count}} más sin acceso',
        hiddenFormulas_other: '{{count}} más sin acceso',
        hiddenDashboards_one: '{{count}} panel más sin acceso',
        hiddenDashboards_few: '{{count}} paneles más sin acceso',
        hiddenDashboards_many: '{{count}} paneles más sin acceso',
        hiddenDashboards_other: '{{count}} paneles más sin acceso',
        hiddenAlerts_one: '{{count}} alerta más sin acceso',
        hiddenAlerts_few: '{{count}} alertas más sin acceso',
        hiddenAlerts_many: '{{count}} alertas más sin acceso',
        hiddenAlerts_other: '{{count}} alertas más sin acceso',
      },
      delete: {
        title: 'Eliminar fórmula compartida',
        checking: 'Verificando dónde se usa…',
        body: '<name></name> se eliminará de la biblioteca. Esta acción no se puede deshacer.',
        notUsed: 'No se usa en ningún panel, widget, alerta ni otra fórmula compartida.',
        usageUnknown:
          'No se pudo verificar dónde se usa. Cualquier lugar que la use conservará una copia de su definición actual.',
        deleting: 'Eliminando…',
        failed: 'No se pudo eliminar la fórmula. Intentá de nuevo.',
      },
      duplicate: {
        copyName: 'Copia de {{name}}',
        copyNameNumbered: 'Copia de {{name}} ({{number}})',
      },
      off: {
        message:
          'Las fórmulas compartidas están desactivadas. Pedile a tu administrador de Sisense que las active.',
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
    language: 'es-AR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
