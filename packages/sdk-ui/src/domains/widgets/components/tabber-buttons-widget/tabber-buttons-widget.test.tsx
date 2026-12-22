import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';

import { defined } from '@/__test-helpers__/defined';
import type { TabberButtonsWidgetProps } from '@/props';

import { TabberButtonsWidget, tabsIntervalToCss, tabsSizeToCss } from './tabber-buttons-widget.js';
import type { TabberButtonsWidgetCustomOptions, TabberButtonsWidgetStyleOptions } from './types.js';

vi.mock('@/infra/decorators/component-decorators/as-sisense-component', () => ({
  asSisenseComponent: () => (Component: unknown) => Component,
}));

const baseTabsConfig: TabberButtonsWidgetCustomOptions = {
  tabNames: ['Tab One', 'Tab Two', 'Tab Three'],
};

const baseStyleOptions: TabberButtonsWidgetStyleOptions = {
  showSeparators: true,
  showDescription: false,
  selectedColor: '#FFCB05',
  unselectedColor: '#9EA2AB',
  descriptionColor: '#9EA2AB',
  tabsSize: 'medium',
  tabsInterval: 'medium',
  tabsAlignment: 'center',
  tabCornerRadius: 'none',
};

const baseProps: TabberButtonsWidgetProps = {
  id: 'tabber1',
  widgetType: 'custom',
  dataOptions: {},
  customWidgetType: 'tabber-buttons',
  styleOptions: baseStyleOptions,
  customOptions: { ...baseTabsConfig, activeTab: 0 },
};

describe('TabberButtonsWidget Component Comprehensive Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all tab items with correct text and no description by default', () => {
    render(<TabberButtonsWidget {...baseProps} />);
    // Check that all tab titles are rendered
    expect(screen.getByText('Tab One')).toBeInTheDocument();
    expect(screen.getByText('Tab Two')).toBeInTheDocument();
    expect(screen.getByText('Tab Three')).toBeInTheDocument();
  });

  it('renders description when showDescription is true and description is in styleOptions', () => {
    const descriptionText = 'This is a tab description';
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      showDescription: true,
      description: descriptionText,
    };
    render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    expect(screen.getByText(descriptionText)).toBeInTheDocument();
  });

  it('calls onTabSelected with the correct index when a tab is clicked', () => {
    const onTabSelectedMock = vi.fn();
    const propsWithCallback: TabberButtonsWidgetProps = {
      ...baseProps,
      customOptions: {
        ...baseProps.customOptions,
        onTabSelected: onTabSelectedMock,
      },
    };
    render(<TabberButtonsWidget {...propsWithCallback} />);
    const tabTwo = screen.getByText('Tab Two');
    fireEvent.click(tabTwo);
    expect(onTabSelectedMock).toHaveBeenCalledWith(1);
  });

  it('does not render separators when showSeparators is false', () => {
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      showSeparators: false,
    };
    const { container } = render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    // Separator is a styled div with a right border. Verify no element has such a border.
    const divs = Array.from(container.querySelectorAll('div'));
    const hasSeparator = divs.some((div) => {
      return div.attributes.getNamedItem('data-testid')?.value === 'tabber-separator';
    });
    expect(hasSeparator).toBe(false);
  });

  it('applies custom colors and background styles for active and inactive tabs', () => {
    // Define custom style options:
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      // Active tab should have red text and pink background.
      selectedColor: 'red', // red → rgb(255, 0, 0)
      selectedBackgroundColor: 'pink', // pink → rgb(255, 192, 203)
      // Inactive tab should have blue text and lightblue background.
      unselectedColor: 'blue', // blue → rgb(0, 0, 255)
      unselectedBackgroundColor: 'lightblue', // lightblue → rgb(173, 216, 230)
      tabCornerRadius: 'small', // small maps to 5px border-radius
    };

    const customTabsConfig = {
      ...baseTabsConfig,
      activeTab: 1,
    };

    const styleWithDesc: TabberButtonsWidgetStyleOptions = {
      ...customStyle,
      description: 'desc',
    };
    render(
      <TabberButtonsWidget
        {...baseProps}
        styleOptions={styleWithDesc}
        customOptions={customTabsConfig}
      />,
    );
    const activeTabElement = screen.getByText('Tab Two').parentElement;
    const inactiveTabElement = screen.getByText('Tab One').parentElement;

    // Use getComputedStyle to obtain the CSS properties.
    const activeStyles = window.getComputedStyle(defined(activeTabElement, 'active tab element'));
    const inactiveStyles = window.getComputedStyle(
      defined(inactiveTabElement, 'inactive tab element'),
    );

    // Assert active tab styles:
    expect(activeStyles.color).toBe('rgb(255, 0, 0)'); // red
    expect(activeStyles.backgroundColor).toBe('rgb(255, 192, 203)'); // pink
    expect(activeStyles.borderRadius).toBe('5px');

    // Assert inactive tab styles:
    expect(inactiveStyles.color).toBe('rgb(0, 0, 255)'); // blue
    expect(inactiveStyles.backgroundColor).toBe('rgb(173, 216, 230)');
  });

  it('renders transparent backgrounds when background colors are not provided', () => {
    // When background colors are not provided, both tabs should have transparent backgrounds
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      // No selectedBackgroundColor or unselectedBackgroundColor provided
    };

    // Active tab is index 0 (Tab One) in this case.
    render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    const activeTabElement = screen.getByText('Tab One').parentElement;
    const inactiveTabElement = screen.getByText('Tab Two').parentElement;
    const activeStyles = window.getComputedStyle(defined(activeTabElement, 'active tab element'));
    const inactiveStyles = window.getComputedStyle(
      defined(inactiveTabElement, 'inactive tab element'),
    );

    // Expect both backgrounds to be transparent.
    // Depending on the browser/JSDOM, transparent can appear as 'rgba(0, 0, 0, 0)'.
    expect(activeStyles.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(inactiveStyles.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('applies unselectedBackgroundColor only to unselected tabs when selectedBackgroundColor is not specified', () => {
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      unselectedBackgroundColor: 'lightblue', // lightblue → rgb(173, 216, 230)
      // No selectedBackgroundColor provided
    };

    render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    const activeTabElement = screen.getByText('Tab One').parentElement;
    const inactiveTabElement = screen.getByText('Tab Two').parentElement;
    const activeStyles = window.getComputedStyle(defined(activeTabElement, 'active tab element'));
    const inactiveStyles = window.getComputedStyle(
      defined(inactiveTabElement, 'inactive tab element'),
    );

    // Active tab should be transparent since selectedBackgroundColor is not provided
    expect(activeStyles.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    // Inactive tab should have lightblue background
    expect(inactiveStyles.backgroundColor).toBe('rgb(173, 216, 230)');
  });

  it('applies custom descriptionColor to the description text', () => {
    const descriptionText = 'Custom description';
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      showDescription: true,
      descriptionColor: 'purple',
      description: descriptionText,
    };
    render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    const descriptionElement = screen.getByText(descriptionText);
    const descriptionStyles = window.getComputedStyle(descriptionElement);
    // 'purple' usually computes to 'rgb(128, 0, 128)'
    expect(descriptionStyles.color).toBe('rgb(128, 0, 128)');
  });

  it('applies correct text alignment based on tabsAlignment', () => {
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      tabsAlignment: 'right',
    };
    const { container } = render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    // The List container is the first child inside the ContentWrapper.
    const contentWrapper = container.firstChild;
    const listElement = contentWrapper?.firstChild as HTMLElement;
    const listStyles = window.getComputedStyle(listElement);
    expect(listStyles.textAlign).toBe('right');
  });

  it('applies correct padding based on tabsInterval', () => {
    // For small: expect padding "0px 6px"
    // For medium: expect padding "0px 12px"
    // For large: expect padding "0px 24px"
    const intervals: { interval: 'small' | 'medium' | 'large'; expectedPadding: string }[] = [
      { interval: 'small', expectedPadding: '0px 6px' },
      { interval: 'medium', expectedPadding: '0px 12px' },
      { interval: 'large', expectedPadding: '0px 24px' },
    ];
    intervals.forEach(({ interval, expectedPadding }) => {
      const customStyle: TabberButtonsWidgetStyleOptions = {
        ...baseStyleOptions,
        tabsInterval: interval,
      };
      const { container, unmount } = render(
        <TabberButtonsWidget {...baseProps} styleOptions={customStyle} />,
      );
      const contentWrapper = container.firstChild;
      const listElement = contentWrapper?.firstChild as HTMLElement;
      const listStyles = window.getComputedStyle(listElement);
      expect(listStyles.padding).toBe(expectedPadding);
      unmount();
    });
  });

  it('applies different font-size based on tabsSize', () => {
    // We test that different tabsSize values yield different computed font-size values.
    const sizes: { size: 'small' | 'medium' | 'large' }[] = [
      { size: 'small' },
      { size: 'medium' },
      { size: 'large' },
    ];
    const fontSizes: Record<string, string> = {};
    sizes.forEach(({ size }) => {
      const customStyle: TabberButtonsWidgetStyleOptions = {
        ...baseStyleOptions,
        tabsSize: size,
      };
      const { container, unmount } = render(
        <TabberButtonsWidget {...baseProps} styleOptions={customStyle} />,
      );
      const contentWrapper = container.firstChild;
      const listElement = contentWrapper?.firstChild as HTMLElement;
      const listStyles = window.getComputedStyle(listElement);
      fontSizes[size] = listStyles.fontSize;
      unmount();
    });
    // Assert that font sizes are distinct for each tabsSize value.
    expect(fontSizes.small).not.toBe(fontSizes.medium);
    expect(fontSizes.medium).not.toBe(fontSizes.large);
  });

  it('applies custom tabsInterval with number values', () => {
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      tabsInterval: 20,
    };
    const { container } = render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    const contentWrapper = container.firstChild;
    const listElement = contentWrapper?.firstChild as HTMLElement;
    const listStyles = window.getComputedStyle(listElement);
    expect(listStyles.padding).toBe('0px 20px');
  });

  it('applies custom tabsSize with number values', () => {
    const customStyle: TabberButtonsWidgetStyleOptions = {
      ...baseStyleOptions,
      tabsSize: 14,
    };
    const { container } = render(<TabberButtonsWidget {...baseProps} styleOptions={customStyle} />);
    const contentWrapper = container.firstChild;
    const listElement = contentWrapper?.firstChild as HTMLElement;
    const listStyles = window.getComputedStyle(listElement);
    expect(listStyles.fontSize).toBe('14px');
  });
});

describe('tabsIntervalToCss', () => {
  it('should convert string literals to CSS values', () => {
    expect(tabsIntervalToCss('small')).toBe('6px');
    expect(tabsIntervalToCss('medium')).toBe('12px');
    expect(tabsIntervalToCss('large')).toBe('24px');
  });

  it('should convert numbers to pixel values', () => {
    expect(tabsIntervalToCss(0)).toBe('0px');
    expect(tabsIntervalToCss(16)).toBe('16px');
    expect(tabsIntervalToCss(24)).toBe('24px');
    expect(tabsIntervalToCss(100)).toBe('100px');
  });

  it('should handle incorrect number values', () => {
    expect(tabsIntervalToCss(-5)).toBe('12px');
    expect(tabsIntervalToCss(NaN)).toBe('12px');
    expect(tabsIntervalToCss(-Infinity)).toBe('12px');
  });

  it('should handle undefined with default fallback', () => {
    expect(tabsIntervalToCss(undefined)).toBe('12px');
  });
});

describe('tabsSizeToCss', () => {
  it('should convert string literals to CSS values', () => {
    expect(tabsSizeToCss('small')).toBe('1.0em');
    expect(tabsSizeToCss('medium')).toBe('1.3em');
    expect(tabsSizeToCss('large')).toBe('1.7em');
  });

  it('should convert numbers to pixel values', () => {
    expect(tabsSizeToCss(0)).toBe('0px');
    expect(tabsSizeToCss(12)).toBe('12px');
    expect(tabsSizeToCss(16)).toBe('16px');
    expect(tabsSizeToCss(20)).toBe('20px');
  });

  it('should handle undefined with default fallback', () => {
    expect(tabsSizeToCss(undefined)).toBe('1.3em');
  });

  it('should handle incorrect number values', () => {
    expect(tabsSizeToCss(-5)).toBe('1.3em');
    expect(tabsSizeToCss(NaN)).toBe('1.3em');
    expect(tabsSizeToCss(-Infinity)).toBe('1.3em');
  });
});
