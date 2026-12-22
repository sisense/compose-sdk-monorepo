/* eslint-disable sonarjs/no-duplicate-string */
import type { TranslationDictionary } from '../index';
import { PACKAGE_NAMESPACE as SDK_UI_NAMESPACE } from '../index';

/**
 * Translation dictionary for French language.
 */
const translation: TranslationDictionary = {
  errors: {
    noSisenseContext: "Le contexte Sisense n'est pas initialisé",
    restApiNotReady: "L'API REST n'est pas initialisée",
    componentRenderError: 'Impossible de rendre le composant',
    sisenseContextNoAuthentication: "La méthode d'authentification n'est pas spécifiée",
    pivotQueryHttpNotSupported:
      'Cette version de Sisense ne peut pas charger les données du tableau croisé dynamique via HTTP',
    sisenseClient: {
      disposed: 'Le client Sisense est fermé',
      incompatible:
        'Le client Sisense a été créé avec Compose SDK {{clientVersion}}, mais le fournisseur utilise {{version}}',
      urlMismatch:
        "La propriété url ({{- url}}) ne correspond pas à l'URL du client Sisense ({{- clientUrl}})",
    },
    chartNoSisenseContext:
      'Contexte Sisense pour le graphique introuvable. Pour corriger, enveloppez le composant avec un fournisseur de contexte Sisense ou fournissez un jeu de données existant via les props.',
    widgetByIdNoSisenseContext:
      'Contexte Sisense pour le widget du tableau de bord introuvable. Pour corriger, enveloppez le composant avec un fournisseur de contexte Sisense.',
    widgetByIdInvalidIdentifier:
      'Échec de la récupération du widget {{widgetOid}} du tableau de bord {{dashboardOid}}. ' +
      'Veuillez vous assurer que le widget du tableau de bord existe et est accessible.',
    dashboardWidgetsInvalidIdentifiers:
      'Échec de la récupération des widgets du tableau de bord {{dashboardOid}}. ' +
      'Veuillez vous assurer que le tableau de bord existe et est accessible.',
    dashboardWidgetQuery: {
      widgetNotFound: 'Le widget {{widgetId}} ne figure pas dans le tableau de bord',
      unsupportedWidgetType:
        "Le widget {{widgetId}} de type {{widgetType}} n'a pas de requête : seuls les graphiques et les tableaux croisés dynamiques en ont une",
    },
    executeQueryNoSisenseContext:
      "Contexte Sisense pour l'exécution de requête introuvable. Pour corriger, enveloppez le composant avec un fournisseur de contexte Sisense.",
    executeQueryNoDataSource: 'Aucune dataSource fournie pour exécuter la requête',
    dataOptions: {
      noDimensionsAndMeasures:
        'Aucune dimension ni mesure trouvée. Les options de données doivent avoir au moins une dimension ou une mesure.',
      attributeNotFound: 'L\'attribut "{{attributeName}}" est introuvable dans les données',
      measureNotFound: 'La mesure "{{measureName}}" est introuvable dans les données',
      filterAttributeNotFound:
        'L\'attribut de filtre "{{attributeName}}" est introuvable dans les données',
      highlightAttributeNotFound:
        'L\'attribut de surbrillance "{{attributeName}}" est introuvable dans les données',
    },
    optionsTranslation: {
      invalidStyleOptions: "Options de style non valides pour le graphique '{{chartType}}'",
      invalidInternalDataOptions:
        "Les options de données ne sont pas correctement converties pour le graphique '{{chartType}}'",
    },
    themeNotFound: "Thème avec oid {{themeOid}} introuvable dans l'environnement Sisense connecté",
    paletteNotFound: "Palette '{{paletteName}}' introuvable dans l'environnement Sisense connecté",
    chartTypeNotSupported: 'Type de graphique {{chartType}} non pris en charge',
    tableNoColumns: "Les options de données du tableau doivent contenir un tableau 'columns'",
    unsupportedWidgetType:
      "Impossible d'extraire les props pour le type de widget non pris en charge - {{widgetType}}",
    dashboardInvalidIdentifier:
      "Échec de la récupération du tableau de bord {{dashboardOid}}. Veuillez vous assurer que le tableau de bord existe et est accessible à l'utilisateur actuel.",
    sharedFormula: {
      identifierExpected:
        'Échec de la récupération de la formule partagée. Veuillez fournir oid ou à la fois name et datasource. ' +
        'Valeurs fournies : name={{name}}, dataSource={{dataSource}}, oid={{oid}}',
      failedToFetchByOid: 'Échec de la récupération de la formule partagée par oid {{oid}}',
      failedToFetchByName:
        'Échec de la récupération de la formule partagée par name {{name}} et dataSource {{dataSource}}',
    },
    widgetModel: {
      incompleteWidget:
        "WidgetModelTranslator : Le widget ne peut pas être transformé en DTO en raison d'une propriété incomplète ({{prop}})",
      unsupportedWidgetTypeDto:
        "WidgetModelTranslator : L'enregistrement du widget de type {{chartType}} n'est pas pris en charge",
      pivotWidgetNotSupported:
        "WidgetModelTranslator : Le widget Pivot n'est pas pris en charge pour la méthode {{methodName}}",
      textWidgetNotSupported:
        "WidgetModelTranslator : Le widget texte n'est pas pris en charge pour la méthode {{methodName}}",
      onlyTableWidgetSupported:
        'WidgetModelTranslator : Seul le widget tableau est pris en charge pour la méthode {{methodName}}',
      onlyPivotWidgetSupported:
        'WidgetModelTranslator : Seul le widget Pivot est pris en charge pour la méthode {{methodName}}',
      onlyTextWidgetSupported:
        'WidgetModelTranslator : Seul le widget texte est pris en charge pour la méthode {{methodName}}',
      onlyCustomWidgetSupported:
        'WidgetModelTranslator : Seul le widget personnalisé est pris en charge pour la méthode {{methodName}}',
      unsupportedWidgetType: 'Type de widget non pris en charge : {{widgetType}}',
      unsupportedFusionWidgetType: 'Type de widget Fusion non pris en charge : {{widgetType}}',
    },
    unknownFilterInFilterRelations:
      "La relation de filtres contient un filtre {{filterGuid}} qui n'a pas pu être trouvé dans les filtres fournis",
    invalidFilterType: 'Type de filtre non valide. Attendu : {{filterType}}',
    secondsDateTimeLevelIsNotSupported:
      "Le niveau de date/heure 'seconds' n'est pas pris en charge pour cette source de données",
    missingMenuRoot: 'Racine de menu initialisée manquante',
    missingModalRoot: 'Racine modale initialisée manquante',
    missingDataSource:
      "La valeur 'dataSource' est manquante. Elle doit être fournie explicitement, ou un 'defaultDataSource' doit être spécifié dans le fournisseur de contexte Sisense.",
    incorrectOnDataReadyHandler:
      "Le gestionnaire 'onDataReady' doit renvoyer un objet de données valide",
    emptyModel: 'Modèle vide',
    missingMetadata: 'Métadonnées manquantes',
    missingModelTitle: 'Titre du modèle manquant',
    httpClientNotFound: 'HttpClient introuvable.',
    serverSettingsNotLoaded: 'Échec du chargement des paramètres du serveur',
    requiredColumnMissing: 'Une colonne requise est manquante. {{hint}}',
    unexpectedChartType: 'Type de graphique inattendu : {{chartType}}',
    noRowNumColumn: "Les données n'ont pas de colonne row num : {{columnName}}",
    tickIntervalCalculationFailed:
      "Impossible de calculer l'intervalle de graduation. Essayez de spécifier la granularité de date/heure.",
    polarChartDesignOptionsExpected:
      'Options de conception de graphique polaire attendues pour le graphique polaire',
    polarChartDesignOptionsNotExpected:
      'Options de conception de graphique polaire non attendues pour un graphique non polaire',
    indicatorInvalidRelativeSize:
      'Options de taille relative non valides pour le graphique indicateur',
    unsupportedMapType: 'Type de carte non pris en charge : {{mapType}}',
    mapLoadingFailed: 'Échec du chargement de la carte',
    cascadingFilterOriginalNotFound:
      "Erreur lors du réassemblage des filtres en cascade. Filtre en cascade d'origine introuvable",
    dashboardLoadFailed: 'Échec du chargement du tableau de bord. {{error}}',
    widgetLoadFailed: 'Échec du chargement du widget. {{error}}',
    failedToAddWidget: "Échec de l'ajout du widget au tableau de bord",
    widgetEmptyResponse: 'Réponse vide pour le widget avec oid {{widgetOid}}',
    dateFilterIncorrectOperator: 'Opérateur incorrect : {{operator}}',
    synchronizedFilterInvalidProps:
      "Le hook `useSynchronizedFilter` doit prendre au moins l'un des éléments suivants : [non-null `filterFromProps`] ou [fonction `createEmptyFilter`]",
    unexpectedCacheValue: 'Valeur de cache inattendue',
    notAMembersFilter: "Le filtre n'est pas un MembersFilter",
    drilldownNoInitialDimension:
      'La dimension initiale doit être spécifiée pour utiliser le drilldown avec des composants personnalisés',
    otherWidgetTypesNotSupported: 'Les autres types de widgets ne sont pas encore pris en charge',
    dataBrowser: {
      dimensionNotFound: 'Dimension avec id {{dimensionId}} introuvable',
      attributeNotFound: 'Attribut avec id {{attributeId}} introuvable',
    },
    addFilterPopover: {
      noDataSources:
        'Aucune source de données disponible. Essayez de définir `dataSource` dans les widgets ou `defaultDataSource` au niveau du tableau de bord.',
    },
    tabberInvalidConfiguration: 'La configuration du widget Tabber est non valide',
  },
  notifications: {
    dismiss: 'Fermer la notification',
    auth: {
      sessionExpiredTitle: 'Session expirée',
      sessionExpiredMessage: 'Votre session a expiré. Reconnectez-vous pour continuer.',
      authenticationFailedTitle: "Échec de l'authentification",
      authenticationFailedMessage:
        "Les identifiants fournis ont été refusés par l'instance Sisense.",
    },
    permission: {
      forbiddenTitle: 'Accès refusé',
      forbiddenMessage: "Vous n'avez pas l'autorisation d'accéder à ces données.",
    },
    network: {
      unreachableTitle: 'Problème de connexion',
      unreachableMessage: "L'instance Sisense est injoignable.",
    },
    server: {
      errorTitle: 'Erreur du serveur',
      errorMessage: "L'instance Sisense a renvoyé une erreur. Réessayez plus tard.",
    },
    general: {
      requestFailedTitle: 'Échec de la requête',
      requestFailedMessage: "Une requête vers l'instance Sisense a échoué.",
    },
  },
  errorBoxText: '$t(common:error): {{errorMessage}}',
  chartNoData: 'Aucun résultat',
  filters: 'Filtres',
  cancel: 'Annuler',
  includeAll: 'Inclure tout',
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
    displayModePrefix: 'Tous les éléments',
    equals: 'Égal à {{val}}',
    notEquals: 'Différent de {{val}}',
    lessThan: 'Inférieur à {{val}}',
    lessThanOrEqual: 'Inférieur ou égal à {{val}}',
    greaterThan: 'Supérieur à {{val}}',
    greaterThanOrEqual: 'Supérieur ou égal à {{val}}',
    between: 'Entre {{valA}} et {{valB}}',
    notBetween: 'Pas entre {{valA}} et {{valB}}',
    top: 'Top {{valA}} par {{valB}}',
    bottom: 'Derniers {{valA}} par {{valB}}',
    is: 'Est {{val}}',
    isNot: "N'est pas {{val}}",
    contains: 'Contient {{val}}',
    notContains: `Ne contient pas {{val}}`,
    startsWith: 'Commence par {{val}}',
    notStartsWith: `Ne commence pas par {{val}}`,
    endsWith: 'Se termine par {{val}}',
    notEndsWith: `Ne se termine pas par {{val}}`,
    like: 'Est comme {{val}}',
    byMeasure: 'Par mesure',
    by: 'par',
  },
  dateFilter: {
    last: 'Dernier',
    next: 'Suivant',
    from: 'De',
    to: 'À',
    count: 'Nombre',
    select: 'Sélectionner',
    today: "Aujourd'hui",
    days: 'Jours',
    weeks: 'Semaines',
    months: 'Mois',
    quarters: 'Trimestres',
    years: 'Années',
    earliestDate: 'Date la plus ancienne',
    latestDate: 'Date la plus récente',
    todayOutOfRange: "Aujourd'hui est en dehors de la plage de dates disponible",
    dateRange: {
      fromTo: '{{from}} à {{to}}',
      from: 'De {{val}}',
      to: 'À {{val}}',
    },
  },
  boxplot: {
    tooltip: {
      whiskers: 'Moustaches',
      box: 'Boîte',
      min: 'Min',
      median: 'Médiane',
      max: 'Max',
    },
  },
  treemap: {
    tooltip: {
      ofTotal: 'du total',
      of: 'de',
    },
  },
  advanced: {
    tooltip: {
      min: 'Limite inférieure',
      max: 'Limite supérieure',
      forecastValue: 'Valeur de prévision',
      forecast: 'Prévision',
      trend: 'Tendance',
      trendLocalValue: 'Valeur locale',
      confidenceInterval: 'Intervalle de confiance',
      trendType: 'Type',
      trendDataKey: 'Données de la tendance',
      trendData: {
        min: 'Min',
        max: 'Max',
        median: 'Médiane',
        average: 'Moyenne',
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
      setFilter: 'Définir le filtre',
    },
    switch: {
      disable: 'Cliquer pour désactiver',
      enable: 'Cliquer pour activer',
    },
    lock: {
      locked: 'Verrouillé',
      lock: 'Verrouiller le filtre',
      unlock: 'Déverrouiller le filtre',
    },
    dateRange: {
      from: 'De',
      to: 'À',
      invertedFrom: 'Doit être antérieure à la date de fin',
      invertedTo: 'Doit être postérieure à la date de début',
    },
    numberRange: {
      minimum: 'Minimum',
      maximum: 'Maximum',
      notSet: 'Non défini',
      clear: 'Effacer {{field}}',
    },
    rank: {
      rankedBy: 'Classé par {{- field}}',
      rankedByLabel: 'Classé par :',
      topBy: 'Top {{valA}} par :',
      bottomBy: 'Derniers {{valA}} par :',
      chooseRankedBy: 'Choisissez un champ de classement dans : Paramètres du filtre › Classé par',
      direction: 'Sens du classement',
      count: 'Nombre de membres',
    },
    selectedCount: '{{count}} sélectionné(s)',
    allExceptCount: 'Tous sauf {{count}}',
    setupTitle: 'Configurer un widget de filtre',
    setupSubtitle: 'Définissez une dimension et configurez le fonctionnement du filtre',
    emptySetup: 'Configurer le filtre',
    conditionUnsupported:
      'La condition est disponible pour les champs texte, numériques et de date',
    dateCondition: {
      onOrBefore: 'Le ou avant',
      onOrAfter: 'Le ou après',
      includingCurrent: "incluant l'actuel",
      includingCurrentLabel: "Incluant l'actuel",
      countMin: 'Saisissez un nombre entier supérieur ou égal à 1',
      summary: {
        current: '{{- operator}} {{- grain}}',
        relative: '{{- operator}} {{- count}} {{- grain}}',
        relativeIncludingCurrent: '{{- operator}} {{- count}} {{- grain}} {{- includingCurrent}}',
        date: '{{- operator}} {{- date}}',
      },
    },
    conditionNotRepresentable: 'Cette condition ne peut pas être modifiée ici',
    controls: {
      findInList: 'Rechercher dans la liste',
      enterValue: 'Entrez la valeur...',
      noMatches: 'Aucune correspondance',
      clearSelection: 'Effacer la sélection',
      overflowCount: '+{{count}}',
      select: 'Sélectionner',
      selectDateLevel: 'Sélectionner le niveau de date',
      selectCondition: 'Sélectionner une condition',
      selectConnector: 'Sélectionner ET/OU',
      addCondition: '+ Ajouter une condition',
      fillOrRemoveCondition: 'Remplir ou supprimer la condition',
      rangeOrderError: 'La deuxième valeur doit être supérieure à la première',
      betweenMin: 'Minimum',
      betweenMax: 'Maximum',
      increaseCount: 'Augmenter',
      decreaseCount: 'Diminuer',
      selectValues: 'Sélectionner {{level}}',
      clear: 'Effacer',
    },
    blankValue: '(blank)',
    chips: {
      listboxLabel: 'Options de valeur',
      moreValues_one: '{{count}} valeur de plus',
      moreValues_few: '{{count}} valeurs de plus',
      moreValues_many: '{{count}} valeurs de plus',
      moreValues_other: '{{count}} valeurs de plus',
    },
    timeFrame: {
      /** Accessible name for the row-list popover — read to a screen reader on open. */
      listboxLabel: 'Options de période',
      /** Accessible name of the chips' `+N` chip — how many frames are behind it. */
      moreFrames_one: '{{count}} période de plus',
      moreFrames_few: '{{count}} périodes de plus',
      moreFrames_many: '{{count}} périodes de plus',
      moreFrames_other: '{{count}} périodes de plus',
      /** Shown instead of the chips when every frame sits on a level another filter uses. */
      noFramesAvailable:
        'Aucune période disponible. D’autres filtres utilisent déjà ces niveaux de date.',
      /**
       * Row labels. Two shapes carry a `{{count}}`, which i18next resolves to the
       * `_one` (singular) or `_other` (plural) key by CLDR plural rules. Locales
       * with more plural forms — Russian's `_few`/`_many`, Polish's `_many` — add
       * more suffixes in their own resources; English needs only the two.
       */
      labels: {
        /** Day-grain count=1: `Today` / `Yesterday` / `Tomorrow` — calendar words, not arithmetic. */
        today: "Aujourd'hui",
        yesterday: 'Hier',
        tomorrow: 'Demain',
        /** `This X` — single period, no count in the label. Day has none (Today covers it). */
        this: {
          week: 'Cette semaine',
          month: 'Ce mois',
          quarter: 'Ce trimestre',
          year: 'Cette année',
        },
        /**
         * `Last X` / `Last N X` — count drops for the singular, plural interpolates it.
         * Day `_one` renders as `Yesterday` and never reaches this key.
         */
        last: {
          week_one: 'La semaine dernière',
          week_few: '{{count}} dernières semaines',
          week_many: '{{count}} dernières semaines',
          week_other: '{{count}} dernières semaines',
          month_one: 'Le mois dernier',
          month_few: '{{count}} derniers mois',
          month_many: '{{count}} derniers mois',
          month_other: '{{count}} derniers mois',
          quarter_one: 'Le trimestre dernier',
          quarter_few: '{{count}} derniers trimestres',
          quarter_many: '{{count}} derniers trimestres',
          quarter_other: '{{count}} derniers trimestres',
          year_one: "L'année dernière",
          year_few: '{{count}} dernières années',
          year_many: '{{count}} dernières années',
          year_other: '{{count}} dernières années',
          day_few: '{{count}} derniers jours',
          day_many: '{{count}} derniers jours',
          day_other: '{{count}} derniers jours',
        },
        /** `Next X` / `Next N X`. Day `_one` renders as `Tomorrow`. */
        next: {
          week_one: 'La semaine prochaine',
          week_few: '{{count}} prochaines semaines',
          week_many: '{{count}} prochaines semaines',
          week_other: '{{count}} prochaines semaines',
          month_one: 'Le mois prochain',
          month_few: '{{count}} prochains mois',
          month_many: '{{count}} prochains mois',
          month_other: '{{count}} prochains mois',
          quarter_one: 'Le trimestre prochain',
          quarter_few: '{{count}} prochains trimestres',
          quarter_many: '{{count}} prochains trimestres',
          quarter_other: '{{count}} prochains trimestres',
          year_one: "L'année prochaine",
          year_few: '{{count}} prochaines années',
          year_many: '{{count}} prochaines années',
          year_other: '{{count}} prochaines années',
          day_few: '{{count}} prochains jours',
          day_many: '{{count}} prochains jours',
          day_other: '{{count}} prochains jours',
        },
        /** Paired frames — include the current period. Day grain has no such pair. */
        thisAndLast: {
          week: 'Cette semaine et la précédente',
          month: 'Ce mois et le précédent',
          quarter: 'Ce trimestre et le précédent',
          year: 'Cette année et la précédente',
        },
        thisAndNext: {
          week: 'Cette semaine et la suivante',
          month: 'Ce mois et le suivant',
          quarter: 'Ce trimestre et le suivant',
          year: 'Cette année et la suivante',
        },
      },
    },
    calendar: {
      selectDates: 'Sélectionner des dates',
      multipleDaysHint: 'Vous pouvez sélectionner plusieurs jours',
      formatError: 'Respectez le format {{- format}}',
      nonexistent: "Cette date n'existe pas",
      chooseDate: 'Choisir une date',
      chooseDates: 'Choisir des dates',
      previousMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      previousYear: 'Année précédente',
      nextYear: 'Année suivante',
      openCalendar: 'Ouvrir le calendrier',
      clearDate: 'Effacer la date',
    },
  },
  unsupportedFilterMessage: 'Filtre non pris en charge (appliqué à la requête de données)',
  unsupportedFilter: 'Filtre non pris en charge {{filter}}',
  commonFilter: {
    clearSelectionButton: 'Effacer la sélection',
    selectMenuItem: 'Sélectionner',
    unselectMenuItem: 'Désélectionner',
  },
  customFilterTileMessage: 'filtré avec un filtre personnalisé',
  filterRelations: {
    and: 'ET',
    or: 'OU',
    andOrFormulaApplied: 'Formule ET/OU appliquée',
  },
  drilldown: {
    drillMenuItem: 'Explorer',
    breadcrumbsAllSuffix: 'Tout',
    breadcrumbsPrev: 'Préc',
    breadcrumbsNext: 'Suivant',
    popover: {
      members: 'Membres',
      table: 'Table',
      column: 'Colonne',
    },
  },
  widgetHeader: {
    addTitle: 'Ajouter un titre',
    info: {
      details: 'Détails du widget',
      tooltip: 'Cliquez pour voir les détails complets',
    },
    chartTableToggle: {
      switchToTable: 'Passer au tableau',
      switchToChart: 'Passer au graphique',
    },
    menu: {
      deleteWidget: 'Supprimer le widget',
      duplicateWidget: 'Dupliquer le widget',
      renameWidget: 'Renommer le widget',
      distributeEqualWidth: 'Répartir de manière égale dans cette ligne',
      download: 'Télécharger',
      csvFile: 'Fichier CSV',
      excelFile: 'Fichier Excel',
      repeatRowsRecommended: 'Répéter les lignes (Recommandé)',
      mergeRows: 'Fusionner les lignes',
    },
  },
  customWidgets: {
    registerPrompt:
      'Type de widget personnalisé inconnu : {{customWidgetType}}. Veuillez enregistrer ce widget personnalisé.',
  },
  narrativeWidget: {
    generate: 'Générer la narration',
    regenerate: 'Régénérer',
    retry: 'Réessayer la génération',
    disclaimer: "Le contenu est alimenté par l'IA, donc des erreurs sont possibles.",
    updatedAt: 'Mis à jour le {{timestamp}}',
    copy: 'Copier dans le presse-papiers',
    copied: 'Copié',
    creditsUsed: '{{usagePercentage}} % des crédits IA ont été utilisés.',
    aiContextHint: 'Pour de meilleures performances,<br/>ajoutez un <strong>Contexte IA</strong>',
    noDataTitle: 'Aucune donnée de tableau de bord disponible',
    noDataDescription:
      'Une fois les données du tableau de bord disponibles, vous pourrez générer une narration.',
    failedTitle: 'Impossible de générer la narration',
    failedDescription:
      'Veuillez réessayer plus tard. Si le problème persiste, contactez votre administrateur.',
    widgetUnavailable: "Le widget n'est plus disponible.",
  },
  ai: {
    analyticsChatbot: "Chatbot d'analyse",
    dataTopics: 'Sujets de données',
    chatbotDescription:
      "Le chatbot d'analyse est conçu pour vous aider à interagir avec vos données en utilisant le langage naturel.",
    topicSelectPrompt: 'Choisissez un sujet que vous souhaitez explorer :',
    preview: 'Aperçu',
    clearHistoryPrompt: 'Voulez-vous effacer ce chat ?',
    config: {
      inputPromptText: 'Posez une question ou tapez "/" pour des idées',
      welcomeText:
        "Bienvenue dans l'Assistant d'analyse ! Je peux vous aider à explorer et à obtenir des informations à partir de vos données.",
      suggestionsWelcomeText: 'Quelques questions que vous pourriez avoir :',
    },
    buttons: {
      insights: 'Informations',
      correctResponse: 'Réponse correcte',
      incorrectResponse: 'Réponse incorrecte',
      clearChat: 'Effacer le chat',
      refresh: 'Actualiser',
      readMore: 'Afficher plus',
      collapse: 'Réduire',
      yes: 'Oui',
      no: 'Non',
      seeMore: 'Voir plus',
      generateNarrative: 'Générer une narration IA',
      hideNarrative: 'Masquer la narration IA',
    },
    disclaimer: {
      poweredByAi:
        "Le contenu est alimenté par l'IA, donc des surprises et des erreurs sont possibles.",
      rateRequest: 'Veuillez noter les réponses pour que nous puissions nous améliorer !',
    },
    errors: {
      chatUnavailable: 'Chat indisponible. Veuillez réessayer plus tard.',
      fetchHistory:
        "Quelque chose s'est mal passé et nous n'avons pas pu récupérer le fil de discussion. Recommençons !",
      recommendationsNotAvailable:
        'Les recommandations ne sont pas disponibles pour le moment. Réessayez dans quelques minutes.',
      insightsNotAvailable: 'Aucune information disponible.',
      VectorDBEmptyResponseError:
        "La configuration de l'IA n'est pas prête, veuillez attendre quelques minutes et réessayer.",
      LlmBadConfigurationError:
        'La configuration LLM est incorrecte. Contactez votre administrateur pour mettre à jour la configuration du fournisseur LLM.',
      ChartTypeUnsupportedError: "Le type de graphique demandé n'est pas pris en charge.",
      BlockedByLlmContentFiltering:
        'Cette question est bloquée par notre politique de gestion de contenu. Veuillez essayer de poser une question différente.',
      LlmContextLengthExceedsLimitError:
        'Il semble que vous ayez atteint la limite de longueur de message, veuillez effacer cette conversation.',
      UserPromptExeedsLimitError:
        "L'invite dépasse la limite. Reformulez votre question et utilisez une invite plus courte.",
      unexpectedChatResponse:
        "Oh non, quelque chose s'est mal passé. Veuillez réessayer plus tard ou essayer de poser une question différente.",
      unexpected: "Oh non, quelque chose s'est mal passé. Veuillez réessayer plus tard.",
      unknownResponse: 'Type de réponse inconnu reçu, réponse brute =',
      invalidInput: 'Entrée non valide',
      noAvailableDataTopics:
        "Aucun des modèles de données ou perspectives fournis n'est disponible",
      failedToFetchCreditBalance: 'Impossible de récupérer le solde de crédits',
    },
    quota: {
      exceededErrorTitle: 'Les réponses IA ne sont actuellement pas disponibles.',
      exceededErrorDescription:
        "Vous avez atteint le quota mensuel de votre entreprise pour l'IA. Le quota sera automatiquement renouvelé au prochain cycle d'utilisation mensuel.",
      warningDescription:
        "Vous avez utilisé {{usagePercentage}} % du quota mensuel de votre entreprise pour l'IA.",
    },
  },
  attribute: {
    datetimeName: {
      years: 'Années dans {{columnName}}',
      quarters: 'Trimestres dans {{columnName}}',
      months: 'Mois dans {{columnName}}',
      weeks: 'Semaines dans {{columnName}}',
      days: 'Jours dans {{columnName}}',
      hours: 'Heures dans {{columnName}}',
      minutes: 'Minutes dans {{columnName}}',
    },
  },
  filterEditor: {
    buttons: {
      apply: 'Appliquer',
      cancel: 'Annuler',
      selectAll: 'Tout sélectionner',
      clearAll: 'Tout effacer',
    },
    tooltips: {
      selectAllPartiallyLoaded:
        "Toutes les valeurs ne sont pas affichées. Faites défiler la liste vers le bas pour charger les valeurs restantes. Vous pouvez également utiliser la condition « N'est pas » ci-dessous pour exclure des valeurs spécifiques.",
    },
    labels: {
      includeAll: 'Tout inclure (aucun filtre appliqué)',
      allowMultiSelection: 'Autoriser la sélection multiple pour les listes',
      from: 'De',
      to: 'À',
      includeCurrent: "Incluant l'actuel",
      rankedBy: 'Classé par',
      selectField: 'Sélectionner un champ',
    },
    placeholders: {
      selectFromList: 'Sélectionner dans la liste',
      enterEntry: 'Tapez votre entrée...',
      enterValue: 'Entrez la valeur...',
      select: 'Sélectionner',
    },
    conditions: {
      exclude: "N'est pas",
      contains: 'Contient',
      notContain: 'Ne contient pas',
      startsWith: 'Commence par',
      notStartsWith: 'Ne commence pas par',
      endsWith: 'Se termine par',
      notEndsWith: 'Ne se termine pas par',
      equals: 'Égal à',
      notEquals: 'Différent de',
      isEmpty: 'Est vide',
      isNotEmpty: "N'est pas vide",
      lessThan: 'Inférieur à',
      lessThanOrEqual: 'Égal ou inférieur à',
      greaterThan: 'Supérieur à',
      greaterThanOrEqual: 'Égal ou supérieur à',
      isWithin: 'Est dans',
      between: 'Entre',
      top: 'Top',
      bottom: 'Derniers',
    },
    validationErrors: {
      invalidNumber: 'Nombres uniquement',
      invalidNumericRange: '"À" doit être supérieur à "De"',
    },
    datetimeLevels: {
      year: 'Année',
      year_one: 'Année',
      year_few: 'Années',
      year_many: 'Années',
      year_other: 'Années',
      quarter: 'Trimestre',
      quarter_one: 'Trimestre',
      quarter_few: 'Trimestres',
      quarter_many: 'Trimestres',
      quarter_other: 'Trimestres',
      month: 'Mois',
      month_one: 'Mois',
      month_few: 'Mois',
      month_many: 'Mois',
      month_other: 'Mois',
      week: 'Semaine',
      week_one: 'Semaine',
      week_few: 'Semaines',
      week_many: 'Semaines',
      week_other: 'Semaines',
      day: 'Jour',
      day_one: 'Jour',
      day_few: 'Jours',
      day_many: 'Jours',
      day_other: 'Jours',
      aggrigatedHour: 'Heure (agrégée)',
      aggrigatedMinutesRoundTo15: '15 min (agrégé)',
    },
    relativeTypes: {
      last: 'Dernier',
      this: 'Ce',
      next: 'Suivant',
    },
    datetimePositions: {
      before: 'Avant',
      after: 'Après',
    },
    description: {
      selectedCount_one: '{{count}} sélectionné',
      selectedCount_few: '{{count}} sélectionnés',
      selectedCount_many: '{{count}} sélectionnés',
      selectedCount_other: '{{count}} sélectionnés',
      accordingToCondition: 'Selon la condition',
      range: 'De {{from}} à {{to}}',
      showing: 'Affichage :',
    },
  },
  dataBrowser: {
    addFilter: 'Ajouter un filtre',
    selectField: 'Sélectionner un champ',
    configureFilter: 'Configurer le filtre',
    noResults: 'Aucun résultat',
    searchPlaceholder: 'Rechercher',
    more: 'Plus...',
    filter: 'Filtre',
    addMeasure: 'Ajouter une mesure',
    formula: 'Formule',
  },
  pivotTable: {
    grandTotal: 'Total général',
    subTotal: 'Total {{value}}',
    limits: {
      baseNote:
        'Les totaux peuvent faire référence aux données complètes si définis par le propriétaire du tableau de bord. Si disponible, vous pouvez utiliser des filtres pour afficher moins de lignes et de colonnes.',
      rowsLimit: 'Le tableau croisé dynamique est limité à {{recordsCount}} enregistrements',
      columnsLimit: 'Le tableau croisé dynamique est limité à {{columnsCount}} colonnes',
      columnsAndRowsLimit:
        'Le tableau croisé dynamique est limité à {{recordsCount}} enregistrements et {{columnsCount}} colonnes',
    },
    headerFilter: {
      openFilter: 'Filtrer {{field}}',
      openFilteredFilter: 'Filtrer {{field}}, filtré',
      lockedNote: 'Verrouillé par le propriétaire du tableau de bord',
    },
  },
  dashboard: {
    toolbar: {
      undo: 'Annuler',
      redo: 'Refaire',
      cancel: 'Annuler',
      apply: 'Appliquer',
      editLayout: 'Modifier la mise en page',
      viewMode: 'Passer en mode affichage',
      showFilters: 'Afficher les filtres',
      hideFilters: 'Masquer les filtres',
      columns: 'Colonnes',
      column: 'Colonne',
    },
    filtersPanel: {
      updateOnEveryChange: 'Mettre à jour à chaque modification',
    },
    updateBall: {
      caption: 'METTRE À JOUR',
    },
  },
  jumpToDashboard: {
    defaultCaption: 'Aller à',
    jumpableTooltip: 'Ce widget est navigable',
  },
  calendarHeatmap: {
    navigation: {
      firstMonth: 'Premier mois',
      lastMonth: 'Dernier mois',
      previousMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      previousGroup: 'Groupe précédent',
      nextGroup: 'Groupe suivant',
    },
  },
  filterTile: {
    menu: {
      lock: 'Verrouiller',
      unlock: 'Déverrouiller',
      lockGroup: 'Verrouiller le groupe',
      unlockGroup: 'Déverrouiller le groupe',
    },
    toggleSwitch: 'Activer/désactiver le filtre',
    linkedToWidget: {
      label: 'Lié au widget de filtre',
      tooltip:
        'Ce filtre ne peut pas être modifié depuis le panneau de filtres. Modifiez ses valeurs directement sur le tableau de bord.',
      infoAriaLabel: 'Infos sur le lien avec le widget de filtre',
    },
    convertToWidget: {
      menuItem: 'Ajouter au tableau de bord',
      dialog: {
        title: 'Ajouter au tableau de bord',
        confirm: 'Ajouter',
        question: "Voulez-vous quand même l'ajouter ?",
        stem: "Un widget de filtre avec les mêmes paramètres ne peut pas être configuré. L'ajout de ce filtre au tableau de bord :",
        single: {
          makeRegular:
            "Un widget de filtre avec les mêmes paramètres ne peut pas être configuré. L'ajout de ce filtre au tableau de bord le convertira en filtre standard.",
          includeAll:
            "Un widget de filtre avec les mêmes paramètres ne peut pas être configuré. L'ajout de ce filtre au tableau de bord le convertira en filtre « Inclure tout ».",
        },
        changes: {
          makeRegular: 'le convertira en filtre standard',
          includeAll: 'le convertira en filtre « Inclure tout »',
        },
      },
    },
  },
  chart: {
    indicator: {
      label: "Graphique d'indicateur",
    },
    visualization: {
      label: 'Visualisation des données',
    },
    pivotTable: {
      label: 'Tableau croisé dynamique',
    },
    table: {
      label: 'Tableau de données',
      totalRows: 'Total : {{formattedCount}} lignes',
      rowsRange: 'Lignes {{start}}-{{end}}',
    },
    sankey: {
      alerts: {
        tooManyStages:
          'Le diagramme de Sankey comporte {{stageCount}} étapes ; au-delà de {{softLimit}} le diagramme devient souvent illisible. Réduisez les colonnes de catégorie ou resserrez les filtres.',
      },
    },
  },
  kpi: {
    comparison: {
      vsPriorYear: 'vs année précédente',
      vsPriorQuarter: 'vs trimestre précédent',
      vsPriorMonth: 'vs mois précédent',
      vsPriorWeek: 'vs semaine précédente',
      vsPriorDay: 'vs jour précédent',
      vsPriorPeriod: 'vs période précédente',
      vsBaseline: 'vs {{label}}',
      withBaseline: '{{label}} ({{baseline}})',
    },
    target: {
      ofGoal: "{{percent}} de l'objectif ({{goalValue}})",
      toGo: 'Il reste {{value}}',
    },
    percentFormat: '{{sign}}{{value}}\u202F%',
    caption: {
      periodRange: '{{from}} – {{to}}',
      selectedCount: '{{count}} sélectionnés',
      latestOfSelected: '{{period}} · dernier sur {{count}}',
    },
  },
  loadingOverlay: {
    label: 'Chargement du contenu',
  },
  queryDefinition: {
    showMorePills: 'Afficher {{count}} de plus',
    showLess: 'Afficher moins',
    connectorBy: 'par',
    connectorWhere: 'où',
    tooltipType: 'Type',
    tooltipColumn: 'Colonne',
    tooltipFormula: 'Formule',
    filterPill: {
      customFilter: 'filtre personnalisé',
      empty: 'vide',
      notEmpty: 'non vide',
      not: 'pas {{value}}',
      and: 'et',
      or: 'ou',
      moreValues: '{{values}} +{{count}} de plus',
      range: '{{from}} à {{to}}',
      fromToLatest: '{{from}} à la date la plus récente',
      earliestTo: 'date la plus ancienne à {{to}}',
      dependentOn: 'dépend de {{parents}}',
      dependentFilter: 'filtre dépendant',
      text: {
        contains: 'contient {{value}}',
        startsWith: 'commence par {{value}}',
        endsWith: 'se termine par {{value}}',
        doesntEqual: 'différent de {{value}}',
        doesntStartWith: 'ne commence pas par {{value}}',
        doesntContain: 'ne contient pas {{value}}',
        doesntEndWith: 'ne se termine pas par {{value}}',
        like: 'comme {{value}}',
      },
      ranking: {
        top: 'Top {{count}}',
        bottom: 'Derniers {{count}}',
        by: '{{rank}} par {{measure}}',
      },
      relative: {
        last: 'période précédente de {{count}} {{unit}}',
        next: 'période suivante de {{count}} {{unit}}',
        lastTo: "{{count}} {{unit}} jusqu'au {{date}}",
        nextFrom: '{{count}} {{unit}} à partir du {{date}}',
        includingCurrent: '{{period}}, période actuelle incluse',
        withOffset: '{{period}}, décalage {{offset}}',
        today: "aujourd'hui",
        thisWeek: 'cette semaine',
        thisMonth: 'ce mois-ci',
        thisQuarter: 'ce trimestre',
        thisYear: 'cette année',
      },
      units: {
        year_one: 'année',
        year_few: 'années',
        year_many: 'années',
        year_other: 'années',
        quarter_one: 'trimestre',
        quarter_few: 'trimestres',
        quarter_many: 'trimestres',
        quarter_other: 'trimestres',
        month_one: 'mois',
        month_few: 'mois',
        month_many: 'mois',
        month_other: 'mois',
        week_one: 'semaine',
        week_few: 'semaines',
        week_many: 'semaines',
        week_other: 'semaines',
        day_one: 'jour',
        day_few: 'jours',
        day_many: 'jours',
        day_other: 'jours',
        hour_one: 'heure',
        hour_few: 'heures',
        hour_many: 'heures',
        hour_other: 'heures',
        minute_one: 'minute',
        minute_few: 'minutes',
        minute_many: 'minutes',
        minute_other: 'minutes',
      },
    },
  },
  measures: {
    countShort: 'Nb de {{level}}',
    countDistinct: 'Compter les valeurs uniques',
    count: 'Compter tout',
    average: 'Moyenne',
    sum: 'Somme',
    min: 'Min',
    max: 'Max',
    stdev: 'Écart type',
    median: 'Médiane',
    variance: 'Variance',
  },
  browser: {
    searchPlaceholder: 'Rechercher',
    searchAriaLabel: 'Rechercher',
    clearSearch: 'Effacer la recherche',
    /** The default empty state while a search matches nothing; `query` is the search as typed. */
    noResults: 'Aucun résultat pour « {{query}} »',
    noItems: 'Aucun élément à afficher',
    /** The default empty state while the filters exclude every item and no search is typed. */
    noFilterMatches: 'Aucun élément ne correspond à ces filtres',
    clearFilters: 'Effacer les filtres',
    /** A filter of the toolbar: a pick of several values, with a search in its list. */
    filter: {
      /** Name of the search in a filter's list; `filter` is the filter's name. */
      search: 'Rechercher dans {{filter}}',
      searchPlaceholder: 'Rechercher',
      /** Shown in a filter's list when its search leaves no value. */
      noMatches: 'Aucun résultat',
      /** Name of the × that clears a filter's picks; `filter` is the filter's name. */
      clear: 'Effacer {{filter}}',
    },
    sort: {
      /** Name of the toolbar's sort control, read before the order in use. */
      label: 'Trier par',
    },
    nothingSelected: 'Aucune sélection',
    selectedCount_one: '{{count}} élément sélectionné',
    selectedCount_few: '{{count}} éléments sélectionnés',
    selectedCount_many: '{{count}} éléments sélectionnés',
    selectedCount_other: '{{count}} éléments sélectionnés',
    /** Name of the checkbox of an item that has no title. */
    selectItem: 'Sélectionner l’élément',
    clearSelection: 'Effacer la sélection',
    confirmButton: 'Sélectionner',
    cancelButton: 'Annuler',
    list: {
      nameColumn: 'Nom',
      /** The list header's checkbox: it picks only the rows of the page shown. */
      selectAll: 'Tout sélectionner sur cette page',
      /** Read out after a column's name while the list is sorted by it. */
      sortedAscending: 'tri croissant',
      sortedDescending: 'tri décroissant',
      /** Name of the handle on a column header's edge; `column` is the column's name. */
      resizeColumn: 'Redimensionner la colonne {{column}}',
    },
    view: {
      label: 'Affichage',
      grid: 'Affichage en grille',
      list: 'Affichage en liste',
    },
    pager: {
      label: 'Navigation des pages',
      rowsPerPage: 'Lignes par page :',
      previous: 'Précédent',
      next: 'Suivant',
      /** Name of a page number button. */
      goToPage: 'Aller à la page {{page}}',
      /** The items on the page shown, out of all: "1–12 of 40 items". */
      range_one: '{{from}}–{{to}} sur {{count}} élément',
      range_few: '{{from}}–{{to}} sur {{count}} éléments',
      range_many: '{{from}}–{{to}} sur {{count}} éléments',
      range_other: '{{from}}–{{to}} sur {{count}} éléments',
    },
    /** The widget browser: the browser above, showing widgets. */
    widgetBrowser: {
      noWidgets: 'Aucun widget à afficher',
      /** The empty state while the filters exclude every widget and no search is typed. */
      noFilterMatches: 'Aucun widget ne correspond à ces filtres',
      /** Names of the toolbar's filters; `owner` is the Author filter. */
      filters: {
        dataSource: 'Source de données',
        dashboard: 'Tableau de bord',
        widgetType: 'Type de widget',
        chartType: 'Type de graphique',
        owner: 'Auteur',
      },
      /** The toolbar's sort orders; `recent` keeps the order the widgets come in. */
      sort: {
        recent: 'Récents',
        lastModified: 'Dernière modification',
        name: 'Nom',
        dashboard: 'Tableau de bord',
        author: 'Auteur',
      },
      /** Values of the Widget type filter. */
      widgetTypes: {
        chart: 'Graphique',
        pivot: 'Tableau croisé dynamique',
        text: 'Texte',
        filter: 'Filtre',
        narrative: 'Narration',
        custom: 'Personnalisé',
      },
      /** Values of the Chart type filter. */
      chartTypes: {
        area: 'Aires',
        areamap: 'Carte de zones',
        arearange: 'Plage d’aires',
        bar: 'Barres',
        boxplot: 'Boîte à moustaches',
        calendarHeatmap: 'Carte thermique calendrier',
        column: 'Colonnes',
        funnel: 'Entonnoir',
        indicator: 'Indicateur',
        kpi: 'KPI',
        line: 'Lignes',
        pie: 'Secteurs',
        polar: 'Polaire',
        sankey: 'Sankey',
        scatter: 'Nuage de points',
        scattermap: 'Carte de points',
        streamgraph: 'Flux',
        sunburst: 'Rayons de soleil',
        table: 'Tableau',
        treemap: 'Carte proportionnelle',
      },
      /** The pager's range: "1–12 of 40 widgets". */
      pageRange_one: '{{from}}–{{to}} sur {{count}} widget',
      pageRange_few: '{{from}}–{{to}} sur {{count}} widgets',
      pageRange_many: '{{from}}–{{to}} sur {{count}} widgets',
      pageRange_other: '{{from}}–{{to}} sur {{count}} widgets',
      selectedCount_one: '{{count}} widget sélectionné',
      selectedCount_few: '{{count}} widgets sélectionnés',
      selectedCount_many: '{{count}} widgets sélectionnés',
      selectedCount_other: '{{count}} widgets sélectionnés',
      /** Headers of the list view's columns, after Name. */
      columns: {
        dimensions: 'Dimensions',
        measures: 'Mesures',
        dashboard: 'Tableau de bord',
        dataSource: 'Source de données',
        author: 'Auteur',
        lastModified: 'Modifié',
      },
    },
  },
  measuresAgg: {
    countDistinct: '# uniques',
    count: 'Nbre de',
    sum: 'Total',
    average: 'Moyenne',
    min: 'Min',
    max: 'Max',
    median: 'Médiane de',
    variance: 'Variance de',
    stdev: 'Écart-type de',
  },
  formulaEditor: {
    functions: {
      groups: {
        statistical: 'Statistique',
        text: 'Texte',
        math: 'Math',
        datetime: 'Date et heure',
        other: 'Autre',
      },
      args: {
        rExpression: 'expression R',
        aggregation: 'agrégation',
        condition: 'condition',
        continuous: 'continu',
        cumulative: 'cumulé',
        dateField: 'champ de date',
        decimalPlaces: 'décimales',
        degreesOfFreedom: 'degrés de liberté',
        divisor: 'diviseur',
        endDate: 'date de fin',
        expression: 'expression',
        field: 'champ',
        groupByField: 'regrouper par champ',
        high: 'borne supérieure',
        lambda: 'lambda',
        length: 'longueur',
        low: 'borne inférieure',
        mean: 'moyenne',
        newString: 'nouvelle chaîne',
        numberOfDays: 'nombre de jours',
        numberOfHours: 'nombre d’heures',
        numberOfMinutes: 'nombre de minutes',
        numberOfMonths: 'nombre de mois',
        numberOfPeriods: 'nombre de périodes',
        numberOfQuarters: 'nombre de trimestres',
        numberOfSeconds: 'nombre de secondes',
        numberOfYears: 'nombre d’années',
        numericField: 'champ numérique',
        oldString: 'ancienne chaîne',
        ordering: 'classement',
        power: 'puissance',
        rankType: 'type de rang',
        recycle: 'recycler',
        result: 'résultat',
        standardDeviation: 'écart type',
        startDate: 'date de début',
        startPosition: 'position de départ',
        text: 'texte',
        valueIfFalse: 'valeur si faux',
        valueIfTrue: 'valeur si vrai',
      },
      AVG: {
        name: 'Moyenne',
        description: 'Calcule la moyenne arithmétique des valeurs données.',
        forms: {
          '1': 'Renvoie la moyenne des valeurs de l\'agrégation provenant de tous les membres "regrouper par champ" agrégés.',
        },
      },
      CONTRIBUTION: {
        name: 'Contribution',
        description: 'Calcule le pourcentage du total.',
      },
      CORREL: {
        name: 'Corrélation',
        description: 'Renvoie le coefficient de corrélation de deux champs numériques.',
        forms: {
          '1': 'Renvoie le coefficient de corrélation de deux champs numériques regroupés par un autre champ.',
        },
      },
      COUNT: {
        name: 'Nombre',
        description: "Compte le nombre des valeurs uniques à l'intérieur des valeurs données.",
        forms: {
          '1': 'Renvoie le nombre de valeurs uniques de l\'agrégation provenant de tous les membres "regrouper par champ" agrégés.',
        },
      },
      DUPCOUNT: {
        name: 'Compter tout',
        description:
          "Renvoie le nombre réel d'éléments de la liste donnée, y compris les doublons.",
      },
      COVARP: {
        name: 'Covariance (Population)',
        description:
          'Renvoie la covariance de population du champ numérique A et du champ numérique B.',
        forms: {
          '1': 'Renvoie la covariance de population des deux agrégations, regroupées par "regrouper par champ".',
        },
      },
      COVAR: {
        name: 'Covariance (Échantillon)',
        description:
          "Renvoie la covariance d'échantillon du champ numérique A et du champ numérique B.",
        forms: {
          '1': 'Renvoie la covariance d\'échantillon des deux agrégations fournies, regroupées par "regrouper par champ".',
        },
      },
      EXPONDIST: {
        name: 'Distribution exponentielle',
        description:
          'Renvoie la distribution exponentielle pour une valeur donnée et un paramètre lambda de distribution fourni. Cumulé : TRUE = Fonction de distribution cumulée, FALSE = Fonction de densité de probabilité.',
      },
      INTERCEPT: {
        name: "Ordonnée à l'origine",
        description:
          "Renvoie l'ordonnée à l'origine de la droite de régression linéaire à travers une série fournie de valeurs x- et y-.",
      },
      LARGEST: {
        name: 'Le plus grand',
        description: 'Renvoie la k-ième valeur la plus grande dans un champ.',
      },
      MAX: {
        name: 'Maximum',
        description: 'Renvoie la valeur maximale parmi les valeurs données.',
        forms: {
          '1': 'Renvoie la date la plus récente parmi les dates données.',
          '2': 'Renvoie la valeur maximale de l\'agrégation provenant de tous les membres "regrouper par champ" agrégés.',
        },
      },
      MEDIAN: {
        name: 'Médiane',
        description: 'Calcule la médiane des valeurs données.',
      },
      MIN: {
        name: 'Minimum',
        description: 'Renvoie la valeur minimale parmi les valeurs données.',
        forms: {
          '1': 'Renvoie la date la plus ancienne parmi les dates données.',
          '2': 'Renvoie la valeur minimale de l\'agrégation provenant de tous les membres "regrouper par champ" agrégés.',
        },
      },
      MODE: {
        name: 'Mode',
        description: 'Renvoie la valeur survenant le plus fréquemment dans un champ.',
      },
      NORMDIST: {
        name: 'Distribution normale',
        description:
          'Renvoie la distribution normale pour une valeur donnée, une moyenne de distribution fournie et un écart type. Cumulé : TRUE = Fonction de distribution normale cumulée, FALSE = Fonction de densité de probabilité normale.',
      },
      PERCENTILE: {
        name: 'Centile',
        description:
          'Renvoie la k-ième valeur de centile à partir du champ donné. k est un nombre quelconque entre 0 et 1 inclus.',
        forms: {
          '1': 'Renvoie le k-ième centile des valeurs de l\'agrégation sur les membres de "regrouper par champ". k est un nombre quelconque entre 0 et 1 inclus.',
        },
      },
      POISSONDIST: {
        name: 'Distribution de Poisson',
        description:
          'Renvoie la distribution de Poisson pour une valeur donnée et une moyenne de distribution fournie. Cumulé : TRUE = Fonction de distribution cumulée, FALSE = Fonction de masse de probabilité.',
      },
      QUARTILE: {
        name: 'Quartile',
        description:
          'Renvoie le k-ième quartile du champ donné.\nk = 0 renvoie la valeur Minimum.\nk = 1 renvoie le premier quartile (25ème centile).\nk = 2 renvoie la valeur Médiane (50ème centile).\nk = 3 renvoie le troisième quartile (75ème centile).\nk = 4 renvoie la valeur Maximum.',
        forms: {
          '1': 'Renvoie le k-ième quartile de l\'expression numérique donnée par "regrouper par champ".',
        },
      },
      RANK: {
        name: 'Rang',
        description:
          'Renvoie le rang d\'une valeur dans une liste de valeurs.\n"ASC/DESC" - Facultatif. Par défaut, l\'ordre de tri est croissant.\n"type de rang" - Facultatif. Par défaut, le type est classement standard des concurrents (classement "1224"). Prend également en charge le classement modifié des concurrents (classement "1334"), le classement dense (classement "1223") et le classement ordinal (classement "1234").',
        forms: {
          '1': 'Renvoie le rang d\'une valeur dans une liste de valeurs.\n"ASC/DESC" - Facultatif. Par défaut, l\'ordre de tri est croissant.\n"type de rang" - Facultatif. Par défaut, le type est classement standard des concurrents (classement "1224"). Prend également en charge le classement modifié des concurrents (classement "1334"), le classement dense (classement "1223") et le classement ordinal (classement "1234").\nregrouper par champ 1, regrouper par champ 2, … - Champs de partition du rang ; chacun doit aussi être une dimension du widget.',
        },
      },
      SKEWP: {
        name: 'Asymétrie (Population)',
        description:
          "Renvoie l'asymétrie de la distribution d'une valeur donnée dans la population. Avec \"regrouper par champ\", renvoie celle de l'agrégation sur ses membres.",
        forms: {
          '1': 'Renvoie l\'asymétrie de la distribution des valeurs de l\'agrégation sur les membres de "regrouper par champ", dans la population.',
        },
      },
      SKEW: {
        name: 'Asymétrie (Échantillon)',
        description:
          "Renvoie l'asymétrie de la distribution d'une valeur donnée (échantillon). Avec \"regrouper par champ\", renvoie celle de l'agrégation sur ses membres.",
        forms: {
          '1': 'Renvoie l\'asymétrie de la distribution des valeurs de l\'agrégation sur les membres de "regrouper par champ".',
        },
      },
      SLOPE: {
        name: 'Pente',
        description:
          "Renvoie la pente d'une droite de régression linéaire à travers une série fournie de valeurs x et y.\nRemarque : Les types de données Date et Heure ne sont pas pris en charge. Convertissez ces types en champs numériques personnalisés.",
      },
      STDEVP: {
        name: 'Écart type (Population)',
        description: "Renvoie l'écart type des valeurs données (Population).",
      },
      STDEV: {
        name: 'Écart type (Échantillon)',
        description: "Renvoie l'écart type des valeurs données (Échantillon).",
      },
      TDIST: {
        name: 'Distribution T',
        description:
          'Renvoie la distribution T de Student pour une valeur donnée et un nombre fourni de degrés de liberté (doit être ≥ 1). Cumulé : TRUE = Fonction de distribution cumulée, FALSE = Fonction de densité de probabilité.',
      },
      VARP: {
        name: 'Variance (Population)',
        description: 'Renvoie la variance des valeurs données (Population).',
      },
      VAR: {
        name: 'Variance (Échantillon)',
        description: 'Renvoie la variance des valeurs données (Échantillon).',
      },
      CONCAT: {
        name: 'Concaténer',
        description:
          'Fusionne deux expressions distinctes ou plus en une seule expression unifiée.',
      },
      CONTAINS: {
        name: 'Contient',
        description:
          "Renvoie vrai si l'expression contient le texte. Utilisable uniquement comme condition dans IF ou CASE WHEN.",
      },
      ENDSWITH: {
        name: 'Se termine par',
        description:
          "Renvoie vrai si l'expression se termine par le texte. Utilisable uniquement comme condition dans IF ou CASE WHEN.",
      },
      LEFT: {
        name: 'Gauche',
        description:
          "Renvoie les caractères les plus à gauche d'une expression, sur la longueur donnée.",
      },
      LENGTH: {
        name: 'Longueur',
        description: "Renvoie la longueur d'une expression.",
      },
      LIKE: {
        name: 'Correspond au motif',
        description:
          "Renvoie vrai si l'expression correspond au motif du texte. Utilisez % pour un nombre quelconque de caractères et _ pour un seul caractère. Utilisable uniquement comme condition dans IF ou CASE WHEN.",
      },
      REPLACEALL: {
        name: 'Remplacer tout',
        description:
          "Renvoie l'expression en remplaçant chaque occurrence de l'ancienne chaîne par la nouvelle chaîne.",
      },
      RIGHT: {
        name: 'Droite',
        description:
          "Renvoie les caractères les plus à droite d'une expression, sur la longueur donnée.",
      },
      STARTSWITH: {
        name: 'Commence par',
        description:
          "Renvoie vrai si l'expression commence par le texte. Utilisable uniquement comme condition dans IF ou CASE WHEN.",
      },
      SUBSTRING: {
        name: 'Sous-chaîne',
        description:
          "Renvoie les caractères d'une expression à partir de la position de départ. Lorsque la longueur est omise, renvoie tous les caractères jusqu'à la fin. Le premier caractère est à la position 1.",
      },
      TOSTRING: {
        name: 'Convertir en chaîne',
        description:
          "Convertit la valeur d'entrée au format chaîne. Les champs de texte sont renvoyés inchangés.",
      },
      ABS: {
        name: 'Valeur absolue',
        description: 'Renvoie la valeur absolue de la valeur donnée.',
      },
      ACOS: {
        name: 'Acos',
        description:
          "Renvoie l'angle, en radians, dont le cosinus est l'expression numérique donnée. Également appelé arc cosinus.",
        note: "ACOS n'accepte que des valeurs comprises entre -1 et 1, c'est pourquoi l'exemple utilise le rapport entre le coût et le chiffre d'affaires plutôt qu'une somme.",
      },
      ASIN: {
        name: 'Asin',
        description:
          "Renvoie l'angle, en radians, dont le sinus est l'expression numérique donnée. Également appelé arc sinus.",
        note: "ASIN n'accepte que des valeurs comprises entre -1 et 1, c'est pourquoi l'exemple utilise le rapport entre le coût et le chiffre d'affaires plutôt qu'une somme.",
      },
      ATAN: {
        name: 'Atan',
        description:
          "Renvoie l'angle, en radians, dont la tangente est l'expression numérique donnée. Également appelé arc tangente.",
      },
      CEILING: {
        name: 'Plafond',
        description: 'Renvoie le nombre arrondi au multiple supérieur le plus proche de "1".',
      },
      COS: {
        name: 'Cos',
        description: "Renvoie le cosinus trigonométrique de l'angle donné (en radians).",
      },
      COSH: {
        name: 'Cosh',
        description: 'Renvoie le cosinus hyperbolique de la valeur donnée.',
      },
      COT: {
        name: 'Cot',
        description: "Renvoie la cotangente trigonométrique de l'angle donné (en radians).",
      },
      EXP: {
        name: 'Exponentiel',
        description: 'Renvoie la valeur exponentielle de la valeur donnée.',
      },
      FLOOR: {
        name: 'Plancher',
        description: 'Renvoie le nombre arrondi au multiple inférieur le plus proche de "1".',
      },
      LN: {
        name: 'Ln',
        description: 'Renvoie le logarithme de base e de la valeur donnée.',
      },
      LOG10: {
        name: 'Log10',
        description: 'Renvoie le logarithme de base 10 de la valeur donnée.',
      },
      MOD: {
        name: 'Mod',
        description: "Renvoie le reste de la division d'un nombre par un diviseur.",
      },
      POWER: {
        name: 'Puissance',
        description: 'Renvoie les résultats de la valeur donnée élevée à une puissance fournie.',
      },
      QUOTIENT: {
        name: 'Quotient',
        description: "Renvoie la partie entière d'une division.",
      },
      ROUND: {
        name: 'Arrondi',
        description: 'Renvoie le nombre arrondi à un nombre précisé de chiffres.',
      },
      SIN: {
        name: 'Sin',
        description: "Renvoie le sinus trigonométrique de l'angle donné (en radians).",
      },
      SINH: {
        name: 'Sinh',
        description: 'Renvoie le sinus hyperbolique de la valeur donnée.',
      },
      SQRT: {
        name: 'Racine carrée',
        description: 'Renvoie la racine carrée de la valeur donnée.',
      },
      SUM: {
        name: 'Somme',
        description: 'Calcule le total des valeurs données.',
        forms: {
          '1': 'Renvoie le total des valeurs de l\'agrégation provenant de tous les membres "regrouper par champ" agrégés.',
        },
      },
      TAN: {
        name: 'Tan',
        description: "Renvoie la tangente trigonométrique de l'angle donné (en radians).",
      },
      TANH: {
        name: 'Tanh',
        description: 'Renvoie la tangente hyperbolique de la valeur donnée.',
      },
      ADDDAYS: {
        name: 'Ajouter des jours',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre de jours.',
      },
      ADDHOURS: {
        name: 'Ajouter des heures',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre d’heures.',
      },
      ADDMINUTES: {
        name: 'Ajouter des minutes',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre de minutes.',
      },
      ADDMONTHS: {
        name: 'Ajouter des mois',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre de mois.',
      },
      ADDQUARTERS: {
        name: 'Ajouter des trimestres',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre de trimestres.',
      },
      ADDSECONDS: {
        name: 'Ajouter des secondes',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre de secondes.',
      },
      ADDYEARS: {
        name: 'Ajouter des années',
        description: 'Renvoie la date/heure spécifiée augmentée du nombre d’années.',
      },
      CURRENTDATE: {
        name: 'Date actuelle',
        description:
          "Renvoie la date du jour, avec l'heure définie sur 00:00:00. Ne prend aucun argument.",
      },
      DDIFF: {
        name: 'Écart en jours',
        description:
          'Renvoie la différence entre la date de début et la date de fin en jours.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
        calculatedDimension: {
          description: 'Renvoie la différence entre la date de début et la date de fin en jours.',
        },
      },
      DIFFPASTMONTH: {
        name: 'DiffPastMonth (From Previous Month)',
        description:
          'Calcule la différence entre les données de ce mois et celles du mois précédent. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      DIFFPASTPERIOD: {
        name: 'DiffPastPeriod (From Previous Period)',
        description: 'Calcule la différence entre la période actuelle et la précédente.',
      },
      DIFFPASTQUARTER: {
        name: 'DiffPastQuarter (From Previous Quarter)',
        description:
          'Calcule la différence entre les données de ce trimestre et celles du trimestre précédent. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      DIFFPASTWEEK: {
        name: 'DiffPastWeek (From Previous Week)',
        description:
          'Calcule la différence entre les données de cette semaine et celles de la semaine précédente. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      DIFFPASTYEAR: {
        name: 'DiffPastYear (From Previous Year)',
        description:
          "Calcule la différence entre les données de cette année et celles de l'année précédente. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.",
      },
      GETDAY: {
        name: 'Obtenir le jour',
        description: 'Renvoie un entier représentant le jour de la date/heure spécifiée.',
      },
      GETHOUR: {
        name: "Obtenir l'heure",
        description: "Renvoie un entier représentant l'heure de la date/heure spécifiée.",
      },
      GETMINUTE: {
        name: 'Obtenir la minute',
        description: 'Renvoie un entier représentant la minute de la date/heure spécifiée.',
      },
      GETMONTH: {
        name: 'Obtenir le mois',
        description: 'Renvoie un entier représentant le mois de la date/heure spécifiée.',
      },
      GETQUARTER: {
        name: 'Obtenir le trimestre',
        description: 'Renvoie un entier représentant le trimestre de la date/heure spécifiée.',
      },
      GETSECOND: {
        name: 'Obtenir la seconde',
        description: 'Renvoie un entier représentant la seconde de la date/heure spécifiée.',
      },
      GETYEAR: {
        name: "Obtenir l'année",
        description: "Renvoie un entier représentant l'année de la date/heure spécifiée.",
      },
      GROWTH: {
        name: 'Croissance',
        description:
          "Calcule la croissance au fil du temps. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nPar exemple :\nSi ce mois-ci votre valeur est de 12, et le mois dernier elle était de 10, votre croissance de ce mois est 20 % (0,2).\nCalcul : (12 - 10) / 10 = 0,2.\nSi cette année votre valeur est de 80, et l'année dernière elle était de 100, votre croissance de cette année est -20 % (-0,2).\nCalcul : (80 - 100) / 100 = -0,2.",
      },
      GROWTHPASTMONTH: {
        name: 'GrowthPastMonth',
        description:
          'Calcule la croissance entre le mois dernier et le mois en cours. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      GROWTHPASTQUARTER: {
        name: 'GrowthPastQuarter',
        description:
          'Calcule la croissance entre le trimestre dernier et le trimestre en cours. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      GROWTHPASTWEEK: {
        name: 'GrowthPastWeek',
        description:
          'Calcule la croissance entre la semaine dernière et la semaine en cours. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.',
      },
      GROWTHPASTYEAR: {
        name: 'GrowthPastYear',
        description:
          "Calcule la croissance entre l'année dernière et l'année en cours. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.",
      },
      GROWTHRATE: {
        name: 'Taux de croissance',
        description:
          "Calcule le taux de croissance au fil du temps. La dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nPar exemple :\nSi ce mois-ci votre valeur est de 12, et le mois dernier elle était de 10, votre taux de croissance de ce mois est 12/10 = 120 % (1,2).\nCalcul : 12 / 10 = 1,2.\nSi cette année votre valeur est de 80, et l'année dernière elle était de 100, votre croissance de cette année est 80/100 = 80 % (0,8).\nCalcul : 80 / 100 = 0,8.",
      },
      HDIFF: {
        name: 'Écart en heures',
        description:
          'Renvoie la différence entre la date de début et la date de fin en heures.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
        calculatedDimension: {
          description: 'Renvoie la différence entre la date de début et la date de fin en heures.',
        },
      },
      MNDIFF: {
        name: 'Écart en minutes',
        description:
          'Renvoie la différence entre la date de début et la date de fin en minutes.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
      },
      MDIFF: {
        name: 'Écart en mois',
        description:
          'Renvoie la différence entre la date de début et la date de fin en mois.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
        calculatedDimension: {
          description: 'Renvoie la différence entre la date de début et la date de fin en mois.',
        },
      },
      MTDAVG: {
        name: 'Moyenne depuis le début du mois',
        description:
          "Renvoie la moyenne cumulée depuis le début du mois jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est les années.",
      },
      MTDSUM: {
        name: 'Somme depuis le début du mois',
        description:
          "Renvoie le total cumulé depuis le début du mois jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est les années.",
      },
      NEXT: {
        name: 'Suivant',
        description:
          "Renvoie le membre de la période dans le champ de date, décalé du nombre de périodes après le membre actuel.\nCette fonction ne fonctionne que comme fonction d'étendue et non individuellement.\nL'exemple renvoie la valeur située 2 mois après le membre actuel.",
      },
      NOW: {
        name: 'Maintenant',
        description:
          "Renvoie la valeur de la période actuelle. Prend en charge le jour, le mois, le trimestre ou l'année. La fonction Maintenant reçoit une dimension de date et son niveau et renvoie tous les membres de cette dimension qui correspondent à l'heure d'exécution de la requête actuelle.\nRemarque : cette fonction ne fonctionne que comme fonction d'étendue et non individuellement.\nL'exemple renvoie la valeur du jour actuel.",
      },
      PASTDAY: {
        name: 'Le jour précédent',
        description: 'Calcule la valeur du jour précédent.',
        forms: {
          '1': 'Renvoie la valeur de date du jour précédent.',
        },
      },
      PASTMONTH: {
        name: 'Le mois dernier',
        description:
          'Calcule la valeur de la même période du mois dernier (précédent).\nPar exemple :\nSi vous examinez un jour spécifique, vous verrez la valeur du même jour un mois auparavant.',
        forms: {
          '1': 'Renvoie la valeur de date de la même période du mois dernier (précédent).',
        },
      },
      PASTQUARTER: {
        name: 'Le trimestre dernier',
        description:
          'Calcule la valeur de la même période du trimestre dernier (précédent).\nPar exemple :\nSi vous examinez un jour spécifique, vous verrez la valeur du même jour un trimestre auparavant.\nSi vous examinez un mois spécifique, vous verrez la valeur du même mois un trimestre auparavant.',
        forms: {
          '1': 'Renvoie la valeur de date de la même période du trimestre dernier (précédent).',
        },
      },
      PASTWEEK: {
        name: 'La semaine dernière',
        description: 'Calcule la valeur de la même période de la semaine dernière (précédente).',
        forms: {
          '1': 'Renvoie la valeur de date de la même période de la semaine dernière (précédente).',
        },
      },
      PASTYEAR: {
        name: "L'année dernière",
        description:
          "Calcule la valeur de la même période de l'année dernière (précédente).\nPar exemple :\nSi vous examinez un jour spécifique, vous verrez la valeur du même jour une année auparavant.\nSi vous examinez un mois spécifique, vous verrez la valeur du même mois une année auparavant.",
        forms: {
          '1': "Renvoie la valeur de date de la même période de l'année dernière (précédente).",
        },
      },
      PREV: {
        name: 'Préc',
        description:
          "Renvoie le membre de la période dans le champ de date, décalé du nombre de périodes avant le membre actuel. Cette fonction ne fonctionne que comme fonction d'étendue et non individuellement.\nL'exemple renvoie la valeur située 2 mois avant.",
      },
      QDIFF: {
        name: 'Écart en trimestres',
        description:
          'Renvoie la différence entre la date de début et la date de fin en trimestres.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
      },
      QTDAVG: {
        name: 'Moyenne depuis le début du trimestre',
        description:
          "Renvoie la moyenne cumulée depuis le début du trimestre jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est les années.",
      },
      QTDSUM: {
        name: 'Somme depuis le début du trimestre',
        description:
          "Renvoie le total cumulé depuis le début du trimestre jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est les années.",
      },
      SDIFF: {
        name: 'Écart en secondes',
        description:
          'Renvoie la différence entre la date de début et la date de fin en secondes.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
      },
      TODATETIME: {
        name: 'Convertir en date/heure',
        description:
          "Convertit une valeur de texte en date/heure.\nFormats acceptés :\nYYYY-MM-DD HH:mm:ss\nYYYY-MM-DD HH:mm:ss:ms\nLorsque l'heure est omise, elle est définie sur 00:00:00.",
      },
      WTDAVG: {
        name: 'Moyenne depuis le début de la semaine',
        description:
          "Renvoie la moyenne cumulée depuis le début de la semaine jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est années, trimestres ou mois.",
      },
      WTDSUM: {
        name: 'Total depuis le début de la semaine',
        description:
          "Renvoie le total cumulé depuis le début de la semaine jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.\nRenvoie 0 si la résolution temporelle active est années, trimestres ou mois.",
      },
      YDIFF: {
        name: 'Écart en années',
        description:
          'Renvoie la différence entre la date de début et la date de fin en années.\nDans une mesure, encapsulez-la dans une agrégation, par exemple AVG.',
        calculatedDimension: {
          description: 'Renvoie la différence entre la date de début et la date de fin en années.',
        },
      },
      YTDAVG: {
        name: "Moyenne depuis le début de l'année",
        description:
          "Renvoie la moyenne cumulée depuis le début de l'année jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.",
      },
      YTDSUM: {
        name: "Somme depuis le début de l'année",
        description:
          "Renvoie le total cumulé depuis le début de l'année jusqu'au membre de la période en cours.\nLa dimension temporelle à utiliser est déterminée par la résolution temporelle dans le widget/tableau de bord.",
      },
      ALL: {
        name: 'Tout',
        description: "Ignore l'étendue définie sur la dimension.",
        note: "L'exemple renvoie les ventes de tous les pays, quelle que soit la sélection du filtre Country.",
      },
      CASE: {
        name: 'CASE',
        description:
          "Renvoie le résultat de la première condition évaluée comme vraie.\nSi aucune condition n'est vraie, le résultat ELSE est renvoyé s'il est défini.",
      },
      IF: {
        name: 'If',
        description:
          'Renvoie "valeur si vrai" lorsque la condition est vraie et "valeur si faux" lorsque la condition est fausse. Les instructions conditionnelles imbriquées sont prises en charge.',
      },
      ISNULL: {
        name: 'IsNull',
        description:
          "Renvoie vrai si l'expression ne contient pas de données (Null). Peut être utilisé comme condition lors de l'écriture des instructions conditionnelles.",
        calculatedDimension: {
          description:
            "Renvoie vrai si l'expression est vide (Null) et faux si elle contient une valeur. À utiliser uniquement dans la condition d'une instruction CASE WHEN ou IF.",
        },
      },
      ISNOTNULL: {
        name: 'IsNotNull',
        description:
          "Renvoie vrai si l'expression contient une valeur et faux si elle est vide (Null). À utiliser uniquement dans la condition d'une instruction CASE WHEN ou IF.",
      },
      BETWEEN: {
        name: 'Entre',
        description:
          "Renvoie vrai si l'expression est supérieure ou égale à la borne inférieure et inférieure ou égale à la borne supérieure, sinon faux. Les deux bornes sont incluses. Fonctionne avec les champs numériques et de date ; renvoie faux si la borne inférieure est supérieure à la borne supérieure. À utiliser uniquement dans la condition d'une instruction CASE WHEN ou IF.",
      },
      COALESCE: {
        name: 'Coalesce',
        description:
          "Renvoie la première expression qui a une valeur (n'est pas Null), en vérifiant de gauche à droite. Si toutes sont vides (Null), renvoie Null. Fonctionne avec les champs numériques, texte et date ; tous les arguments doivent être du même type. Seul le dernier argument peut être une valeur constante.",
      },
      ORDERING: {
        name: 'Classement',
        description:
          'Renvoie la position de chaque ligne, 1, 2, 3…, comme si les lignes étaient triées selon les expressions données par ordre croissant.',
        note: "Multipliez par -1 pour trier par ordre décroissant ; en cas d'égalité, l'expression suivante départage les lignes. Toutes les expressions doivent être agrégées. Sert surtout de classement dans RDOUBLE et RINT.",
      },
      RDOUBLE: {
        name: 'Rdouble',
        description:
          "Envoie les agrégations à R, exécute l'expression R sur celles-ci et renvoie un nombre décimal pour chaque ligne.\nDans l'expression R, args[[1]] est la première agrégation, args[[2]] la deuxième, et ainsi de suite ; le code doit renvoyer une valeur par ligne. L'argument classement, créé avec ORDERING(…), trie les lignes avant leur envoi à R ; il peut être omis.",
        forms: {
          '1': "recycler : TRUE réutilise le résultat mis en cache, FALSE exécute à nouveau l'expression R ; TRUE par défaut. Utilisez FALSE lorsque l'expression R est aléatoire.",
        },
      },
      RINT: {
        name: 'Rint',
        description:
          "Envoie les agrégations à R, exécute l'expression R sur celles-ci et renvoie un nombre entier pour chaque ligne.\nDans l'expression R, args[[1]] est la première agrégation, args[[2]] la deuxième, et ainsi de suite ; le code doit renvoyer une valeur par ligne. L'argument classement, créé avec ORDERING(…), trie les lignes avant leur envoi à R ; il peut être omis.",
        forms: {
          '1': "recycler : TRUE réutilise le résultat mis en cache, FALSE exécute à nouveau l'expression R ; TRUE par défaut. Utilisez FALSE lorsque l'expression R est aléatoire.",
        },
      },
      RSUM: {
        name: 'Somme cumulée',
        description:
          "Total cumulé de la mesure : chaque ligne ajoute sa valeur à celles des lignes précédentes, selon l'ordre de tri actuel du widget.\nAvec deux dimensions ou plus dans Lignes, le total repart de zéro pour chaque valeur de la dimension externe, par exemple chaque année.",
        forms: {
          '1': 'continu : TRUE poursuit le cumul sur toutes les dimensions de Lignes au lieu de repartir de zéro ; FALSE par défaut.',
        },
      },
    },
    common: {
      cancel: 'Annuler',
      close: 'Fermer',
      back: 'Retour',
      save: 'Enregistrer',
      saving: 'Enregistrement…',
      next: 'Suivant',
      ok: 'OK',
      apply: 'Appliquer',
      delete: 'Supprimer',
      edit: 'Modifier',
      expand: 'Développer',
      collapse: 'Réduire',
      duplicate: 'Dupliquer',
      manage: 'Gérer',
      tryAgain: 'Réessayer',
      showMore: 'Afficher plus',
      showLess: 'Afficher moins',
      notSet: 'Non défini',
      noDescription: 'Aucune description',
      untitled: '(Sans titre)',
      customFormula: 'Formule personnalisée',
    },
    editor: {
      levels: {
        formula: 'Formule',
        editFormula: 'Modifier la formule',
        editDetails: 'Modifier les détails',
        details: 'Détails',
        setup: 'Configuration',
        createFormula: 'Créer une formule',
        createNewFormula: 'Créer une nouvelle formule',
        yourFormula: 'Votre formule',
        newFormula: 'Nouvelle formule',
        saveAsShared: 'Enregistrer comme partagée',
        rankBy: 'Classer par',
        filter: 'Filtre {{name}}',
      },
      titleBar: {
        backTo: 'Retour à {{name}}',
        backToFormula: 'Retour à la formule',
        backToYourFormula: 'Retour à votre formule',
      },
      path: {
        flowName: '{{name}} :',
        folded: 'Les niveaux intermédiaires',
        showFolded: 'Afficher les niveaux intermédiaires',
      },
      errors: {
        saveFailed: "Impossible d'enregistrer la formule.",
        duplicateFailed: 'Impossible de dupliquer la formule.',
        nameTaken: 'Une formule nommée « {{name}} » existe déjà.',
      },
      placeholder: {
        measure: 'Commencez à saisir votre expression...',
        calculatedDimension: 'ex. : {{example}}',
      },
      loading: "Chargement de l'éditeur de formules",
      resizePreview: "Redimensionner l'aperçu des résultats",
    },
    formulaCard: {
      toolbar: {
        title: 'Formule',
        undo: 'Annuler (Ctrl+Z)',
        redo: 'Refaire (Ctrl+Y)',
        format: 'Mettre en forme la formule',
      },
      status: {
        valid: 'Valide',
        empty: 'Formule vide',
        errorCount_one: '{{count}} erreur',
        errorCount_few: '{{count}} erreurs',
        errorCount_many: '{{count}} erreurs',
        errorCount_other: '{{count}} erreurs',
        errorWithMore_one: '{{message}} (+{{count}} autre)',
        errorWithMore_few: '{{message}} (+{{count}} autres)',
        errorWithMore_many: '{{message}} (+{{count}} autres)',
        errorWithMore_other: '{{message}} (+{{count}} autres)',
        invalidFormula: 'Formule non valide.',
      },
    },
    catalog: {
      tabs: {
        functions: 'Fonctions',
        columns: 'Colonnes',
        sharedFormulas: 'Formules partagées',
        sharedFormulasCompact: 'Formules',
      },
      functions: {
        search: 'Rechercher des fonctions',
        noMatch: 'Aucune fonction ne correspond à <query></query>',
        noMatchHint: 'La recherche porte sur le nom de la fonction, son mot-clé et son groupe.',
      },
      columns: {
        search: 'Rechercher des colonnes',
        noMatch: 'Aucune colonne trouvée',
        aggregationsFor: 'Agrégations pour {{table}} {{column}}',
      },
      shared: {
        search: 'Rechercher des formules partagées',
        none: 'Aucune formule partagée pour le moment.',
        noMatch: 'Aucune formule partagée ne correspond à <query></query>',
        editing: 'En modification',
        manageFormula: 'Gérer {{name}}',
      },
    },
    functionCard: {
      previousForm: 'Syntaxe précédente',
      nextForm: 'Syntaxe suivante',
      formOf: '{{current}} sur {{total}}',
      example: 'Exemple',
    },
    preview: {
      title: 'Aperçu des résultats',
      placeholder: 'Saisissez une formule pour voir son résultat',
      queryError: "Impossible d'exécuter la formule (vérifiez la connexion aux données)",
      queryErrorReason: "Impossible d'exécuter la formule : {{reason}}",
      noValues: 'La formule ne renvoie aucune valeur',
      valueCount_one: '{{count}} valeur',
      valueCount_few: '{{count}} valeurs',
      valueCount_many: '{{count}} valeurs',
      valueCount_other: '{{count}} valeurs',
      pageRange: '{{from}}–{{to}}',
      pageRangeOf: '{{from}}–{{to}} sur {{total}}',
      previousPage: 'Page précédente',
      nextPage: 'Page suivante',
    },
    ai: {
      prompt: {
        label: "Décrivez la formule que l'IA doit générer",
        placeholder: 'Décrivez ce que vous voulez calculer…',
        generate: 'Générer',
        generating: 'Génération en cours…',
        generatingFrom: 'Génération à partir de « {{prompt}} »…',
        stop: 'Arrêter',
      },
      suggestion: {
        title: 'Suggestion IA',
        notInserted: 'Pas encore insérée · lecture seule',
        accept: 'Accepter',
        reject: 'Rejeter',
        rejectHint: "Rejeter — restaurer la formule d'avant l'invite",
      },
      explain: {
        button: 'Expliquer',
        hint: 'Expliquer la formule actuelle',
        hintEmpty: "Écrivez d'abord une formule à expliquer",
        title: 'Comment fonctionne cette formule',
        busy: 'Explication en cours…',
        close: "Fermer l'explication",
      },
      errors: {
        requestFailed: "La requête à l'IA a échoué.",
        notConnected: 'Non connecté à une instance Sisense.',
        quotaExhausted: "Le quota d'utilisation de l'IA pour cette instance est épuisé.",
        serviceStatus: "Le service d'IA a renvoyé le statut « {{status}} ».",
        emptyResponse: "Le service d'IA a renvoyé une réponse vide.",
      },
    },
    engine: {
      completions: 'Suggestions',
      selectionDeleted: 'Sélection supprimée',
    },
    token: {
      name: {
        label: 'Renommer ce jeton',
        hint: 'Le nom sous lequel ce jeton apparaît. Ce à quoi il fait référence ne change jamais.',
      },
      rename: 'Renommer',
      detach: 'Détacher',
      table: 'Table',
      column: 'Colonne',
      aggregation: {
        label: 'Agrégation',
        hint: 'La façon dont ce jeton lit la colonne. La modifier ne change pas la formule.',
      },
      filter: {
        label: 'Filtre',
        add: 'Ajouter un filtre',
        edit: 'Modifier le filtre',
        remove: 'Supprimer le filtre',
      },
    },
    columns: {
      ungroupedTable: 'Colonnes',
      aggregationGroup: {
        continuous: 'Continu',
        aggregated: 'Agrégé',
      },
      aggregation: {
        allItems: 'Tous les éléments',
        sum: 'Somme',
        countAll: 'Compter tout',
        countUnique: 'Compter les valeurs uniques',
        min: 'Min',
        max: 'Max',
        average: 'Moyenne',
        median: 'Médiane',
        variance: 'Variance',
        standardDeviation: 'Écart type',
        years: 'Années',
        quarters: 'Trimestres',
        months: 'Mois',
        weeks: 'Semaines',
        days: 'Jours',
        countOfYears: "Nb d'années",
        countOfQuarters: 'Nb de trimestres',
        countOfMonths: 'Nb de mois',
        countOfWeeks: 'Nb de semaines',
        countOfDays: 'Nb de jours',
        time: 'Heure',
        everyMinute: 'Chaque minute',
        roundTo15Min: 'Arrondir à 15 min',
        roundTo30Min: 'Arrondir à 30 min',
        hours: 'Heures',
      },
    },
    filter: {
      scope:
        "Filtre uniquement les données lues par <name>{{name}}</name> dans cette formule ; le reste de la formule n'est pas filtré.",
      waitingForRanking: 'Pour appliquer, choisissez selon quoi classer {{name}}.',
      appliesToTokenOnly: "S'applique uniquement à ce jeton",
      rankedBy: {
        editFormula: 'Modifier la formule de classement',
        byFormula:
          'Classe {{name}} selon la formule ci-dessus — un champ que vous choisissez la remplace',
        byField:
          'Classe {{name}} selon le champ choisi — Plus… pour une autre agrégation, fx pour une formule',
      },
    },
    validation: {
      unclosedBracket: 'Crochet non fermé',
      unmatchedBracket: '« ] » sans correspondance',
      unmatchedParenthesis: '« ) » sans correspondance',
      unclosedParenthesis: 'Parenthèse non fermée',
      unknownFunction: 'Fonction inconnue « {{name}} »',
      notInMeasure: "{{name}} n'est pas disponible dans une mesure",
      notInCalculatedDimension: "{{name}} n'est pas disponible dans une dimension calculée",
      unknownColumn: 'Colonne inconnue [{{name}}]',
      bareColumn: '{{name}} est une colonne. Écrivez-la sous la forme [{{name}}].',
    },
    sharedFormulas: {
      fields: {
        name: 'Nom',
        formula: 'Formule',
        description: 'Description',
        aiContext: 'Contexte IA',
        optional: '(facultatif)',
      },
      save: {
        namePlaceholder: 'ex. : Croissance annuelle du CA',
        descriptionPlaceholder: "Décrivez ce que calcule cette formule et quand l'utiliser…",
        aiContextPlaceholder:
          "Indiquez aux fonctionnalités d'IA ce que signifie cette formule, ses limites et quand la privilégier…",
        nameRequired: 'Le nom est obligatoire.',
        nameTooShort_one: 'Utilisez au moins {{count}} caractère.',
        nameTooShort_few: 'Utilisez au moins {{count}} caractères.',
        nameTooShort_many: 'Utilisez au moins {{count}} caractères.',
        nameTooShort_other: 'Utilisez au moins {{count}} caractères.',
        nameTooLong_one: 'Utilisez au plus {{count}} caractère.',
        nameTooLong_few: 'Utilisez au plus {{count}} caractères.',
        nameTooLong_many: 'Utilisez au plus {{count}} caractères.',
        nameTooLong_other: 'Utilisez au plus {{count}} caractères.',
        nameTaken: 'Une formule nommée « {{name}} » existe déjà dans {{dataSource}}.',
        charactersLeft_one: '{{count}} caractère restant',
        charactersLeft_few: '{{count}} caractères restants',
        charactersLeft_many: '{{count}} caractères restants',
        charactersLeft_other: '{{count}} caractères restants',
        charactersOver_one: '{{count}} caractère de trop',
        charactersOver_few: '{{count}} caractères de trop',
        charactersOver_many: '{{count}} caractères de trop',
        charactersOver_other: '{{count}} caractères de trop',
      },
      setup: {
        type: 'Type',
        measure: 'Mesure',
        measureLine: 'Calculée sur de nombreuses lignes — un total, une moyenne, un décompte.',
        calculatedDimension: 'Dimension calculée',
        calculatedDimensionLine:
          'Calculée pour chaque ligne — une valeur selon laquelle regrouper ou filtrer.',
        example: 'Exemple',
        dataSource: 'Source de données',
        searchPlaceholder: 'Rechercher des sources de données',
        dataSources: 'Sources de données',
        loading: 'Chargement des sources de données',
        loadFailed: 'Impossible de charger les sources de données.',
        noDataSources:
          "Il n'existe aucune source de données sur laquelle vous pouvez créer une formule. Demandez à un administrateur de vous en partager une.",
        noMatch: 'Aucune source de données ne correspond à « {{query}} ».',
        live: 'Live',
      },
      manage: {
        label: 'Gérer {{name}}',
        editFormula: 'Modifier la formule partagée',
        details: 'Détails',
        editDetails: 'Modifier les détails',
        deleteFormula: 'Supprimer la formule',
        duplicating: 'Duplication…',
      },
      modified: {
        on: 'Modifiée le {{date}}',
      },
      usedIn: {
        title: 'Utilisée dans',
        titleWithTotal: 'Utilisée dans ({{total}})',
        dashboard: 'Tableau de bord',
        widget: 'Widget',
        sharedFormula: 'Formule partagée',
        alert: 'Alerte',
        open: 'Ouvrir {{name}} dans un nouvel onglet',
        loading: 'Chargement des références',
        loadFailed: 'Impossible de charger les éléments qui font référence à cette formule.',
        notUsed: 'Pas encore utilisée.',
        alerts: 'Alertes',
        hiddenFormulas_one: '{{count}} autre sans accès',
        hiddenFormulas_few: '{{count}} autres sans accès',
        hiddenFormulas_many: '{{count}} autres sans accès',
        hiddenFormulas_other: '{{count}} autres sans accès',
        hiddenDashboards_one: '{{count}} autre tableau de bord sans accès',
        hiddenDashboards_few: '{{count}} autres tableaux de bord sans accès',
        hiddenDashboards_many: '{{count}} autres tableaux de bord sans accès',
        hiddenDashboards_other: '{{count}} autres tableaux de bord sans accès',
        hiddenAlerts_one: '{{count}} autre alerte sans accès',
        hiddenAlerts_few: '{{count}} autres alertes sans accès',
        hiddenAlerts_many: '{{count}} autres alertes sans accès',
        hiddenAlerts_other: '{{count}} autres alertes sans accès',
      },
      delete: {
        title: 'Supprimer la formule partagée',
        checking: 'Vérification des utilisations…',
        body: 'La formule <name></name> sera supprimée de la bibliothèque. Cette action est irréversible.',
        notUsed:
          "Elle n'est utilisée par aucun tableau de bord, widget, alerte ou autre formule partagée.",
        usageUnknown:
          "Impossible de vérifier où elle est utilisée. Tout élément qui l'utilise conservera une copie de la définition actuelle.",
        deleting: 'Suppression…',
        failed: 'Impossible de supprimer la formule. Réessayez.',
      },
      duplicate: {
        copyName: 'Copie de {{name}}',
        copyNameNumbered: 'Copie de {{name}} ({{number}})',
      },
      off: {
        message:
          'Les formules partagées sont désactivées. Demandez à votre administrateur Sisense de les activer.',
      },
      errors: {
        noConnection:
          'Les formules partagées nécessitent une connexion à une instance Sisense et une source de données.',
        turnedOff: 'Les formules partagées sont désactivées sur cette instance Sisense.',
      },
    },
    usage: {
      dashboards_one: '{{count}} tableau de bord',
      dashboards_few: '{{count}} tableaux de bord',
      dashboards_many: '{{count}} tableaux de bord',
      dashboards_other: '{{count}} tableaux de bord',
      widgets_one: '{{count}} widget',
      widgets_few: '{{count}} widgets',
      widgets_many: '{{count}} widgets',
      widgets_other: '{{count}} widgets',
      formulas_one: '{{count}} autre formule partagée',
      formulas_few: '{{count}} autres formules partagées',
      formulas_many: '{{count}} autres formules partagées',
      formulas_other: '{{count}} autres formules partagées',
      alerts_one: '{{count}} alerte',
      alerts_few: '{{count}} alertes',
      alerts_many: '{{count}} alertes',
      alerts_other: '{{count}} alertes',
      listNext: '{{list}}, {{item}}',
      listLast: '{{list}} et {{item}}',
      usedInKeepsCopy:
        "Elle est utilisée dans {{groups}}. Chacun d'eux conservera une copie de la définition actuelle et ne recevra plus les mises à jour de cette formule.",
      reach_one: "Les modifications s'appliquent à {{count}} élément qui l'utilise",
      reach_few: "Les modifications s'appliquent aux {{count}} éléments qui l'utilisent",
      reach_many: "Les modifications s'appliquent aux {{count}} éléments qui l'utilisent",
      reach_other: "Les modifications s'appliquent aux {{count}} éléments qui l'utilisent",
      reachUnknown: "Les modifications s'appliquent partout où elle est utilisée",
    },
  },
};

export default [
  {
    language: 'fr-FR',
    namespace: SDK_UI_NAMESPACE,
    resources: translation,
  },
];
