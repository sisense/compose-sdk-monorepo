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
    chartInvalidProps: 'Props de gráfico inválidos para o tipo de gráfico: {{chartType}}',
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
          unlock:
            'Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel, ele será desbloqueado.',
          makeRegular:
            'Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel, ele será convertido em filtro normal.',
          includeAll:
            "Não é possível configurar um widget de filtro com as mesmas configurações. Ao adicionar este filtro ao painel, ele será convertido em filtro 'Incluir tudo'.",
        },
        changes: {
          unlock: 'ele será desbloqueado',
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
      untitled: 'Sem título',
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
        format: 'Formatar fórmula (Shift+Alt+F)',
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
      valueKind: {
        number: 'número',
        boolean: 'verdadeiro ou falso',
      },
    },
    preview: {
      title: 'Visualização dos resultados',
      placeholder: 'Insira uma fórmula para ver o resultado',
      queryError: 'Não foi possível executar a fórmula (verifique a conexão de dados)',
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
        showAll: 'Mostrar todos os {{total}}',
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
