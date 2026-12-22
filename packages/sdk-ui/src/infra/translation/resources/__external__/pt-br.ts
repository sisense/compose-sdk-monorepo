/* eslint-disable sonarjs/no-duplicate-string -- Locale strings deliberately repeat across
   unrelated keys and across CLDR plural forms this language does not distinguish (Time
   Frame's `_few`/`_many` mirroring `_other`). Constants would fragment the translations. */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for Portuguese language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: 'O contexto do Sisense não está inicializado',
    restApiNotReady: 'A API REST não está inicializada',
    componentRenderError: 'Não é possível renderizar o componente',
    sisenseContextNoAuthentication: 'O método de autenticação não foi especificado',
    pivotQueryHttpNotSupported:
      'Esta versão do Sisense não pode carregar os dados da tabela dinâmica por HTTP',
    sisenseClient: {
      disposed: 'O cliente do Sisense foi encerrado',
      incompatible:
        'O cliente do Sisense foi criado com o Compose SDK {{clientVersion}}, mas o provedor usa {{version}}',
      urlMismatch:
        'A propriedade url ({{- url}}) não corresponde à URL do cliente do Sisense ({{- clientUrl}})',
    },
    chartNoSisenseContext:
      'Contexto do Sisense para o gráfico não encontrado. Para corrigir, envolva o componente com um provedor de contexto do Sisense ou forneça um conjunto de dados existente via props.',
    widgetByIdNoSisenseContext:
      'Contexto do Sisense para o widget do painel não encontrado. Para corrigir, envolva o componente com um provedor de contexto do Sisense.',
    widgetByIdInvalidIdentifier:
      'Falha ao recuperar o widget {{widgetOid}} do painel {{dashboardOid}}. ' +
      'Certifique-se de que o widget do painel existe e está acessível.',
    dashboardWidgetsInvalidIdentifiers:
      'Falha ao recuperar os widgets do painel {{dashboardOid}}. ' +
      'Certifique-se de que o painel existe e está acessível.',
    dashboardWidgetQuery: {
      widgetNotFound: 'O widget {{widgetId}} não está no painel',
      unsupportedWidgetType:
        'O widget {{widgetId}} do tipo {{widgetType}} não tem consulta: só gráficos e tabelas dinâmicas têm',
    },
    executeQueryNoSisenseContext:
      'Contexto do Sisense para execução de consulta não encontrado. Para corrigir, envolva o componente com um provedor de contexto do Sisense.',
    executeQueryNoDataSource: 'Nenhuma dataSource fornecida para executar a consulta',
    dataOptions: {
      noDimensionsAndMeasures:
        'Nenhuma dimensão ou medida encontrada. As opções de dados devem ter pelo menos uma dimensão ou medida.',
      attributeNotFound: 'O atributo "{{attributeName}}" não foi encontrado nos dados',
      measureNotFound: 'A medida "{{measureName}}" não foi encontrada nos dados',
      filterAttributeNotFound:
        'O atributo de filtro "{{attributeName}}" não foi encontrado nos dados',
      highlightAttributeNotFound:
        'O atributo de destaque "{{attributeName}}" não foi encontrado nos dados',
    },
    optionsTranslation: {
      invalidStyleOptions: "Opções de estilo inválidas para o gráfico '{{chartType}}'",
      invalidInternalDataOptions:
        "As opções de dados não foram convertidas corretamente para o gráfico '{{chartType}}'",
    },
    themeNotFound: 'Tema com oid {{themeOid}} não encontrado no ambiente Sisense conectado',
    paletteNotFound: "Paleta '{{paletteName}}' não encontrada no ambiente Sisense conectado",
    chartTypeNotSupported: 'Tipo de gráfico {{chartType}} não é suportado',
    tableNoColumns: "As opções de dados da tabela devem conter uma matriz 'columns'",
    unsupportedWidgetType:
      'Não é possível extrair props para o tipo de widget não suportado - {{widgetType}}',
    dashboardInvalidIdentifier:
      'Falha ao recuperar o painel {{dashboardOid}}. Certifique-se de que o painel existe e está acessível ao usuário atual.',
    sharedFormula: {
      identifierExpected:
        'Falha ao recuperar a fórmula compartilhada. Forneça oid ou name e datasource. ' +
        'Valores fornecidos: name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Falha ao buscar a fórmula compartilhada por oid {{oid}}',
      failedToFetchByName:
        'Falha ao buscar a fórmula compartilhada por name {{name}} e dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        'WidgetModelTranslator: O widget não pode ser transformado em DTO devido a uma propriedade incompleta ({{prop}})',
      unsupportedWidgetTypeDto:
        'WidgetModelTranslator: Salvar o widget do tipo {{chartType}} não é suportado',
      pivotWidgetNotSupported:
        'WidgetModelTranslator: O widget Pivot não é suportado para o método {{methodName}}',
      textWidgetNotSupported:
        'WidgetModelTranslator: O widget de texto não é suportado para o método {{methodName}}',
      onlyTableWidgetSupported:
        'WidgetModelTranslator: Apenas o widget de tabela é suportado para o método {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator: Apenas o widget Pivot é suportado para o método {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator: Apenas o widget de texto é suportado para o método {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator: Apenas o widget personalizado é suportado para o método {{methodName}}',
      unsupportedWidgetType: 'Tipo de widget não suportado: {{widgetType}}',
      unsupportedFusionWidgetType: 'Tipo de widget Fusion não suportado: {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      'A relação de filtros contém um filtro {{filterGuid}} que não pôde ser encontrado nos filtros fornecidos',
    invalidFilterType: 'Tipo de filtro inválido. Esperado: {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "O nível de data/hora 'seconds' não é suportado para esta fonte de dados",
    missingMenuRoot: 'Raiz do menu inicializada ausente',
    missingModalRoot: 'Raiz modal inicializada ausente',
    missingDataSource:
      "O valor 'dataSource' está ausente. Ele deve ser fornecido explicitamente ou um 'defaultDataSource' deve ser especificado no provedor de contexto do Sisense.",
    incorrectOnDataReadyHandler:
      "O manipulador 'onDataReady' deve retornar um objeto de dados válido",
    emptyModel: 'Modelo vazio',
    missingMetadata: 'Metadados ausentes',
    missingModelTitle: 'Título do modelo ausente',
    httpClientNotFound: 'HttpClient não encontrado.',
    serverSettingsNotLoaded: 'Falha ao carregar as configurações do servidor',
    requiredColumnMissing: 'Uma coluna obrigatória está ausente. {{hint}}',
    unexpectedChartType: 'Tipo de gráfico inesperado: {{chartType}}',
    noRowNumColumn: 'Os dados não têm coluna row num: {{columnName}}',
    tickIntervalCalculationFailed:
      'Não é possível calcular o intervalo de marca. Tente especificar a granularidade de data/hora.',
    polarChartDesignOptionsExpected:
      'Opções de design de gráfico polar esperadas para gráfico polar',
    polarChartDesignOptionsNotExpected:
      'Opções de design de gráfico polar não esperadas para gráfico não polar',
    indicatorInvalidRelativeSize:
      'Opções de tamanho relativo inválidas para o gráfico de indicador',
    unsupportedMapType: 'Tipo de mapa não suportado: {{mapType}}',
    mapLoadingFailed: 'Falha ao carregar o mapa',
    cascadingFilterOriginalNotFound:
      'Erro ao remontar os filtros em cascata. Filtro em cascata original não encontrado',
    dashboardLoadFailed: 'Falha ao carregar o painel. {{error}}',
    widgetLoadFailed: 'Falha ao carregar o widget. {{error}}',
    failedToAddWidget: 'Falha ao adicionar o widget ao painel',
    widgetEmptyResponse: 'Resposta vazia para o widget com oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Operador incorreto: {{operator}}',
    synchronizedFilterInvalidProps:
      'O hook `useSynchronizedFilter` deve usar pelo menos um de [non-null `filterFromProps`] ou [função `createEmptyFilter`]',
    unexpectedCacheValue: 'Valor de cache inesperado',
    notAMembersFilter: 'O filtro não é um MembersFilter',
    drilldownNoInitialDimension:
      'A dimensão inicial deve ser especificada para usar drilldown com componentes personalizados',
    otherWidgetTypesNotSupported: 'Outros tipos de widgets ainda não são suportados',
    dataBrowser: {
      dimensionNotFound: 'Dimensão com id {{dimensionId}} não encontrada',
      attributeNotFound: 'Atributo com id {{attributeId}} não encontrado',
    },
    addFilterPopover: {
      noDataSources:
        'Nenhuma fonte de dados disponível. Tente definir `dataSource` nos widgets ou `defaultDataSource` no nível do painel.',
    },
    tabberInvalidConfiguration: 'A configuração do widget Tabber é inválida',
  },
  notifications: {
    dismiss: 'Fechar notificação',
    auth: {
      sessionExpiredTitle: 'Sessão expirada',
      sessionExpiredMessage: 'Sua sessão expirou. Faça login novamente para continuar.',
      authenticationFailedTitle: 'Falha na autenticação',
      authenticationFailedMessage:
        'As credenciais fornecidas foram rejeitadas pela instância do Sisense.',
    },
    permission: {
      forbiddenTitle: 'Acesso negado',
      forbiddenMessage: 'Você não tem permissão para acessar estes dados.',
    },
    network: {
      unreachableTitle: 'Problema de conexão',
      unreachableMessage: 'Não foi possível acessar a instância do Sisense.',
    },
    server: {
      errorTitle: 'Erro do servidor',
      errorMessage: 'A instância do Sisense retornou um erro. Tente novamente mais tarde.',
    },
    general: {
      requestFailedTitle: 'Falha na solicitação',
      requestFailedMessage: 'Uma solicitação à instância do Sisense falhou.',
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Sem resultados',
  filters: 'Filtros',
  cancel: 'Cancelar',
  includeAll: 'Incluir tudo',
  formatting: {
    number: {
      abbreviations: {
        thousand: 'Mil',
        million: 'Mi',
        billion: 'Bi',
        trillion: 'Tri',
      },
    },
  },
  criteriaFilter: {
    displayModePrefix: 'Todos os itens',
    equals: 'Igual a {{val}}',
    notEquals: 'Diferente de {{val}}',
    lessThan: 'Menor que {{val}}',
    lessThanOrEqual: 'Menor ou igual a {{val}}',
    greaterThan: 'Maior que {{val}}',
    greaterThanOrEqual: 'Maior ou igual a {{val}}',
    between: 'Entre {{valA}} e {{valB}}',
    notBetween: 'Não entre {{valA}} e {{valB}}',
    top: 'Top {{valA}} por {{valB}}',
    bottom: 'Últimos {{valA}} por {{valB}}',
    is: 'É {{val}}',
    isNot: 'Não é {{val}}',
    contains: 'Contém {{val}}',
    notContains: `Não contém {{val}}`,
    startsWith: 'Começa com {{val}}',
    notStartsWith: `Não começa com {{val}}`,
    endsWith: 'Termina com {{val}}',
    notEndsWith: `Não termina com {{val}}`,
    like: 'É como {{val}}',
    byMeasure: 'Por medida',
    by: 'por',
  },
  dateFilter: {
    last: 'Último',
    next: 'Próximo',
    from: 'De',
    to: 'Até',
    count: 'Contagem',
    select: 'Selecionar',
    today: 'Hoje',
    days: 'Dias',
    weeks: 'Semanas',
    months: 'Meses',
    quarters: 'Trimestres',
    years: 'Anos',
    earliestDate: 'Data mais antiga',
    latestDate: 'Data mais recente',
    todayOutOfRange: 'Hoje está fora do intervalo de datas disponível',
    dateRange: {
      fromTo: '{{from}} até {{to}}',
      from: 'De {{val}}',
      to: 'Até {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Bigodes',
      box: 'Caixa',
      min: 'Mín',
      median: 'Mediana',
      max: 'Máx',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'do total',
      of: 'de',
    },
  },
  advanced: {
    tooltip: {
      min: 'Limite inferior',
      max: 'Limite superior',
      forecastValue: 'Valor da previsão',
      forecast: 'Previsão',
      trend: 'Tendência',
      trendLocalValue: 'Valor local',
      confidenceInterval: 'Intervalo de confiança',
      trendType: 'Tipo',
      trendDataKey: 'Dados de tendência',
      trendData: {
        min: 'Mín',
        max: 'Máx',
        median: 'Mediana',
        average: 'Média',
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
      setFilter: 'Definir filtro',
    },
    switch: {
      disable: 'Clique para desativar',
      enable: 'Clique para ativar',
    },
    lock: {
      locked: 'Bloqueado',
      lock: 'Bloquear filtro',
      unlock: 'Desbloquear filtro',
    },
    dateRange: {
      from: 'De',
      to: 'Até',
      invertedFrom: 'Deve ser anterior à data de término',
      invertedTo: 'Deve ser posterior à data de início',
    },
    numberRange: {
      minimum: 'Mínimo',
      maximum: 'Máximo',
      notSet: 'Não definido',
      clear: 'Limpar {{field}}',
    },
    rank: {
      rankedBy: 'Classificado por {{- field}}',
      rankedByLabel: 'Classificado por:',
      topBy: 'Top {{valA}} por:',
      bottomBy: 'Últimos {{valA}} por:',
      chooseRankedBy:
        'Escolha um campo para classificar em: Configurações do filtro › Classificado por',
      direction: 'Direção da classificação',
      count: 'Número de membros',
    },
    selectedCount: '{{count}} selecionados',
    allExceptCount: 'Todos exceto {{count}}',
    setupTitle: 'Configurar um widget de filtro',
    setupSubtitle: 'Defina uma dimensão e configure como o filtro funciona',
    emptySetup: 'Configurar filtro',
    conditionUnsupported: 'A condição está disponível para campos de texto, numéricos e de data',
    dateCondition: {
      onOrBefore: 'Em ou antes',
      onOrAfter: 'Em ou depois',
      includingCurrent: 'incluindo atual',
      includingCurrentLabel: 'Incluindo atual',
      countMin: 'Insira um número inteiro maior ou igual a 1',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} de {{- date}}',
      },
    },
    conditionNotRepresentable: 'Esta condição não pode ser editada aqui',
    controls: {
      findInList: 'Pesquisar na lista',
      enterValue: 'Digite o valor...',
      noMatches: 'Nenhuma correspondência',
      clearSelection: 'Limpar seleção',
      overflowCount: '+{{count}}',
      select: 'Selecionar',
      selectDateLevel: 'Selecionar nível de data',
      selectCondition: 'Selecionar condição',
      selectConnector: 'Selecionar E/OU',
      addCondition: '+ Adicionar condição',
      fillOrRemoveCondition: 'Preencha ou remova a condição',
      rangeOrderError: 'O segundo valor deve ser maior que o primeiro',
      betweenMin: 'Mínimo',
      betweenMax: 'Máximo',
      increaseCount: 'Aumentar',
      decreaseCount: 'Diminuir',
      selectValues: 'Selecionar {{level}}',
      clear: 'Limpar',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Opções de valor',
      moreValues_one: 'Mais {{count}} valor',
      moreValues_few: 'Mais {{count}} valores',
      moreValues_many: 'Mais {{count}} valores',
      moreValues_other: 'Mais {{count}} valores',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Opções de período',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: 'Mais {{count}} período',
      moreFrames_few: 'Mais {{count}} períodos',
      moreFrames_many: 'Mais {{count}} períodos',
      moreFrames_other: 'Mais {{count}} períodos',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable: 'Nenhum período disponível. Outros filtros já usam esses níveis de data.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: 'Hoje',
        yesterday: 'Ontem',
        tomorrow: 'Amanhã',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Esta semana',
          month: 'Este mês',
          quarter: 'Este trimestre',
          year: 'Este ano',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'Semana passada',
          week_few: 'Últimas {{count}} semanas',
          week_many: 'Últimas {{count}} semanas',
          week_other: 'Últimas {{count}} semanas',
          month_one: 'Mês passado',
          month_few: 'Últimos {{count}} meses',
          month_many: 'Últimos {{count}} meses',
          month_other: 'Últimos {{count}} meses',
          quarter_one: 'Trimestre passado',
          quarter_few: 'Últimos {{count}} trimestres',
          quarter_many: 'Últimos {{count}} trimestres',
          quarter_other: 'Últimos {{count}} trimestres',
          year_one: 'Ano passado',
          year_few: 'Últimos {{count}} anos',
          year_many: 'Últimos {{count}} anos',
          year_other: 'Últimos {{count}} anos',
          day_few: 'Últimos {{count}} dias',
          day_many: 'Últimos {{count}} dias',
          day_other: 'Últimos {{count}} dias',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'Próxima semana',
          week_few: 'Próximas {{count}} semanas',
          week_many: 'Próximas {{count}} semanas',
          week_other: 'Próximas {{count}} semanas',
          month_one: 'Próximo mês',
          month_few: 'Próximos {{count}} meses',
          month_many: 'Próximos {{count}} meses',
          month_other: 'Próximos {{count}} meses',
          quarter_one: 'Próximo trimestre',
          quarter_few: 'Próximos {{count}} trimestres',
          quarter_many: 'Próximos {{count}} trimestres',
          quarter_other: 'Próximos {{count}} trimestres',
          year_one: 'Próximo ano',
          year_few: 'Próximos {{count}} anos',
          year_many: 'Próximos {{count}} anos',
          year_other: 'Próximos {{count}} anos',
          day_few: 'Próximos {{count}} dias',
          day_many: 'Próximos {{count}} dias',
          day_other: 'Próximos {{count}} dias',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Esta e a semana passada',
          month: 'Este e o mês passado',
          quarter: 'Este e o trimestre passado',
          year: 'Este e o ano passado',
        },
        thisAndNext: {
          week: 'Esta e a próxima semana',
          month: 'Este e o próximo mês',
          quarter: 'Este e o próximo trimestre',
          year: 'Este e o próximo ano',
        },
      },
    },
    calendar: {
      selectDates: 'Selecionar datas',
      multipleDaysHint: 'Você pode selecionar vários dias',
      formatError: 'Siga o formato {{- format}}',
      nonexistent: 'Esta data não existe',
      chooseDate: 'Escolher data',
      chooseDates: 'Escolher datas',
      previousMonth: 'Mês anterior',
      nextMonth: 'Mês seguinte',
      previousYear: 'Ano anterior',
      nextYear: 'Ano seguinte',
      openCalendar: 'Abrir calendário',
      clearDate: 'Limpar data',
    },
  },
  unsupportedFilterMessage: 'Filtro não suportado (aplicado à consulta de dados)',
  unsupportedFilter: 'Filtro não suportado {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Limpar seleção',
    selectMenuItem: 'Selecionar',
    unselectMenuItem: 'Desmarcar',
  },
  customFilterTileMessage: 'filtrado com filtro personalizado',
  filterRelations: {
    and: 'E',
    or: 'OU',
    andOrFormulaApplied: 'Fórmula E/OU aplicada',
  },
  drilldown: {
    drillMenuItem: 'Detalhar',
    breadcrumbsAllSuffix: 'Tudo',
    breadcrumbsPrev: 'Ant',
    breadcrumbsNext: 'Próximo',
    popover: {
      members: 'Membros',
      table: 'Tabela',
      column: 'Coluna',
    },
  },
  widgetHeader: {
    addTitle: 'Adicionar título',
    info: {
      details: 'Detalhes do widget',
      tooltip: 'Clique para ver os detalhes completos',
    },
    chartTableToggle: {
      switchToTable: 'Alternar para tabela',
      switchToChart: 'Alternar para gráfico',
    },
    menu: {
      deleteWidget: 'Excluir widget',
      duplicateWidget: 'Duplicar widget',
      renameWidget: 'Renomear widget',
      distributeEqualWidth: 'Distribuir igualmente nesta linha',
      download: 'Baixar',
      csvFile: 'Arquivo CSV',
      excelFile: 'Arquivo do Excel',
      repeatRowsRecommended: 'Repetir linhas (Recomendado)',
      mergeRows: 'Mesclar linhas',
    },
  },
  customWidgets: {
    registerPrompt:
      'Tipo de widget personalizado desconhecido: {{customWidgetType}}. Por favor, registre este widget personalizado.',
  },
  narrativeWidget: {
    generate: 'Gerar narrativa',
    regenerate: 'Gerar novamente',
    retry: 'Tentar gerar novamente',
    disclaimer: 'O conteúdo é alimentado por IA, então erros são possíveis.',
    updatedAt: 'Atualizado em {{timestamp}}',
    copy: 'Copiar para a área de transferência',
    copied: 'Copiado',
    creditsUsed: '{{usagePercentage}}% dos créditos de IA foram usados.',
    aiContextHint: 'Para um melhor desempenho,<br/>adicione <strong>Contexto de IA</strong>',
    noDataTitle: 'Nenhum dado do painel disponível',
    noDataDescription:
      'Quando os dados do painel estiverem disponíveis, você poderá gerar uma narrativa.',
    failedTitle: 'Não foi possível gerar a narrativa',
    failedDescription:
      'Tente novamente mais tarde. Se o problema persistir, entre em contato com seu administrador.',
    widgetUnavailable: 'O widget não está mais disponível.',
  },
  ai: {
    analyticsChatbot: 'Chatbot de análise',
    dataTopics: 'Tópicos de dados',
    chatbotDescription:
      'O chatbot de análise foi projetado para ajudá-lo a interagir com seus dados usando linguagem natural.',
    topicSelectPrompt: 'Escolha um tópico que você gostaria de explorar:',
    preview: 'Visualização',
    clearHistoryPrompt: 'Deseja limpar este chat?',
    config: {
      inputPromptText: 'Faça uma pergunta ou digite "/" para obter ideias',
      welcomeText:
        'Bem-vindo ao Assistente de Análise! Posso ajudá-lo a explorar e obter insights de seus dados.',
      suggestionsWelcomeText: 'Algumas perguntas que você pode ter:',
    },
    buttons: {
      insights: 'Insights',
      correctResponse: 'Resposta correta',
      incorrectResponse: 'Resposta incorreta',
      clearChat: 'Limpar chat',
      refresh: 'Atualizar',
      readMore: 'Mostrar mais',
      collapse: 'Recolher',
      yes: 'Sim',
      no: 'Não',
      seeMore: 'Ver mais',
      generateNarrative: 'Gerar narrativa de IA',
      hideNarrative: 'Ocultar narrativa de IA',
    },
    disclaimer: {
      poweredByAi: 'O conteúdo é alimentado por IA, então surpresas e erros são possíveis.',
      rateRequest: 'Por favor, avalie as respostas para que possamos melhorar!',
    },
    errors: {
      chatUnavailable: 'Chat indisponível. Por favor, tente novamente mais tarde.',
      fetchHistory:
        'Algo deu errado e não conseguimos recuperar o thread do chat. Vamos começar de novo!',
      recommendationsNotAvailable:
        'As recomendações não estão disponíveis no momento. Tente novamente em alguns minutos.',
      insightsNotAvailable: 'Nenhum insight disponível.',
      VectorDBEmptyResponseError:
        'A configuração de IA não está pronta, aguarde alguns minutos e tente novamente.',
      LlmBadConfigurationError:
        'A configuração do LLM está incorreta. Entre em contato com seu administrador para atualizar a configuração do provedor LLM.',
      ChartTypeUnsupportedError: 'O tipo de gráfico solicitado não é suportado.',
      BlockedByLlmContentFiltering:
        'Esta pergunta está bloqueada por nossa política de gerenciamento de conteúdo. Por favor, tente fazer uma pergunta diferente.',
      LlmContextLengthExceedsLimitError:
        'Parece que você atingiu o limite de comprimento da mensagem, limpe esta conversa.',
      UserPromptExeedsLimitError:
        'A solicitação excede o limite. Reformule sua pergunta e use uma solicitação mais curta.',
      unexpectedChatResponse:
        'Ops, algo deu errado. Por favor, tente novamente mais tarde ou tente fazer uma pergunta diferente.',
      unexpected: 'Ops, algo deu errado. Por favor, tente novamente mais tarde.',
      unknownResponse: 'Tipo de resposta desconhecido recebido, resposta bruta=',
      invalidInput: 'Entrada inválida',
      noAvailableDataTopics:
        'Nenhum dos modelos de dados ou perspectivas fornecidos está disponível',
      failedToFetchCreditBalance: 'Falha ao buscar o saldo de créditos',
    },
    quota: {
      exceededErrorTitle: 'As respostas de IA não estão disponíveis no momento.',
      exceededErrorDescription:
        'Você atingiu a cota mensal de IA da sua empresa. A cota será renovada automaticamente no próximo ciclo de uso mensal.',
      warningDescription: 'Você usou {{usagePercentage}}% da cota mensal de IA da sua empresa.',
    },
  },
  attribute: {
    datetimeName: {
      years: 'Anos em {{columnName}}',
      quarters: 'Trimestres em {{columnName}}',
      months: 'Meses em {{columnName}}',
      weeks: 'Semanas em {{columnName}}',
      days: 'Dias em {{columnName}}',
      hours: 'Horas em {{columnName}}',
      minutes: 'Minutos em {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Aplicar',
      cancel: 'Cancelar',
      selectAll: 'Selecionar tudo',
      clearAll: 'Limpar tudo',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        'Nem todos os valores são exibidos. Role a lista para baixo para carregar os valores restantes. Você também pode usar a condição "Não é" abaixo para excluir valores específicos.',
    },
    labels: {
      includeAll: 'Incluir tudo (nenhum filtro aplicado)',
      allowMultiSelection: 'Permitir seleção múltipla para listas',
      from: 'De',
      to: 'Até',
      includeCurrent: 'Incluindo atual',
      rankedBy: 'Classificado por',
      selectField: 'Selecionar campo',
    },
    placeholders: {
      selectFromList: 'Selecionar da lista',
      enterEntry: 'Digite sua entrada...',
      enterValue: 'Digite o valor...',
      select: 'Selecionar',
    },
    conditions: {
      exclude: 'Não é',
      contains: 'Contém',
      notContain: 'Não contém',
      startsWith: 'Começa com',
      notStartsWith: 'Não começa com',
      endsWith: 'Termina com',
      notEndsWith: 'Não termina com',
      equals: 'Igual a',
      notEquals: 'Diferente de',
      isEmpty: 'Está vazio',
      isNotEmpty: 'Não está vazio',
      lessThan: 'Menor que',
      lessThanOrEqual: 'Igual ou menor que',
      greaterThan: 'Maior que',
      greaterThanOrEqual: 'Igual ou maior que',
      isWithin: 'Está dentro',
      between: 'Entre',
      top: 'Top',
      bottom: 'Últimos',
    },
    validationErrors: {
      invalidNumber: 'Apenas números',
      invalidNumericRange: '"Até" deve ser maior que "De"',
    },
    datetimeLevels: {
      year: 'Ano',
      year_one: 'Ano',
      year_few: 'Anos',
      year_many: 'Anos',
      year_other: 'Anos',
      quarter: 'Trimestre',
      quarter_one: 'Trimestre',
      quarter_few: 'Trimestres',
      quarter_many: 'Trimestres',
      quarter_other: 'Trimestres',
      month: 'Mês',
      month_one: 'Mês',
      month_few: 'Meses',
      month_many: 'Meses',
      month_other: 'Meses',
      week: 'Semana',
      week_one: 'Semana',
      week_few: 'Semanas',
      week_many: 'Semanas',
      week_other: 'Semanas',
      day: 'Dia',
      day_one: 'Dia',
      day_few: 'Dias',
      day_many: 'Dias',
      day_other: 'Dias',
      aggrigatedHour: 'Hora (agregada)',
      aggrigatedMinutesRoundTo15: '15 min (agregado)',
    },
    relativeTypes: {
      last: 'Último',
      this: 'Este',
      next: 'Próximo',
    },
    datetimePositions: {
      before: 'Antes',
      after: 'Depois',
    },
    description: {
      selectedCount_one: '{{count}} selecionado',
      selectedCount_few: '{{count}} selecionados',
      selectedCount_many: '{{count}} selecionados',
      selectedCount_other: '{{count}} selecionados',
      accordingToCondition: 'De acordo com a condição',
      range: 'De {{from}} a {{to}}',
      showing: 'Exibindo:',
    },
  },
  dataBrowser: {
    addFilter: 'Adicionar filtro',
    selectField: 'Selecionar campo',
    configureFilter: 'Configurar filtro',
    noResults: 'Sem resultados',
    searchPlaceholder: 'Pesquisar',
    more: 'Mais...',
    filter: 'Filtro',
    addMeasure: 'Adicionar medida',
    formula: 'Fórmula',
  },
  pivotTable: {
    grandTotal: 'Total geral',
    subTotal: 'Total {{value}}',
    limits: {
      baseNote:
        'Os totais podem se referir aos dados completos se definidos pelo proprietário do painel. Se disponível, você pode usar filtros para exibir menos linhas e colunas.',
      rowsLimit: 'A tabela dinâmica está limitada a {{recordsCount}} registros',
      columnsLimit: 'A tabela dinâmica está limitada a {{columnsCount}} colunas',
      columnsAndRowsLimit:
        'A tabela dinâmica está limitada a {{recordsCount}} registros e {{columnsCount}} colunas',
    },
    headerFilter: {
      openFilter: 'Filtrar {{field}}',
      openFilteredFilter: 'Filtrar {{field}}, filtrado',
      lockedNote: 'Bloqueado pelo proprietário do painel',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Desfazer',
      redo: 'Refazer',
      cancel: 'Cancelar',
      apply: 'Aplicar',
      editLayout: 'Editar layout',
      viewMode: 'Alternar para o modo de visualização',
      showFilters: 'Mostrar filtros',
      hideFilters: 'Ocultar filtros',
      columns: 'Colunas',
      column: 'Coluna',
    },
    filtersPanel: {
      updateOnEveryChange: 'Atualizar a cada alteração',
    },
    updateBall: {
      caption: 'ATUALIZAR',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Ir para',
    jumpableTooltip: 'Este widget é navegável',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Primeiro mês',
      lastMonth: 'Último mês',
      previousMonth: 'Mês anterior',
      nextMonth: 'Próximo mês',
      previousGroup: 'Grupo anterior',
      nextGroup: 'Próximo grupo',
    },
  },
  filterTile: {
    menu: {
      lock: 'Bloquear',
      unlock: 'Desbloquear',
      lockGroup: 'Bloquear grupo',
      unlockGroup: 'Desbloquear grupo',
    },
    toggleSwitch: 'Ativar/desativar filtro',
    linkedToWidget: {
      label: 'Vinculado ao widget de filtro',
      tooltip:
        'Este filtro não pode ser editado no painel de filtros. Altere os valores diretamente no painel.',
      infoAriaLabel: 'Informações sobre o vínculo com o widget de filtro',
    },
    convertToWidget: {
      menuItem: 'Adicionar ao painel',
      dialog: {
        title: 'Adicionar ao painel',
        confirm: 'Adicionar',
        question: 'Deseja adicioná-lo mesmo assim?',
        stem: 'Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel:',
        single: {
          makeRegular:
            'Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel, ele será convertido em filtro normal.',
          includeAll:
            "Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel, ele será convertido em filtro 'Incluir tudo'.",
        },
        changes: {
          makeRegular: 'ele será convertido em filtro normal',
          includeAll: "ele será convertido em filtro 'Incluir tudo'",
        },
      },
    },
  },
  chart: {
    indicator: {
      label: 'Gráfico de indicador',
    },
    visualization: {
      label: 'Visualização de dados',
    },
    pivotTable: {
      label: 'Tabela dinâmica',
    },
    table: {
      label: 'Tabela de dados',
      totalRows: 'Total de linhas: {{formattedCount}}',
      rowsRange: 'Linhas {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'O gráfico Sankey tem {{stageCount}} estágios; mais de {{softLimit}} costuma produzir um diagrama ilegível. Use menos colunas de categoria ou filtros mais restritivos.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'vs ano anterior',
      vsPriorQuarter: 'vs trimestre anterior',
      vsPriorMonth: 'vs mês anterior',
      vsPriorWeek: 'vs semana anterior',
      vsPriorDay: 'vs dia anterior',
      vsPriorPeriod: 'vs período anterior',
      vsBaseline: 'vs {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: '{{percent}} da meta ({{goalValue}})',
      toGo: 'Faltam {{value}}',
    },
    percentFormat: '{{sign}}{{value}}%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} selecionados',
      latestOfSelected: '{{period}} · último de {{count}}',
    },
  },
  loadingOverlay: {
    label: 'Carregando conteúdo',
  },
  queryDefinition: {
    showMorePills: 'Mostrar mais {{count}}',
    showLess: 'Mostrar menos',
    connectorBy: 'por',
    connectorWhere: 'onde',
    tooltipType: 'Tipo',
    tooltipColumn: 'Coluna',
    tooltipFormula: 'Fórmula',
    filterPill: {
      customFilter: 'filtro personalizado',
      empty: 'vazio',
      notEmpty: 'não vazio',
      not: 'não {{value}}',
      and: 'e',
      or: 'ou',
      moreValues: '{{values}} +{{count}} mais',
      range: '{{from}} a {{to}}',
      fromToLatest: '{{from}} até a data mais recente',
      earliestTo: 'data mais antiga até {{to}}',
      dependentOn: 'depende de {{parents}}',
      dependentFilter: 'filtro dependente',
      text: {
        contains: 'contém {{value}}',
        startsWith: 'começa com {{value}}',
        endsWith: 'termina com {{value}}',
        doesntEqual: 'diferente de {{value}}',
        doesntStartWith: 'não começa com {{value}}',
        doesntContain: 'não contém {{value}}',
        doesntEndWith: 'não termina com {{value}}',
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
        lastTo: '{{count}} {{unit}} até {{date}}',
        nextFrom: '{{count}} {{unit}} a partir de {{date}}',
        includingCurrent: '{{period}}, incluindo o atual',
        withOffset: '{{period}}, deslocamento {{offset}}',
        today: 'hoje',
        thisWeek: 'esta semana',
        thisMonth: 'este mês',
        thisQuarter: 'este trimestre',
        thisYear: 'este ano',
      },
      units: {
        year_one: 'ano',
        year_few: 'anos',
        year_many: 'anos',
        year_other: 'anos',
        quarter_one: 'trimestre',
        quarter_few: 'trimestres',
        quarter_many: 'trimestres',
        quarter_other: 'trimestres',
        month_one: 'mês',
        month_few: 'meses',
        month_many: 'meses',
        month_other: 'meses',
        week_one: 'semana',
        week_few: 'semanas',
        week_many: 'semanas',
        week_other: 'semanas',
        day_one: 'dia',
        day_few: 'dias',
        day_many: 'dias',
        day_other: 'dias',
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
    countShort: 'Quant. de {{level}}',
    countDistinct: 'Contagem exclusiva',
    count: 'Contar tudo',
    average: 'Média',
    sum: 'Soma',
    min: 'Mín',
    max: 'Máx',
    stdev: 'Desvio-padrão',
    median: 'Mediana',
    variance: 'Variância',
  },
  browser: {
    searchPlaceholder: 'Pesquisar',
    searchAriaLabel: 'Pesquisar',
    clearSearch: 'Limpar pesquisa',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Nenhum resultado para “{{query}}”',
    noItems: 'Nenhum item para mostrar',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Nenhum item corresponde a estes filtros',
    clearFilters: 'Limpar filtros',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Pesquisar em {{filter}}',
      searchPlaceholder: 'Pesquisar',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Nenhum resultado',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Limpar {{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Ordenar por',
    },
    nothingSelected: 'Nada selecionado',
    selectedCount_one: '{{count}} item selecionado',
    selectedCount_few: '{{count}} itens selecionados',
    selectedCount_many: '{{count}} itens selecionados',
    selectedCount_other: '{{count}} itens selecionados',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Selecionar item',
    clearSelection: 'Limpar seleção',
    confirmButton: 'Selecionar',
    cancelButton: 'Cancelar',
    list: {
      nameColumn: 'Nome',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Selecionar tudo nesta página',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'ordem crescente',
      sortedDescending: 'ordem decrescente',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Redimensionar a coluna {{column}}',
    },
    view: {
      label: 'Visualização',
      grid: 'Visualização em grade',
      list: 'Visualização em lista',
    },
    pager: {
      label: 'Páginas',
      rowsPerPage: 'Linhas por página:',
      previous: 'Anterior',
      next: 'Próxima',
      /** Name of a page number button. */
      goToPage: 'Página {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} de {{count}} item',
      range_few: '{{from}}–{{to}} de {{count}} itens',
      range_many: '{{from}}–{{to}} de {{count}} itens',
      range_other: '{{from}}–{{to}} de {{count}} itens',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Nenhum widget para mostrar',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Nenhum widget corresponde a estes filtros',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Fonte de dados',
        dashboard: 'Painel',
        widgetType: 'Tipo de widget',
        chartType: 'Tipo de gráfico',
        owner: 'Autor',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Recentes',
        lastModified: 'Última modificação',
        name: 'Nome',
        dashboard: 'Painel',
        author: 'Autor',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Gráfico',
        pivot: 'Tabela dinâmica',
        text: 'Texto',
        filter: 'Filtro',
        narrative: 'Narrativa',
        custom: 'Personalizado',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Área',
        areamap: 'Mapa de áreas',
        arearange: 'Intervalo de área',
        bar: 'Barras',
        boxplot: 'Diagrama de caixa',
        calendarHeatmap: 'Mapa de calor de calendário',
        column: 'Colunas',
        funnel: 'Funil',
        indicator: 'Indicador',
        kpi: 'KPI',
        line: 'Linhas',
        pie: 'Pizza',
        polar: 'Polar',
        sankey: 'Sankey',
        scatter: 'Dispersão',
        scattermap: 'Mapa de dispersão',
        streamgraph: 'Gráfico de fluxo',
        sunburst: 'Explosão solar',
        table: 'Tabela',
        treemap: 'Mapa de árvore',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} de {{count}} widget',
      pageRange_few: '{{from}}–{{to}} de {{count}} widgets',
      pageRange_many: '{{from}}–{{to}} de {{count}} widgets',
      pageRange_other: '{{from}}–{{to}} de {{count}} widgets',
      selectedCount_one: '{{count}} widget selecionado',
      selectedCount_few: '{{count}} widgets selecionados',
      selectedCount_many: '{{count}} widgets selecionados',
      selectedCount_other: '{{count}} widgets selecionados',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensões',
        measures: 'Medidas',
        dashboard: 'Painel',
        dataSource: 'Fonte de dados',
        author: 'Autor',
        lastModified: 'Modificado',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# únicos',
    count: 'n. de',
    sum: 'Total',
    average: 'Média',
    min: 'Mín',
    max: 'Máx',
    median: 'Mediana de',
    variance: 'Variância de',
    stdev: 'Desvio padrão de',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Estatística',
        text: 'Texto',
        math: 'Matemática',
        datetime: 'Data e hora',
        other: 'Outro',
      },
      args: {
        rExpression: 'expressão R',
        aggregation: 'agregação',
        condition: 'condição',
        continuous: 'contínuo',
        cumulative: 'acumulado',
        dateField: 'campo de data',
        decimalPlaces: 'casas decimais',
        degreesOfFreedom: 'graus de liberdade',
        divisor: 'divisor',
        endDate: 'data final',
        expression: 'expressão',
        field: 'campo',
        groupByField: 'grupo por campo',
        high: 'limite superior',
        lambda: 'lambda',
        length: 'comprimento',
        low: 'limite inferior',
        mean: 'média',
        newString: 'string nova',
        numberOfDays: 'número de dias',
        numberOfHours: 'número de horas',
        numberOfMinutes: 'número de minutos',
        numberOfMonths: 'número de meses',
        numberOfPeriods: 'número de períodos',
        numberOfQuarters: 'número de trimestres',
        numberOfSeconds: 'número de segundos',
        numberOfYears: 'número de anos',
        numericField: 'campo numérico',
        oldString: 'string antiga',
        ordering: 'ordenar',
        power: 'potência',
        rankType: 'tipo de classificação',
        recycle: 'reciclar',
        result: 'resultado',
        standardDeviation: 'desvio padrão',
        startDate: 'data inicial',
        startPosition: 'posição inicial',
        text: 'texto',
        valueIfFalse: 'valor se falso',
        valueIfTrue: 'valor se verdadeiro',
      },
      AVG: {
        name: 'Média',
        description: 'Calcula a média dos valores determinados.',
        forms: {
          '1': 'Retorna a média dos valores de agregação de todos os membros agregados de grupo por campo.',
        },
      },
      CONTRIBUTION: {
        name: 'Contribuição',
        description: 'Calcula a percentagem do total.',
      },
      CORREL: {
        name: 'Correlação',
        description: 'Retorna o coeficiente de correlação dos dois campos numéricos.',
        forms: {
          '1': 'Retorna o coeficiente de correlação dos dois campos numéricos agrupados por outro campo.',
        },
      },
      COUNT: {
        name: 'Contagem',
        description: 'Conta o número de valores exclusivos dentro dos valores determinados.',
        forms: {
          '1': 'Retorna o número de valores exclusivos de agregação de todos os membros agregados de grupo por campo.',
        },
      },
      DUPCOUNT: {
        name: 'Contar tudo',
        description: 'Retorna a contagem real de itens da lista determinada, incluindo duplicatas.',
      },
      COVARP: {
        name: 'Covariância (população)',
        description: 'Retorna a covariância de população de campo numérico A e campo numérico B.',
        forms: {
          '1': 'Retorna a covariância de população das duas agregações, agrupadas pelo grupo por campo.',
        },
      },
      COVAR: {
        name: 'Covariância (amostra)',
        description: 'Retorna a covariância de amostragem de campo numérico A e campo numérico B.',
        forms: {
          '1': 'Retorna a covariância de amostragem das duas agregações fornecidas, agrupadas pelo grupo por campo.',
        },
      },
      EXPONDIST: {
        name: 'Distribuição exponencial',
        description:
          'Retorna a distribuição exponencial para um determinado valor e um lambda do parâmetro de distribuição fornecida. Acumulado: TRUE = função de distribuição cumulativa, FALSE = função de densidade de probabilidade.',
      },
      INTERCEPT: {
        name: 'Intercepto',
        description:
          'Retorna o intercepto da linha de regressão linear através de uma série fornecida de valores x e y.',
      },
      LARGEST: {
        name: 'Maior',
        description: 'Retorna o k-ésimo maior valor em um campo.',
      },
      MAX: {
        name: 'Máximo',
        description: 'Retorna o valor máximo entre os valores determinados.',
        forms: {
          '1': 'Retorna a data mais recente entre as datas determinadas.',
          '2': 'Retorna o valor máximo de agregação de todos os membros agregados de grupo por campo.',
        },
      },
      MEDIAN: {
        name: 'Mediana',
        description: 'Calcula a mediana dos valores determinados.',
      },
      MIN: {
        name: 'Mínimo',
        description: 'Retorna o valor mínimo entre os valores determinados.',
        forms: {
          '1': 'Retorna a data mais antiga entre as datas determinadas.',
          '2': 'Retorna o valor mínimo de agregação de todos os membros agregados de grupo por campo.',
        },
      },
      MODE: {
        name: 'Moda',
        description: 'Retorna o valor que ocorre com mais frequência em um campo.',
      },
      NORMDIST: {
        name: 'Distribuição normal',
        description:
          'Retorna a distribuição normal para um determinado valor, uma média de distribuição fornecida e o desvio padrão. Acumulado: TRUE = Função de Distribuição Normal Cumulativa, FALSE = Função de Densidade de Probabilidade Normal.',
      },
      PERCENTILE: {
        name: 'Percentil',
        description:
          'Retorna o valor do k-ésimo percentil do campo determinado. k é qualquer número entre 0 e 1, inclusive.',
        forms: {
          '1': 'Retorna o k-ésimo percentil dos valores de agregação dos membros do grupo por campo. k é qualquer número entre 0 e 1, inclusive.',
        },
      },
      POISSONDIST: {
        name: 'Distribuição Poisson',
        description:
          'Retorna a distribuição Poisson para um determinado valor e uma média de distribuição fornecida. Acumulado: TRUE = função de distribuição cumulativa, FALSE = função de massa de probabilidade.',
      },
      QUARTILE: {
        name: 'Quartil',
        description:
          'Retorna o k-ésimo quartil para o campo determinado.\nk = 0 retorna o valor mínimo.\nk = 1 retorna o primeiro quartil (percentil 25).\nk = 2 retorna o valor mediano (percentil 50).\nk = 3 retorna o terceiro quartil (percentil 75).\nk = 4 retorna o valor máximo.',
        forms: {
          '1': 'Retorna o k-ésimo quartil da expressão numérica determinada, por grupo por campo.',
        },
      },
      RANK: {
        name: 'Classificação',
        description:
          'Retorna a classificação de um valor em uma lista de valores.\n"ASC/DESC" - Opcional. Por padrão, a ordem de classificação é ascendente.\n"tipo de classificação" - Opcional. Por padrão, o tipo é a classificação da competição padrão (classificação "1224"). Também são compatíveis a classificação da competição modificada (classificação "1334"), a classificação densa (classificação "1223") e a classificação ordinal (classificação "1234").',
        forms: {
          '1': 'Retorna a classificação de um valor em uma lista de valores.\n"ASC/DESC" - Opcional. Por padrão, a ordem de classificação é ascendente.\n"tipo de classificação" - Opcional. Por padrão, o tipo é a classificação da competição padrão (classificação "1224"). Também são compatíveis a classificação da competição modificada (classificação "1334"), a classificação densa (classificação "1223") e a classificação ordinal (classificação "1234").\ngrupo por campo 1, grupo por campo 2, … - Campos de partições de classificação; cada um também deve ser uma dimensão do widget.',
        },
      },
      SKEWP: {
        name: 'Assimetria (população)',
        description:
          'Retorna a assimetria da distribuição de um valor determinado na população. Com um grupo por campo, retorna a assimetria da agregação sobre os membros desse campo.',
        forms: {
          '1': 'Retorna a assimetria da distribuição dos valores de agregação dos membros do grupo por campo, na população.',
        },
      },
      SKEW: {
        name: 'Assimetria (amostra)',
        description:
          'Retorna a assimetria da distribuição de um valor determinado (amostra). Com um grupo por campo, retorna a assimetria da agregação sobre os membros desse campo.',
        forms: {
          '1': 'Retorna a assimetria da distribuição dos valores de agregação dos membros do grupo por campo.',
        },
      },
      SLOPE: {
        name: 'Inclinação',
        description:
          'Retorna a inclinação de uma linha de regressão linear através da série fornecida de valores x e y.\nNota: Os tipos de dados Data e Hora não são suportados. Converta esses tipos para campos numéricos personalizados.',
      },
      STDEVP: {
        name: 'Desvio padrão (população)',
        description: 'Retorna o desvio-padrão dos valores determinados (população).',
      },
      STDEV: {
        name: 'Desvio padrão (amostra)',
        description: 'Retorna o desvio-padrão dos valores determinados (amostragem).',
      },
      TDIST: {
        name: 'Distribuição T',
        description:
          'Retorna a distribuição T de Student para um determinado valor e um número fornecido de graus de liberdade (deve ser ≥ 1). Acumulado: TRUE = Função de Distribuição Cumulativa, FALSE = Função de Densidade de Probabilidade.',
      },
      VARP: {
        name: 'Variância (população)',
        description: 'Retorna a variância dos valores determinados (população).',
      },
      VAR: {
        name: 'Variância (amostra)',
        description: 'Retorna a variância dos valores determinados (amostragem).',
      },
      CONCAT: {
        name: 'Concatenar',
        description: 'Combina duas ou mais expressões separadas em uma única expressão.',
      },
      CONTAINS: {
        name: 'Contém',
        description:
          'Retorna verdadeiro se a expressão contém o texto. Só pode ser usada como condição em IF ou CASE WHEN.',
      },
      ENDSWITH: {
        name: 'Termina com',
        description:
          'Retorna verdadeiro se a expressão termina com o texto. Só pode ser usada como condição em IF ou CASE WHEN.',
      },
      LEFT: {
        name: 'Esquerda',
        description:
          'Retorna os caracteres mais à esquerda de uma expressão, na quantidade definida por comprimento.',
      },
      LENGTH: {
        name: 'Comprimento',
        description: 'Retorna o comprimento da expressão.',
      },
      LIKE: {
        name: 'Corresponde ao padrão',
        description:
          'Retorna verdadeiro se a expressão corresponde ao padrão do texto. Use % para qualquer número de caracteres e _ para um único caractere. Só pode ser usada como condição em IF ou CASE WHEN.',
      },
      REPLACEALL: {
        name: 'Substituir tudo',
        description:
          'Retorna a expressão com todas as ocorrências da string antiga substituídas pela string nova.',
      },
      RIGHT: {
        name: 'Direita',
        description:
          'Retorna os caracteres mais à direita de uma expressão, na quantidade definida por comprimento.',
      },
      STARTSWITH: {
        name: 'Começa com',
        description:
          'Retorna verdadeiro se a expressão começa com o texto. Só pode ser usada como condição em IF ou CASE WHEN.',
      },
      SUBSTRING: {
        name: 'Substring',
        description:
          'Retorna os caracteres de uma expressão a partir da posição inicial. Quando o comprimento é omitido, retorna todos os caracteres até o final. O primeiro caractere está na posição 1.',
      },
      TOSTRING: {
        name: 'Converter em string',
        description:
          'Converte o valor de entrada para o formato string. Os campos de texto são retornados sem alterações.',
      },
      ABS: {
        name: 'Valor absoluto',
        description: 'Retorna o valor absoluto do valor determinado.',
      },
      ACOS: {
        name: 'CosA',
        description:
          'Retorna o ângulo, em radianos, cujo cosseno é a expressão numérica determinada. Também conhecido como arco-cosseno.',
        note: 'ACOS aceita apenas valores de -1 a 1, por isso o exemplo usa a razão entre custo e receita em vez de uma soma.',
      },
      ASIN: {
        name: 'SenA',
        description:
          'Retorna o ângulo, em radianos, cujo seno é a expressão numérica determinada. Também conhecido como arco-seno.',
        note: 'ASIN aceita apenas valores de -1 a 1, por isso o exemplo usa a razão entre custo e receita em vez de uma soma.',
      },
      ATAN: {
        name: 'TgA',
        description:
          'Retorna o ângulo, em radianos, cuja tangente é a expressão numérica determinada. Também conhecido como arco-tangente.',
      },
      CEILING: {
        name: 'Teto',
        description: 'Retorna o número arredondado para cima, para o múltiplo mais perto de "1".',
      },
      COS: {
        name: 'Cos',
        description: 'Retorna o cosseno trigonométrico do ângulo determinado (em radianos).',
      },
      COSH: {
        name: 'Cosh',
        description: 'Retorna o cosseno hiperbólico do valor determinado.',
      },
      COT: {
        name: 'Ctg',
        description: 'Retorna a cotangente trigonométrica do ângulo determinado (em radianos).',
      },
      EXP: {
        name: 'Exponencial',
        description: 'Retorna o valor exponencial do valor determinado.',
      },
      FLOOR: {
        name: 'Piso',
        description: 'Retorna o número arredondado para baixo, para o múltiplo mais perto de "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Retorna o logaritmo de base e do valor determinado.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Retorna o logaritmo de base 10 do valor determinado.',
      },
      MOD: {
        name: 'Mod',
        description: 'Retorna o resto depois que um número é dividido por um divisor.',
      },
      POWER: {
        name: 'Potência',
        description: 'Retorna os resultados do valor determinado elevado a uma potência fornecida.',
      },
      QUOTIENT: {
        name: 'Quociente',
        description: 'Retorna a parte inteira de uma divisão.',
      },
      ROUND: {
        name: 'Arredondado',
        description: 'Retorna o número arredondado para um número especificado de dígitos.',
      },
      SIN: {
        name: 'Sen',
        description: 'Retorna o seno trigonométrico do ângulo determinado (em radianos).',
      },
      SINH: {
        name: 'Senh',
        description: 'Retorna o seno hiperbólico do valor determinado.',
      },
      SQRT: {
        name: 'Raiz quadrada',
        description: 'Retorna a raiz quadrada do valor fornecido.',
      },
      SUM: {
        name: 'Soma',
        description: 'Calcula o total de valores determinados.',
        forms: {
          '1': 'Retorna o total dos valores de agregação de todos os membros agregados de grupo por campo.',
        },
      },
      TAN: {
        name: 'Tg',
        description: 'Retorna a tangente trigonométrica do ângulo determinado (em radianos).',
      },
      TANH: {
        name: 'Tanh',
        description: 'Retorna a tangente hiperbólica do valor determinado.',
      },
      ADDDAYS: {
        name: 'Adicionar dias',
        description: 'Retorna a data e hora especificada mais o número de dias.',
      },
      ADDHOURS: {
        name: 'Adicionar horas',
        description: 'Retorna a data e hora especificada mais o número de horas.',
      },
      ADDMINUTES: {
        name: 'Adicionar minutos',
        description: 'Retorna a data e hora especificada mais o número de minutos.',
      },
      ADDMONTHS: {
        name: 'Adicionar meses',
        description: 'Retorna a data e hora especificada mais o número de meses.',
      },
      ADDQUARTERS: {
        name: 'Adicionar trimestres',
        description: 'Retorna a data e hora especificada mais o número de trimestres.',
      },
      ADDSECONDS: {
        name: 'Adicionar segundos',
        description: 'Retorna a data e hora especificada mais o número de segundos.',
      },
      ADDYEARS: {
        name: 'Adicionar anos',
        description: 'Retorna a data e hora especificada mais o número de anos.',
      },
      CURRENTDATE: {
        name: 'Data atual',
        description:
          'Retorna a data de hoje, com a hora definida como 00:00:00. Não recebe argumentos.',
      },
      DDIFF: {
        name: 'Diferença de dia',
        description:
          'Retorna a diferença entre a data inicial e a data final em dias.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
        calculatedDimension: {
          description: 'Retorna a diferença entre a data inicial e a data final em dias.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Calcula a diferença entre os dados deste mês e os dados do mês anterior. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: 'Calcula a diferença entre o período atual e um período anterior.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Calcula a diferença entre os dados deste trimestre e os dados do trimestre anterior. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Calcula a diferença entre os dados desta semana e os dados da semana anterior. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          'Calcula a diferença entre os dados deste ano e os dados do ano anterior. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      GETDAY: {
        name: 'Obter dia',
        description: 'Retorna um número inteiro que representa o dia da data e hora especificada.',
      },
      GETHOUR: {
        name: 'Obter hora',
        description: 'Retorna um número inteiro que representa a hora da data e hora especificada.',
      },
      GETMINUTE: {
        name: 'Obter minuto',
        description:
          'Retorna um número inteiro que representa o minuto da data e hora especificada.',
      },
      GETMONTH: {
        name: 'Obter mês',
        description: 'Retorna um número inteiro que representa o mês da data e hora especificada.',
      },
      GETQUARTER: {
        name: 'Obter trimestre',
        description:
          'Retorna um número inteiro que representa o trimestre da data e hora especificada.',
      },
      GETSECOND: {
        name: 'Obter segundo',
        description:
          'Retorna um número inteiro que representa o segundo da data e hora especificada.',
      },
      GETYEAR: {
        name: 'Obter ano',
        description: 'Retorna um número inteiro que representa o ano da data e hora especificada.',
      },
      GROWTH: {
        name: 'Crescimento',
        description:
          'Calcula o crescimento com o tempo. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nPor exemplo:\nSe neste mês seu valor for 12, e no último mês foi 10, seu crescimento para este mês é de 20% (0,2).\nCálculo: (12 - 10) / 10 = 0,2.\nSe neste ano seu valor for 80, e no último ano foi 100, seu crescimento para este ano é de -20% (-0,2).\nCálculo: (80 - 100) / 100 = -0,2.',
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Calcula o crescimento do mês passado até o mês atual. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Calcula o crescimento do trimestre passado até o trimestre atual. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Calcula o crescimento da semana passada até a semana atual. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          'Calcula o crescimento do ano passado até o ano atual. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      GROWTHRATE: {
        name: 'Taxa de crescimento',
        description:
          'Calcula a taxa de crescimento com o tempo. A dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nPor exemplo:\nSe neste mês seu valor for 12, e no último mês foi 10, sua taxa de crescimento para este mês é de 12/10 = 120% (1,2).\nCálculo: 12 / 10 = 1,2.\nSe neste ano seu valor for 80, e no último ano foi 100, seu crescimento para este ano é de 80/100 = 80% (0,8).\nCálculo: 80 / 100 = 0,8.',
      },
      HDIFF: {
        name: 'Diferença de hora',
        description:
          'Retorna a diferença entre a data inicial e a data final em horas.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
        calculatedDimension: {
          description: 'Retorna a diferença entre a data inicial e a data final em horas.',
        },
      },
      MNDIFF: {
        name: 'Diferença de minuto',
        description:
          'Retorna a diferença entre a data inicial e a data final em minutos.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
      },
      MDIFF: {
        name: 'Diferença de mês',
        description:
          'Retorna a diferença entre a data inicial e a data final em meses.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
        calculatedDimension: {
          description: 'Retorna a diferença entre a data inicial e a data final em meses.',
        },
      },
      MTDAVG: {
        name: 'Média mês corrente',
        description:
          'Retorna a média acumulada a partir do início do mês, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução de tempo ativa for anos.',
      },
      MTDSUM: {
        name: 'Soma mês corrente',
        description:
          'Retorna o total acumulado a partir do início do mês, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução de tempo ativa for anos.',
      },
      NEXT: {
        name: 'Prox',
        description:
          'Retorna o membro do período no campo de data, que é o número de períodos após o membro atual.\nEssa função só funciona como função de escopo e não por si mesma.\nO exemplo retorna o valor de 2 meses à frente do membro atual.',
      },
      NOW: {
        name: 'Agora',
        description:
          'Retorna o valor para o período de tempo atual. É compatível com dia, mês, trimestre ou ano. A função Now recebe a dimensão de data e seu nível e retorna todos os membros nessa dimensão que correspondem ao tempo de execução da consulta atual.\nObservação: essa função só funciona como função de escopo e não por si mesma.\nO exemplo retorna o valor para o dia atual.',
      },
      PASTDAY: {
        name: 'Dia anterior',
        description: 'Calcula o valor para o dia que já passou (anterior).',
        forms: {
          '1': 'Retorna o valor de data para o dia passado (anterior).',
        },
      },
      PASTMONTH: {
        name: 'Mês passado',
        description:
          'Calcula o valor para o mesmo período no mês passado (anterior).\nPor exemplo:\nSe você está analisando um dia específico, vai ver o valor do mesmo dia um mês atrás.',
        forms: {
          '1': 'Retorna o valor de data para o mesmo período no mês passado (anterior).',
        },
      },
      PASTQUARTER: {
        name: 'Trimestre passado',
        description:
          'Calcula o valor para o mesmo período no trimestre passado (anterior).\nPor exemplo:\nSe você está analisando um dia específico, vai ver o valor do mesmo dia um trimestre atrás.\nSe você está olhando um mês específico, vai ver o valor do mesmo mês um trimestre atrás.',
        forms: {
          '1': 'Retorna o valor de data para o mesmo período no trimestre passado (anterior).',
        },
      },
      PASTWEEK: {
        name: 'Semana passada',
        description: 'Calcula o valor para o mesmo período na semana passada (anterior).',
        forms: {
          '1': 'Retorna o valor de data para o mesmo período na semana passada (anterior).',
        },
      },
      PASTYEAR: {
        name: 'Ano passado',
        description:
          'Calcula o valor para o mesmo período no ano passado (anterior).\nPor exemplo:\nSe você está analisando um dia específico, vai ver o valor do mesmo dia um ano atrás.\nSe você está olhando um mês específico, vai ver o valor do mesmo mês um ano atrás.',
        forms: {
          '1': 'Retorna o valor de data para o mesmo período no ano passado (anterior).',
        },
      },
      PREV: {
        name: 'Ant',
        description:
          'Retorna o membro do período no campo de data, que é o número de períodos atrás em relação ao membro atual. Esta função só funciona como função de escopo e não por si só.\nO exemplo retorna o valor de 2 meses atrás.',
      },
      QDIFF: {
        name: 'Diferença de trimestre',
        description:
          'Retorna a diferença entre a data inicial e a data final em trimestres.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
      },
      QTDAVG: {
        name: 'Média trimestre corrente',
        description:
          'Retorna a média acumulada a partir do início do trimestre, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução de tempo ativa for anos.',
      },
      QTDSUM: {
        name: 'Soma trimestre corrente',
        description:
          'Retorna o total acumulado a partir do início do trimestre, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução de tempo ativa for anos.',
      },
      SDIFF: {
        name: 'Diferença de segundo',
        description:
          'Retorna a diferença entre a data inicial e a data final em segundos.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
      },
      TODATETIME: {
        name: 'Converter em data e hora',
        description:
          'Converte um valor de texto em data e hora.\nOs formatos aceitos são:\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nQuando a hora é omitida, ela é definida como 00:00:00.',
      },
      WTDAVG: {
        name: 'Média semanal até o presente',
        description:
          'Retorna a média acumulada a partir do início da semana, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução do tempo atual for anos, trimestres ou meses.',
      },
      WTDSUM: {
        name: 'Soma semanal até o presente',
        description:
          'Retorna o total acumulado que começa no início da semana até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.\nRetorna 0 se a resolução do tempo atual for anos, trimestres ou meses.',
      },
      YDIFF: {
        name: 'Diferença de ano',
        description:
          'Retorna a diferença entre a data inicial e a data final em anos.\nEm uma medida, use-a dentro de uma agregação, como AVG.',
        calculatedDimension: {
          description: 'Retorna a diferença entre a data inicial e a data final em anos.',
        },
      },
      YTDAVG: {
        name: 'Média do ano corrente',
        description:
          'Retorna a média acumulada a partir do início do ano, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      YTDSUM: {
        name: 'Soma do ano corrente',
        description:
          'Retorna o total acumulado a partir do início do ano, até o membro do período atual.\nA dimensão do tempo a ser usada é determinada pela resolução de tempo no widget/painel.',
      },
      ALL: {
        name: 'Tudo',
        description: 'Ignora o escopo definido na dimensão.',
        note: 'O exemplo lê as vendas de todos os países, independentemente do que estiver no filtro Country.',
      },
      CASE: {
        name: 'CASE',
        description:
          'Retorna o resultado da primeira condição avaliada como verdadeira.\nQuando nenhuma condição é verdadeira, o resultado de ELSE é retornado, se tiver sido definido.',
      },
      IF: {
        name: 'If',
        description:
          'Retorna "valor se verdadeiro" quando a condição é verdadeira e "valor se falso" quando a condição é falsa. Expressões condicionais aninhadas são compatíveis.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          'Retorna verdadeiro se a expressão não contiver dados (Null). Pode ser usado como condição ao escrever expressões condicionais.',
        calculatedDimension: {
          description:
            'Retorna verdadeiro se a expressão estiver vazia (Null) e falso se tiver um valor. Use apenas na condição de uma instrução CASE WHEN ou IF.',
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          'Retorna verdadeiro se a expressão tiver um valor e falso se estiver vazia (Null). Use apenas na condição de uma instrução CASE WHEN ou IF.',
      },
      BETWEEN: {
        name: 'Entre',
        description:
          'Retorna verdadeiro se a expressão for maior ou igual ao limite inferior e menor ou igual ao limite superior; caso contrário, falso. Os dois extremos são incluídos. Funciona com campos numéricos e de data; retorna falso se o limite inferior for maior que o limite superior. Use apenas na condição de uma instrução CASE WHEN ou IF.',
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          'Retorna a primeira expressão que tem um valor (não é Null), verificando da esquerda para a direita. Se todas estiverem vazias (Null), retorna Null. Funciona com campos numéricos, de texto e de data; todos os argumentos devem ser do mesmo tipo. Somente o último argumento pode ser um valor constante.',
      },
      ORDERING: {
        name: 'Ordenar',
        description:
          'Retorna a posição de cada linha, 1, 2, 3…, como se as linhas fossem classificadas pelas expressões dadas em ordem ascendente.',
        note: 'Multiplique por -1 para classificar em ordem descendente; cada expressão seguinte desempata. Todas as expressões devem ser agregadas. É usada principalmente como o argumento ordenar de RDOUBLE e RINT.',
      },
      RDOUBLE: {
        name: 'Rduplo',
        description:
          'Envia as agregações para o R, executa a expressão R sobre elas e retorna um número decimal para cada linha.\nNa expressão R, args[[1]] é a primeira agregação, args[[2]] a segunda, e assim por diante; o código deve retornar um valor por linha. O argumento ordenar, criado com ORDERING(…), classifica as linhas antes de serem enviadas ao R; ele pode ser omitido.',
        forms: {
          '1': 'reciclar: TRUE reutiliza o resultado em cache, FALSE executa a expressão R novamente; TRUE por padrão. Use FALSE quando a expressão R for aleatória.',
        },
      },
      RINT: {
        name: 'Rint',
        description:
          'Envia as agregações para o R, executa a expressão R sobre elas e retorna um número inteiro para cada linha.\nNa expressão R, args[[1]] é a primeira agregação, args[[2]] a segunda, e assim por diante; o código deve retornar um valor por linha. O argumento ordenar, criado com ORDERING(…), classifica as linhas antes de serem enviadas ao R; ele pode ser omitido.',
        forms: {
          '1': 'reciclar: TRUE reutiliza o resultado em cache, FALSE executa a expressão R novamente; TRUE por padrão. Use FALSE quando a expressão R for aleatória.',
        },
      },
      RSUM: {
        name: 'Soma acumulada',
        description:
          'Total acumulado da medida: cada linha soma seu valor ao das linhas anteriores, na ordem de classificação atual do widget.\nCom duas ou mais dimensões em Linhas, o total recomeça para cada valor da dimensão externa, por exemplo, a cada ano.',
        forms: {
          '1': 'contínuo: TRUE continua somando por todas as dimensões em Linhas em vez de recomeçar; FALSE por padrão.',
        },
      },
    },
    common: {
      cancel: 'Cancelar',
      close: 'Fechar',
      back: 'Voltar',
      save: 'Salvar',
      saving: 'Salvando…',
      next: 'Avançar',
      ok: 'OK',
      apply: 'Aplicar',
      delete: 'Excluir',
      edit: 'Editar',
      expand: 'Expandir',
      collapse: 'Recolher',
      duplicate: 'Duplicar',
      manage: 'Gerenciar',
      tryAgain: 'Tentar novamente',
      showMore: 'Mostrar mais',
      showLess: 'Mostrar menos',
      notSet: 'Não definido',
      noDescription: 'Sem descrição',
      untitled: '(Sem título)',
      customFormula: 'Fórmula personalizada',
    },
    editor: {
      levels: {
        formula: 'Fórmula',
        editFormula: 'Editar fórmula',
        editDetails: 'Editar detalhes',
        details: 'Detalhes',
        setup: 'Configuração',
        createFormula: 'Criar fórmula',
        createNewFormula: 'Criar nova fórmula',
        yourFormula: 'Sua fórmula',
        newFormula: 'Nova fórmula',
        saveAsShared: 'Salvar como compartilhada',
        rankBy: 'Classificar por',
        filter: 'Filtro de {{name}}',
      },
      titleBar: {
        backTo: 'Voltar para {{name}}',
        backToFormula: 'Voltar para a fórmula',
        backToYourFormula: 'Voltar para a sua fórmula',
      },
      path: {
        flowName: '{{name}}:',
        folded: 'Os níveis intermediários',
        showFolded: 'Mostrar os níveis intermediários',
      },
      errors: {
        saveFailed: 'Não foi possível salvar a fórmula.',
        duplicateFailed: 'Não foi possível duplicar a fórmula.',
        nameTaken: 'Já existe uma fórmula chamada “{{name}}”.',
      },
      placeholder: {
        measure: 'Comece a digitar sua expressão...',
        calculatedDimension: 'ex.: {{example}}',
      },
      loading: 'Carregando o editor de fórmulas',
      resizePreview: 'Redimensionar a visualização dos resultados',
    },
    formulaCard: {
      toolbar: {
        title: 'Fórmula',
        undo: 'Desfazer (Ctrl+Z)',
        redo: 'Refazer (Ctrl+Y)',
        format: 'Formatar fórmula',
      },
      status: {
        valid: 'Válida',
        empty: 'Fórmula vazia',
        errorCount_one: '{{count}} erro',
        errorCount_few: '{{count}} erros',
        errorCount_many: '{{count}} erros',
        errorCount_other: '{{count}} erros',
        errorWithMore_one: '{{message}} (+{{count}} outro)',
        errorWithMore_few: '{{message}} (+{{count}} outros)',
        errorWithMore_many: '{{message}} (+{{count}} outros)',
        errorWithMore_other: '{{message}} (+{{count}} outros)',
        invalidFormula: 'Fórmula inválida.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Funções',
        columns: 'Colunas',
        sharedFormulas: 'Fórmulas compartilhadas',
        sharedFormulasCompact: 'Fórmulas',
      },
      functions: {
        search: 'Pesquisar funções',
        noMatch: 'Nenhuma função corresponde a <query></query>',
        noMatchHint: 'A pesquisa abrange o nome da função, sua palavra-chave e seu grupo.',
      },
      columns: {
        search: 'Pesquisar colunas',
        noMatch: 'Nenhuma coluna encontrada',
        aggregationsFor: 'Agregações de {{table}} {{column}}',
      },
      shared: {
        search: 'Pesquisar fórmulas compartilhadas',
        none: 'Ainda não há fórmulas compartilhadas.',
        noMatch: 'Nenhuma fórmula compartilhada corresponde a <query></query>',
        editing: 'Em edição',
        manageFormula: 'Gerenciar {{name}}',
      },
    },
    functionCard: {
      previousForm: 'Sintaxe anterior',
      nextForm: 'Próxima sintaxe',
      formOf: '{{current}} de {{total}}',
      example: 'Exemplo',
    },
    preview: {
      title: 'Visualização dos resultados',
      placeholder: 'Insira uma fórmula para ver o resultado',
      queryError: 'Não foi possível executar a fórmula (verifique a conexão de dados)',
      queryErrorReason: 'Não foi possível executar a fórmula: {{reason}}',
      noValues: 'A fórmula não retorna valores',
      valueCount_one: '{{count}} valor',
      valueCount_few: '{{count}} valores',
      valueCount_many: '{{count}} valores',
      valueCount_other: '{{count}} valores',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} de {{total}}',
      previousPage: 'Página anterior',
      nextPage: 'Próxima página',
    },
    ai: {
      prompt: {
        label: 'Descreva a fórmula que a IA deve gerar',
        placeholder: 'Descreva o que você deseja calcular…',
        generate: 'Gerar',
        generating: 'Gerando…',
        generatingFrom: 'Gerando a partir de “{{prompt}}”…',
        stop: 'Parar',
      },
      suggestion: {
        title: 'Sugestão da IA',
        notInserted: 'Ainda não inserida · somente leitura',
        accept: 'Aceitar',
        reject: 'Rejeitar',
        rejectHint: 'Rejeitar — restaurar a fórmula de antes da solicitação',
      },
      explain: {
        button: 'Explicar',
        hint: 'Explicar a fórmula atual',
        hintEmpty: 'Escreva uma fórmula para explicá-la',
        title: 'Como esta fórmula funciona',
        busy: 'Explicando…',
        close: 'Fechar explicação',
      },
      errors: {
        requestFailed: 'A solicitação à IA falhou.',
        notConnected: 'Não conectado a uma instância do Sisense.',
        quotaExhausted: 'A cota de uso de IA desta instância foi esgotada.',
        serviceStatus: 'O serviço de IA retornou o status "{{status}}".',
        emptyResponse: 'O serviço de IA retornou uma resposta vazia.',
      },
    },
    engine: {
      completions: 'Sugestões de preenchimento',
      selectionDeleted: 'Seleção excluída',
    },
    token: {
      name: {
        label: 'Renomear este token',
        hint: 'O nome com que este token aparece. Aquilo a que ele se refere nunca muda.',
      },
      rename: 'Renomear',
      detach: 'Desvincular',
      table: 'Tabela',
      column: 'Coluna',
      aggregation: {
        label: 'Agregação',
        hint: 'Como este token lê a coluna. Alterá-la não altera a fórmula.',
      },
      filter: {
        label: 'Filtro',
        add: 'Adicionar filtro',
        edit: 'Editar filtro',
        remove: 'Remover filtro',
      },
    },
    columns: {
      ungroupedTable: 'Colunas',
      aggregationGroup: {
        continuous: 'Contínuo',
        aggregated: 'Agregado',
      },
      aggregation: {
        allItems: 'Todos os itens',
        sum: 'Soma',
        countAll: 'Contar tudo',
        countUnique: 'Contagem exclusiva',
        min: 'Mín',
        max: 'Máx',
        average: 'Média',
        median: 'Mediana',
        variance: 'Variância',
        standardDeviation: 'Desvio-padrão',
        years: 'Anos',
        quarters: 'Trimestres',
        months: 'Meses',
        weeks: 'Semanas',
        days: 'Dias',
        countOfYears: '# de anos',
        countOfQuarters: '# de trimestres',
        countOfMonths: '# de meses',
        countOfWeeks: '# de semanas',
        countOfDays: '# de dias',
        time: 'Hora',
        everyMinute: 'A cada minuto',
        roundTo15Min: 'Arredondar para 15 min',
        roundTo30Min: 'Arredondar para 30 min',
        hours: 'Horas',
      },
    },
    filter: {
      scope:
        'Filtra apenas o que <name>{{name}}</name> lê nesta fórmula; o restante da fórmula não é filtrado.',
      waitingForRanking: 'Para aplicar, escolha por qual valor classificar {{name}}.',
      appliesToTokenOnly: 'Aplica-se somente a este token',
      rankedBy: {
        editFormula: 'Editar fórmula de classificação',
        byFormula:
          'Classifica {{name}} pela fórmula acima — um campo que você escolher a substitui',
        byField:
          'Classifica {{name}} pelo campo que você escolher — Mais… para outra agregação, fx para uma fórmula',
      },
    },
    validation: {
      unclosedBracket: 'Colchete não fechado',
      unmatchedBracket: '"]" sem correspondência',
      unmatchedParenthesis: '")" sem correspondência',
      unclosedParenthesis: 'Parêntese não fechado',
      unknownFunction: 'Função desconhecida "{{name}}"',
      notInMeasure: '{{name}} não está disponível em uma medida',
      notInCalculatedDimension: '{{name}} não está disponível em uma dimensão calculada',
      unknownColumn: 'Coluna desconhecida [{{name}}]',
      bareColumn: '{{name}} é uma coluna. Escreva-a como [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Nome',
        formula: 'Fórmula',
        description: 'Descrição',
        aiContext: 'Contexto de IA',
        optional: '(opcional)',
      },
      save: {
        namePlaceholder: 'ex.: Crescimento da receita ano a ano',
        descriptionPlaceholder: 'Descreva o que esta fórmula calcula e quando usá-la…',
        aiContextPlaceholder:
          'Informe aos recursos de IA o que esta fórmula significa, suas ressalvas e quando preferi-la…',
        nameRequired: 'O nome é obrigatório.',
        nameTooShort_one: 'Use pelo menos {{count}} caractere.',
        nameTooShort_few: 'Use pelo menos {{count}} caracteres.',
        nameTooShort_many: 'Use pelo menos {{count}} caracteres.',
        nameTooShort_other: 'Use pelo menos {{count}} caracteres.',
        nameTooLong_one: 'Use no máximo {{count}} caractere.',
        nameTooLong_few: 'Use no máximo {{count}} caracteres.',
        nameTooLong_many: 'Use no máximo {{count}} caracteres.',
        nameTooLong_other: 'Use no máximo {{count}} caracteres.',
        nameTaken: 'Já existe uma fórmula chamada “{{name}}” em {{dataSource}}.',
        charactersLeft_one: '{{count}} caractere restante',
        charactersLeft_few: '{{count}} caracteres restantes',
        charactersLeft_many: '{{count}} caracteres restantes',
        charactersLeft_other: '{{count}} caracteres restantes',
        charactersOver_one: '{{count}} caractere acima do limite',
        charactersOver_few: '{{count}} caracteres acima do limite',
        charactersOver_many: '{{count}} caracteres acima do limite',
        charactersOver_other: '{{count}} caracteres acima do limite',
      },
      setup: {
        type: 'Tipo',
        measure: 'Medida',
        measureLine: 'Calculada em muitas linhas — um total, uma média, uma contagem.',
        calculatedDimension: 'Dimensão calculada',
        calculatedDimensionLine: 'Calculada para cada linha — um valor para agrupar ou filtrar.',
        example: 'Exemplo',
        dataSource: 'Fonte de dados',
        searchPlaceholder: 'Pesquisar fontes de dados',
        dataSources: 'Fontes de dados',
        loading: 'Carregando as fontes de dados',
        loadFailed: 'Não foi possível carregar as fontes de dados.',
        noDataSources:
          'Não há nenhuma fonte de dados na qual você possa criar uma fórmula. Peça a um administrador que compartilhe uma com você.',
        noMatch: 'Nenhuma fonte de dados corresponde a “{{query}}”.',
        live: 'Ao vivo',
      },
      manage: {
        label: 'Gerenciar {{name}}',
        editFormula: 'Editar fórmula compartilhada',
        details: 'Detalhes',
        editDetails: 'Editar detalhes',
        deleteFormula: 'Excluir fórmula',
        duplicating: 'Duplicando…',
      },
      modified: {
        on: 'Modificada em {{date}}',
      },
      usedIn: {
        title: 'Usada em',
        titleWithTotal: 'Usada em ({{total}})',
        dashboard: 'Painel',
        widget: 'Widget',
        sharedFormula: 'Fórmula compartilhada',
        alert: 'Alerta',
        open: 'Abrir {{name}} em uma nova guia',
        loading: 'Carregando referências',
        loadFailed: 'Não foi possível carregar o que faz referência a esta fórmula.',
        notUsed: 'Ainda não usada.',
        alerts: 'Alertas',
        hiddenFormulas_one: '{{count}} outra sem acesso',
        hiddenFormulas_few: '{{count}} outras sem acesso',
        hiddenFormulas_many: '{{count}} outras sem acesso',
        hiddenFormulas_other: '{{count}} outras sem acesso',
        hiddenDashboards_one: '{{count}} outro painel sem acesso',
        hiddenDashboards_few: '{{count}} outros painéis sem acesso',
        hiddenDashboards_many: '{{count}} outros painéis sem acesso',
        hiddenDashboards_other: '{{count}} outros painéis sem acesso',
        hiddenAlerts_one: '{{count}} outro alerta sem acesso',
        hiddenAlerts_few: '{{count}} outros alertas sem acesso',
        hiddenAlerts_many: '{{count}} outros alertas sem acesso',
        hiddenAlerts_other: '{{count}} outros alertas sem acesso',
      },
      delete: {
        title: 'Excluir fórmula compartilhada',
        checking: 'Verificando onde ela é usada…',
        body: '<name></name> será removida da biblioteca. Esta ação não pode ser desfeita.',
        notUsed: 'Não é usada por nenhum painel, widget, alerta ou outra fórmula compartilhada.',
        usageUnknown:
          'Não foi possível verificar onde ela é usada. Todos os lugares que a usam manterão uma cópia da definição atual.',
        deleting: 'Excluindo…',
        failed: 'Não foi possível excluir a fórmula. Tente novamente.',
      },
      duplicate: {
        copyName: 'Cópia de {{name}}',
        copyNameNumbered: 'Cópia de {{name}} ({{number}})',
      },
      off: {
        message:
          'As fórmulas compartilhadas estão desativadas. Peça ao administrador do Sisense para ativá-las.',
      },
      errors: {
        noConnection:
          'As fórmulas compartilhadas precisam de uma conexão com uma instância do Sisense e de uma fonte de dados.',
        turnedOff: 'As fórmulas compartilhadas estão desativadas nesta instância do Sisense.',
      },
    },
    usage: {
      dashboards_one: '{{count}} painel',
      dashboards_few: '{{count}} painéis',
      dashboards_many: '{{count}} painéis',
      dashboards_other: '{{count}} painéis',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widgets',
      widgets_many: '{{count}} widgets',
      widgets_other: '{{count}} widgets',
      formulas_one: '{{count}} outra fórmula compartilhada',
      formulas_few: '{{count}} outras fórmulas compartilhadas',
      formulas_many: '{{count}} outras fórmulas compartilhadas',
      formulas_other: '{{count}} outras fórmulas compartilhadas',
      alerts_one: '{{count}} alerta',
      alerts_few: '{{count}} alertas',
      alerts_many: '{{count}} alertas',
      alerts_other: '{{count}} alertas',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} e {{item}}',
      usedInKeepsCopy:
        'Ela é usada em {{groups}}. Cada um deles manterá uma cópia da definição atual e não receberá mais atualizações desta fórmula.',
      reach_one: 'As alterações se aplicam a {{count}} lugar que usa a fórmula',
      reach_few: 'As alterações se aplicam a todos os {{count}} lugares que usam a fórmula',
      reach_many: 'As alterações se aplicam a todos os {{count}} lugares que usam a fórmula',
      reach_other: 'As alterações se aplicam a todos os {{count}} lugares que usam a fórmula',
      reachUnknown: 'As alterações se aplicam a todos os lugares onde a fórmula é usada',
    },
  },
};

export default [
  {
    language: 'pt-BR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
