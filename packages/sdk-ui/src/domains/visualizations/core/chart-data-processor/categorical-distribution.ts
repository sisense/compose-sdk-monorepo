/**
 * Name of an aggregation that can be computed over text values: the number of values, or the
 * number of distinct values.
 */
export type CategoricalStat = 'count' | 'countdistinct';

/**
 * Computes count-style aggregations over a list of text values, for columns that are neither
 * numeric nor datetime (see `getStat`, which answers `NaN` for any other aggregation name).
 */
export class CategoricalDistribution {
  data: string[];

  countDistinct: number | undefined;

  constructor(data: string[]) {
    this.data = data;
  }

  getStat(stat: string): number {
    switch (stat) {
      case 'count': {
        return this.getCount();
      }
      case 'countdistinct': {
        return this.getCountDistinct();
      }
    }
    return NaN;
  }

  getN() {
    return this.getCount();
  }

  getCount() {
    return this.data.length;
  }

  getCountDistinct() {
    return this.data.filter((value, index, self) => self.indexOf(value) === index).length;
  }
}
