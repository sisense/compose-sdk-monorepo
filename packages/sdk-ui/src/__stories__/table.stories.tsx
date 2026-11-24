import { Table } from '../domains/visualizations/components/table/table';
import type { TableStyleOptions } from '../types';

export default {
  title: 'Table/Table',
  component: Table,
  argTypes: {},
};

const col1 = { name: 'AgeRange', type: 'string' };
const col2 = { name: 'Cost', type: 'number' };
const col3 = { name: 'Links', type: 'string' };
const col4 = { name: 'Lorem', type: 'string' };

const lorem =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';

const dataSet = {
  columns: [col1, col2, col3, col4],
  rows: [
    ['0-18', 1000, '<a href="https://www.google.com/" target="_blank">GOOGLE</a>', lorem],
    ['19-28', 19.123, '<a href="https://www.sisense.com/" target="_blank">Sisense</a>', lorem],
    ['29-35', 125, '<a href="https://www.google.com/" target="_blank">GOOGLE</a>', lorem],
  ],
};

const dataOptions = {
  columns: [
    { name: 'AgeRange', type: 'string' },
    { name: 'Cost', type: 'number' },
  ],
};

const styleOptions: TableStyleOptions = {
  header: { color: { enabled: true } },
  rows: { alternatingColor: { enabled: true } },
  columns: { alternatingColor: { enabled: false } },
};

export const Default = () => (
  <Table dataSet={dataSet} dataOptions={dataOptions} styleOptions={styleOptions} />
);

export const WithCustomColoring = () => (
  <Table
    dataSet={dataSet}
    dataOptions={dataOptions}
    styleOptions={{
      header: {
        color: {
          enabled: true,
          textColor: 'red',
          backgroundColor: 'blue',
        },
      },
      rows: {
        alternatingColor: {
          enabled: true,
          textColor: 'green',
          backgroundColor: 'yellow',
        },
      },
      columns: {
        alternatingColor: {
          enabled: true,
          textColor: 'purple',
          backgroundColor: 'orange',
        },
      },
    }}
  />
);

export const WithAutoWidth = () => (
  <Table
    dataSet={dataSet}
    dataOptions={dataOptions}
    styleOptions={{
      columns: {
        width: 'auto',
      },
    }}
  />
);

export const WithEmptyRows = () => (
  <Table dataSet={{ ...dataSet, rows: [] }} dataOptions={dataOptions} styleOptions={styleOptions} />
);

export const WithHtmlLinks = () => (
  <Table
    dataSet={dataSet}
    dataOptions={{ columns: [{ column: col3, isHtml: true }] }}
    styleOptions={styleOptions}
  />
);

export const WithCroppedTextInTooltip = () => (
  <Table dataSet={dataSet} dataOptions={{ columns: [col4] }} />
);

const longHeadersDataOptions = {
  columns: [
    { column: col1, name: 'Age range of the customers who placed the order' },
    { column: col2, name: 'Total cost of the order, including shipping and taxes' },
    { column: col4, name: 'Free-text comment the customer left on the order' },
  ],
};

export const WithoutWordWrap = () => (
  <Table
    dataSet={dataSet}
    dataOptions={longHeadersDataOptions}
    styleOptions={{ ...styleOptions, width: 600, height: 300 }}
  />
);

export const WithWordWrap = () => (
  <Table
    dataSet={dataSet}
    dataOptions={longHeadersDataOptions}
    styleOptions={{
      ...styleOptions,
      width: 600,
      height: 500,
      header: { ...styleOptions.header, wordWrap: true },
      rows: { ...styleOptions.rows, wordWrap: true },
    }}
  />
);

export const WithWordWrapAndAutoHeight = () => (
  <Table
    dataSet={dataSet}
    dataOptions={longHeadersDataOptions}
    styleOptions={{
      ...styleOptions,
      width: 600,
      isAutoHeight: true,
      header: { ...styleOptions.header, wordWrap: true },
      rows: { ...styleOptions.rows, wordWrap: true },
    }}
  />
);

const BordersExample = ({ borders }: { borders: TableStyleOptions['borders'] }) => (
  <Table
    dataSet={dataSet}
    dataOptions={dataOptions}
    styleOptions={{ ...styleOptions, borders, height: 200 }}
  />
);

export const WithAllBorders = () => (
  <BordersExample borders={{ outer: true, rows: true, columns: true }} />
);

export const WithInnerBordersOnly = () => <BordersExample borders={{ outer: false }} />;

export const WithRowBordersOnly = () => <BordersExample borders={{ columns: false }} />;

export const WithColumnBordersOnly = () => <BordersExample borders={{ rows: false }} />;

export const WithNoBorders = () => (
  <BordersExample borders={{ outer: false, rows: false, columns: false }} />
);
