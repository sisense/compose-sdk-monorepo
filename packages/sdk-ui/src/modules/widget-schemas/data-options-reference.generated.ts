/* eslint-disable */
/**
 * What each built-in widget type's data options type holds: every key, the items it takes,
 * whether it holds one item or a list, and the values of a key that is a union of literals.
 *
 * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.
 */
import type { DataOptionsReference } from './data-options-reference-types';

/** The data options keys of every built-in widget type that has them. */
export const DATA_OPTIONS_REFERENCE: DataOptionsReference = {
  "line": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "area": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "bar": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "column": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "polar": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "streamgraph": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "pie": [
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "funnel": [
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "treemap": [
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "sunburst": [
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "sankey": [
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": false,
      "optional": false
    }
  ],
  "scatter": [
    {
      "key": "breakByColor",
      "kind": "either",
      "list": false,
      "optional": true
    },
    {
      "key": "breakByPoint",
      "kind": "dimension",
      "list": false,
      "optional": true
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "size",
      "kind": "measure",
      "list": false,
      "optional": true
    },
    {
      "key": "x",
      "kind": "either",
      "list": false,
      "optional": true
    },
    {
      "key": "y",
      "kind": "either",
      "list": false,
      "optional": true
    }
  ],
  "indicator": [
    {
      "key": "max",
      "kind": "measure",
      "list": true,
      "optional": true
    },
    {
      "key": "min",
      "kind": "measure",
      "list": true,
      "optional": true
    },
    {
      "key": "secondary",
      "kind": "measure",
      "list": true,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": true
    }
  ],
  "kpi": [
    {
      "key": "category",
      "kind": "dimension",
      "list": false,
      "optional": true
    },
    {
      "key": "comparison",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": false,
      "optional": false
    },
    {
      "key": "valueMode",
      "kind": "other",
      "list": false,
      "optional": true,
      "values": [
        "last",
        "total"
      ]
    }
  ],
  "boxplot": [
    {
      "key": "boxType",
      "kind": "other",
      "list": false,
      "optional": false,
      "values": [
        "iqr",
        "extremums",
        "standardDeviation"
      ]
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "outliers",
      "kind": "dimension",
      "list": true,
      "optional": true
    },
    {
      "key": "outliersEnabled",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "valueTitle",
      "kind": "other",
      "list": false,
      "optional": true
    }
  ],
  "scattermap": [
    {
      "key": "colorBy",
      "kind": "measure",
      "list": false,
      "optional": true
    },
    {
      "key": "details",
      "kind": "either",
      "list": false,
      "optional": true
    },
    {
      "key": "geo",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "size",
      "kind": "measure",
      "list": false,
      "optional": true
    }
  ],
  "areamap": [
    {
      "key": "color",
      "kind": "measure",
      "list": true,
      "optional": true
    },
    {
      "key": "geo",
      "kind": "dimension",
      "list": true,
      "optional": false
    }
  ],
  "calendar-heatmap": [
    {
      "key": "date",
      "kind": "dimension",
      "list": false,
      "optional": false
    },
    {
      "key": "value",
      "kind": "measure",
      "list": false,
      "optional": false
    }
  ],
  "arearange": [
    {
      "key": "breakBy",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "category",
      "kind": "dimension",
      "list": true,
      "optional": false
    },
    {
      "key": "seriesToColorMap",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "value",
      "kind": "measure",
      "list": true,
      "optional": false
    }
  ],
  "table": [
    {
      "key": "columns",
      "kind": "either",
      "list": true,
      "optional": false
    }
  ],
  "pivot": [
    {
      "key": "columns",
      "kind": "dimension",
      "list": true,
      "optional": true
    },
    {
      "key": "grandTotals",
      "kind": "other",
      "list": false,
      "optional": true
    },
    {
      "key": "rows",
      "kind": "dimension",
      "list": true,
      "optional": true
    },
    {
      "key": "values",
      "kind": "measure",
      "list": true,
      "optional": true
    }
  ]
};
