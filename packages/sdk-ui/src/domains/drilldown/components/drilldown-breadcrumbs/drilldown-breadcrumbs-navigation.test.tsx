import { createAttribute } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';

import { DrilldownBreadcrumbsNavigation } from './drilldown-breadcrumbs-navigation.js';

const ageRange = createAttribute({
  name: 'Age Range',
  type: 'text-attribute',
  expression: '[Commerce.Age Range]',
});

const gender = createAttribute({
  name: 'Gender',
  type: 'text-attribute',
  expression: '[Commerce.Gender]',
});

// jsdom lays nothing out: the list's sizes are set by hand for each case
const listLayout = { clientWidth: 0, scrollWidth: 0, scrollLeft: 0 };

const stubListLayout = () => {
  (['clientWidth', 'scrollWidth', 'scrollLeft'] as const).forEach((property) => {
    vi.spyOn(HTMLOListElement.prototype, property, 'get').mockImplementation(
      () => listLayout[property],
    );
  });
};

const breadcrumbs = (
  <ol>
    <li>crumb</li>
  </ol>
);

const prevButton = () => screen.queryByLabelText('prev-item');
const nextButton = () => screen.queryByLabelText('next-item');

describe('DrilldownBreadcrumbsNavigation', () => {
  beforeEach(() => {
    Object.assign(listLayout, { clientWidth: 0, scrollWidth: 0, scrollLeft: 0 });
    stubListLayout();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the next button for a list that overflows to the right', () => {
    Object.assign(listLayout, { clientWidth: 200, scrollWidth: 500, scrollLeft: 0 });

    render(
      <DrilldownBreadcrumbsNavigation currentDimension={ageRange}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    expect(nextButton()).toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
  });

  it('shows no buttons for a list that fits', () => {
    Object.assign(listLayout, { clientWidth: 500, scrollWidth: 500, scrollLeft: 0 });

    render(
      <DrilldownBreadcrumbsNavigation currentDimension={ageRange}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    expect(nextButton()).not.toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
  });

  it('measures the list again when the drilldown dimension changes', () => {
    Object.assign(listLayout, { clientWidth: 500, scrollWidth: 500, scrollLeft: 0 });
    const { rerender } = render(
      <DrilldownBreadcrumbsNavigation currentDimension={ageRange}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    Object.assign(listLayout, { clientWidth: 200, scrollWidth: 500, scrollLeft: 100 });
    rerender(
      <DrilldownBreadcrumbsNavigation currentDimension={gender}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    expect(nextButton()).toBeInTheDocument();
    expect(prevButton()).toBeInTheDocument();
  });

  it('does not measure the list again while the drilldown dimension stays the same', () => {
    Object.assign(listLayout, { clientWidth: 500, scrollWidth: 500, scrollLeft: 0 });
    const { rerender } = render(
      <DrilldownBreadcrumbsNavigation currentDimension={ageRange}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    Object.assign(listLayout, { clientWidth: 200, scrollWidth: 500, scrollLeft: 100 });
    rerender(
      <DrilldownBreadcrumbsNavigation currentDimension={ageRange}>
        {breadcrumbs}
      </DrilldownBreadcrumbsNavigation>,
    );

    expect(nextButton()).not.toBeInTheDocument();
    expect(prevButton()).not.toBeInTheDocument();
  });
});
