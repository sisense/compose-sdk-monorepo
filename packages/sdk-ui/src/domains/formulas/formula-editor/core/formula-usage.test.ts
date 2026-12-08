import { describe, expect, it } from 'vitest';

import { describeReach, describeReferences, normalizeUsage } from './formula-usage';

const fusionShape = {
  usedByDashboards: [{ dashboardTitle: 'Q3 revenue review', oid: 'd1' }],
  usedByWidgets: [
    { title: 'Revenue by brand', dashboardTitle: 'Q3 revenue review', dashboardOid: 'd1' },
    { title: 'AOV trend', dashboardTitle: 'Q3 revenue review', dashboardOid: 'd1' },
  ],
  usedByFormulas: ['Gross margin %'],
  usedByAlerts: [],
};

/** Verbatim response from a real instance (GET /api/v1/formulas/usage?oids=…). */
const realResponse = [
  {
    formulaId: '4da3461c-de70-48d6-aa03-500b1711ed69',
    usedByFormulas: [],
    usedByWidgets: [
      {
        title: 'Category Distribution Overview',
        oid: '6a9d866cdfbacb7a826ddc17',
        dashboardid: '6a9d8604dfbacb7a826ddbf9',
        dashboardTitle: 'Sample - Ecommerce',
      },
    ],
    usedByDashboards: [
      { dashboardid: '6a9d8604dfbacb7a826ddbf9', dashboardTitle: 'Sample - Ecommerce' },
    ],
    usedByAlerts: [],
  },
];

describe('normalizeUsage — real instance response', () => {
  const oid = '4da3461c-de70-48d6-aa03-500b1711ed69';

  it('reads the array-of-records shape the API actually returns', () => {
    const usage = normalizeUsage(realResponse, oid);

    expect(usage.unknown).toBe(false);
    // One widget on its dashboard: one place.
    expect(usage.total).toBe(1);
    expect(usage.groups.map((g) => g.key)).toEqual(['dashboards', 'widgets']);
  });

  it("links a widget to its DASHBOARD's id, not the widget's own oid", () => {
    const widgets = normalizeUsage(realResponse, oid).groups.find((g) => g.key === 'widgets');

    expect(widgets?.items[0]).toEqual({
      name: 'Category Distribution Overview',
      where: 'Sample - Ecommerce',
      dashboardOid: '6a9d8604dfbacb7a826ddbf9',
    });
  });

  it('picks this formula out of a multi-formula response by formulaId', () => {
    const other = { ...realResponse[0], formulaId: 'other', usedByWidgets: [] };
    const usage = normalizeUsage([other, realResponse[0]], oid);

    expect(usage.total).toBe(1);
  });

  it('describes the references', () => {
    const usage = normalizeUsage(realResponse, oid);

    expect(describeReferences(usage)).toBe(
      'It is used in 1 dashboard and 1 widget. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
  });

  it('falls back to the only entry when the response is untagged', () => {
    const untagged = [{ usedByWidgets: [{ title: 'W' }] }];

    expect(normalizeUsage(untagged, oid).total).toBe(1);
  });

  it('reports a known key that holds no list as unknown, never as unused', () => {
    expect(normalizeUsage([{ usedByWidgets: null }], oid).unknown).toBe(true);
  });

  it("never takes another formula's only entry as this one's", () => {
    const other = [{ formulaId: 'other', usedByWidgets: [] }];

    expect(normalizeUsage(other, oid).unknown).toBe(true);
  });

  it("does not name an untitled widget after its dashboard, which a row would read as the dashboard's", () => {
    const [record] = realResponse;
    const untitled = [{ ...record, usedByWidgets: [{ ...record.usedByWidgets[0], title: '' }] }];

    expect(normalizeUsage(untitled, oid).groups.find((g) => g.key === 'widgets')?.items).toEqual([
      { name: '', where: 'Sample - Ecommerce', dashboardOid: '6a9d8604dfbacb7a826ddbf9' },
    ]);
  });
});

describe('normalizeUsage', () => {
  it('groups the Fusion usedBy* shape and counts the places that hold the formula', () => {
    const usage = normalizeUsage(fusionShape);

    expect(usage.unknown).toBe(false);
    // Two widgets and a formula: the dashboard holds the widgets, so it is no place of its own.
    expect(usage.total).toBe(3);
    expect(usage.groups.map((g) => g.key)).toEqual(['dashboards', 'widgets', 'formulas']);
    // A dashboard's own oid is its id.
    expect(usage.groups[0].items).toEqual([{ name: 'Q3 revenue review', dashboardOid: 'd1' }]);
  });

  it('lists the kinds in the order the design does: dashboards, widgets, alerts, formulas', () => {
    const usage = normalizeUsage({
      usedByFormulas: ['Gross margin %'],
      usedByAlerts: [{ name: 'Revenue alert' }],
      usedByWidgets: [{ title: 'W', dashboardid: 'd1' }],
      usedByDashboards: [{ dashboardid: 'd1', dashboardTitle: 'Sales' }],
    });

    expect(usage.groups.map((g) => g.key)).toEqual(['dashboards', 'widgets', 'alerts', 'formulas']);
  });

  it('counts a dashboard through its widgets, and as a place of its own only when none is listed', () => {
    const usage = normalizeUsage({
      usedByDashboards: [
        { dashboardid: 'd1', dashboardTitle: 'Sales' },
        { dashboardid: 'd2', dashboardTitle: 'Ops' },
        { dashboardTitle: 'No id' },
      ],
      usedByWidgets: [
        { title: 'W1', dashboardid: 'd1' },
        { title: 'W2', dashboardid: 'd1' },
      ],
    });

    // W1, W2, then Ops and the dashboard with no id, which no widget of the list holds.
    expect(usage.total).toBe(4);
  });

  it('counts the shared formulas the viewer may not open, so a formula only they use never reads unused', () => {
    const usage = normalizeUsage(
      [{ formulaId: 'f1', usedByFormulas: [], usedByWidgets: [], hiddenFormulasCount: 2 }],
      'f1',
    );

    expect(usage).toMatchObject({ total: 2, hiddenFormulas: 2, unknown: false });
    expect(describeReferences(usage)).toBe(
      'It is used in 2 other shared formulas. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
    expect(describeReach(usage)).toBe('Changes apply to all 2 places that use it');
  });

  it('counts hidden formulas among the named ones, and reads no count from anything but a whole number', () => {
    const named = normalizeUsage({ usedByFormulas: ['Gross margin %'], hiddenFormulasCount: 1 });
    expect(describeReferences(named)).toMatch(/^It is used in 2 other shared formulas\./);

    for (const hiddenFormulasCount of [0, -1, 1.5, '3', null]) {
      const usage = normalizeUsage({ usedByFormulas: [], hiddenFormulasCount });
      expect(usage).toEqual({ total: 0, groups: [], unknown: false });
    }
  });

  it('counts the dashboards and widgets the viewer may not open among the places, never naming them', () => {
    const usage = normalizeUsage(
      [
        {
          formulaId: 'f1',
          usedByWidgets: [
            { title: 'Revenue', oid: 'w1', dashboardid: 'd1', dashboardTitle: 'Sales' },
          ],
          usedByDashboards: [{ dashboardid: 'd1', dashboardTitle: 'Sales' }],
          usedByFormulas: ['Margin %'],
          hiddenWidgetsCount: 3,
          hiddenDashboardsCount: 2,
        },
      ],
      'f1',
    );

    expect(usage).toMatchObject({
      total: 5,
      hiddenWidgets: 3,
      hiddenDashboards: 2,
      unknown: false,
    });
    expect(describeReferences(usage)).toBe(
      'It is used in 4 widgets, 3 dashboards and 1 other shared formula. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
    expect(describeReach(usage)).toBe('Changes apply to all 5 places that use it');
  });

  it('never reads a formula used only on dashboards the viewer may not open as unused', () => {
    const usage = normalizeUsage({
      usedByWidgets: [],
      usedByDashboards: [],
      hiddenWidgetsCount: 1,
      hiddenDashboardsCount: 1,
    });

    expect(usage.total).toBe(1);
    expect(describeReferences(usage)).toMatch(/^It is used in 1 dashboard and 1 widget\./);
    expect(describeReach(usage)).toBe('Changes apply to the 1 place that uses it');
  });

  it('counts the alerts of other owners among the places, never naming them', () => {
    const usage = normalizeUsage({
      usedByWidgets: [],
      usedByAlerts: [{ name: 'Revenue drop' }],
      hiddenAlertsCount: 2,
    });

    expect(usage).toMatchObject({ total: 3, hiddenAlerts: 2, unknown: false });
    expect(describeReferences(usage)).toMatch(/^It is used in 3 alerts\./);
    expect(describeReach(usage)).toBe('Changes apply to all 3 places that use it');
  });

  it('reads no hidden widget, dashboard or alert count from anything but a whole number', () => {
    for (const count of [0, -1, 1.5, '3', null]) {
      const usage = normalizeUsage({
        usedByWidgets: [],
        hiddenWidgetsCount: count,
        hiddenDashboardsCount: count,
        hiddenAlertsCount: count,
      });
      expect(usage).toEqual({ total: 0, groups: [], unknown: false });
    }
  });

  it('keeps the host dashboard for items with no address of their own', () => {
    const widgets = normalizeUsage(fusionShape).groups.find((g) => g.key === 'widgets');

    expect(widgets?.items[0]).toEqual({
      name: 'Revenue by brand',
      where: 'Q3 revenue review',
      dashboardOid: 'd1',
    });
  });

  it("keeps a widget's dashboard title even when it reads as the widget's own name", () => {
    const usage = normalizeUsage({
      usedByWidgets: [{ title: 'Sales', oid: 'w1', dashboardid: 'd9', dashboardTitle: 'Sales' }],
    });

    expect(usage.groups[0].items).toEqual([{ name: 'Sales', where: 'Sales', dashboardOid: 'd9' }]);
  });

  it('accepts bare strings as names', () => {
    const formulas = normalizeUsage(fusionShape).groups.find((g) => g.key === 'formulas');

    expect(formulas?.items).toEqual([{ name: 'Gross margin %' }]);
  });

  it('unwraps a response keyed by formula id', () => {
    const usage = normalizeUsage({ abc: fusionShape }, 'abc');

    expect(usage.total).toBe(3);
  });

  it('reports a recognized-but-empty response as known and unused', () => {
    const usage = normalizeUsage({ usedByDashboards: [], usedByWidgets: [] });

    expect(usage).toMatchObject({ total: 0, unknown: false });
  });

  it('reports an unrecognized or failed response as UNKNOWN, never as unused', () => {
    for (const raw of [null, undefined, 'nope', 42, { somethingElse: true }]) {
      const usage = normalizeUsage(raw);
      // The safety property: usage that could not be read never reads as unused.
      expect(usage).toMatchObject({ total: 0, unknown: true });
    }
  });

  it('counts an entry with no usable name, so its formula does not look unused', () => {
    const usage = normalizeUsage({
      usedByWidgets: [{ nothing: 1 }, '', { dashboardid: 'd1', dashboardTitle: 'Sales' }],
    });

    // A list reads a missing name as "(No title)"; the dashboard stays the widget's host, not its name.
    expect(usage.groups[0].items).toEqual([
      { name: '' },
      { name: '' },
      { name: '', where: 'Sales', dashboardOid: 'd1' },
    ]);
    expect(usage.total).toBe(3);
    expect(normalizeUsage({ usedByWidgets: [{ oid: 'w1' }] }).total).toBe(1);
  });
});

describe('describeReferences', () => {
  it('lists the groups largest-first, in prose', () => {
    expect(describeReferences(normalizeUsage(fusionShape))).toBe(
      'It is used in 2 widgets, 1 dashboard and 1 other shared formula. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
  });

  it('is empty when nothing references the formula', () => {
    expect(describeReferences(normalizeUsage({ usedByWidgets: [] }))).toBe('');
  });
});

describe('describeReach', () => {
  it('counts every place an edit reaches, a dashboard through its widgets', () => {
    expect(describeReach(normalizeUsage(fusionShape))).toBe(
      'Changes apply to all 3 places that use it',
    );
  });

  it('reads one place in the singular', () => {
    expect(describeReach(normalizeUsage({ usedByWidgets: [{ title: 'Revenue by brand' }] }))).toBe(
      'Changes apply to the 1 place that uses it',
    );
  });

  it('reaches everywhere it is used when the usage is unknown', () => {
    expect(describeReach(normalizeUsage(null))).toBe('Changes apply everywhere it is used');
  });

  it('says nothing when nothing uses the formula', () => {
    expect(describeReach(normalizeUsage({ usedByWidgets: [] }))).toBe('');
  });
});
