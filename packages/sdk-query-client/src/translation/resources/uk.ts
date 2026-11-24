import type { TranslationDictionary } from './index.js';

export const translation: TranslationDictionary = {
  errors: {
    invalidAttribute:
      'Недійсний атрибут {{attributeName}}. Підказка: атрибути для запиту повинні бути витягнуті з моделі даних, створеної за допомогою CLI-інструменту.',
    noDimensionsOrMeasures:
      'Не знайдено ні вимірів, ні показників. Запит повинен мати щонайменше один вимір або показник.',
    invalidMeasure:
      'Недійсний показник "{{measureName}}". Підказка: показники для запиту можна створити за допомогою функцій "measureFactory".',
    invalidFilter:
      'Недійсний фільтр "{{filterName}}". Підказка: фільтри для запиту можна створити за допомогою функцій "filterFactory".',
    invalidHighlight:
      'Недійсне виділення "{{highlightName}}". Підказка: виділення для запиту можна створити за допомогою функцій "filterFactory".',
    invalidCountNegative: 'Недійсний count "{{count}}". Count повинен бути не від\'ємним.',
    invalidOffset: 'Недійсний offset "{{offset}}". Offset повинен бути не від\'ємним.',
    missingHttpClient: 'Для запиту потрібен httpClient, щоб працювати належним чином.',
    missingPostMethod: 'httpClient повинен мати метод "post".',
    noJaqlResponse: 'Відповіді, що містить jaql, від сервера не отримано',
    invalidCountRowsResponse: 'Від сервера отримано недійсну відповідь із кількістю рядків.',
    dataSourceNotFound:
      'Не вдалося отримати поля для джерела даних "{{dataSource}}". Переконайтесь що джерело існує і доступне.',
    calculatedDimensionParseNotSupported:
      'Підключене джерело даних не підтримує визначення типу даних формул обчислюваних вимірів.',
    calculatedDimensionFormulaInvalid: 'Недійсна формула обчислюваного виміру. {{message}}',
  },
};
