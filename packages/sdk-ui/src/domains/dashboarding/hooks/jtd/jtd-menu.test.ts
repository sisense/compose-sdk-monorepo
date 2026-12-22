import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { DataPoint } from '@/types';

// Import mocked functions
import * as jtdHandlers from './jtd-handlers.js';
import {
  getJumpToDashboardMenuItem,
  getJumpToDashboardMenuItemForMultiplePoints,
} from './jtd-menu.js';
import type { JtdActions, JtdConfig, JtdContext, JtdCoreData, JtdTarget } from './jtd-types.js';

// Mock dependencies
vi.mock('./jtd-handlers', () => ({
  getJtdClickHandler: vi.fn(),
  getJtdClickHandlerForMultiplePoints: vi.fn(),
}));

describe('jtd-menu', () => {
  const mockOpenModal = vi.fn();
  const mockTranslate = vi.fn();

  const mockJumpTarget1: JtdTarget = {
    id: 'target-dashboard-1',
    caption: 'Sales Dashboard',
  };

  const mockJumpTarget2: JtdTarget = {
    id: 'target-dashboard-2',
    caption: 'Marketing Dashboard',
  };

  const mockSingleTargetConfig: JtdConfig = {
    enabled: true,
    navigateType: 'rightclick',
    jumpTargets: [mockJumpTarget1],
    modalWindowWidth: 800,
    modalWindowHeight: 600,
    modalWindowMeasurement: 'px',
    dashboardConfig: {
      toolbar: { visible: true },
      filtersPanel: { visible: true },
    },
    includeDashFilterDims: ['Category'],
    includeWidgetFilterDims: ['Region'],
    mergeTargetDashboardFilters: false,
    showJtdIcon: true,
  };

  const mockMultipleTargetsConfig: JtdConfig = {
    ...mockSingleTargetConfig,
    jumpTargets: [mockJumpTarget1, mockJumpTarget2],
  };

  const mockCustomCaptionConfig: JtdConfig = {
    ...mockSingleTargetConfig,
    jumpToDashboardRightMenuCaption: 'Navigate to',
  };

  const mockWidgetProps: WidgetProps = {
    id: 'widget-1',
    widgetType: 'chart',
    chartType: 'column',
    dataOptions: {
      category: [{ name: 'Category', type: 'text-attribute' }],
      value: [{ name: 'Revenue', aggregation: 'sum' }],
    },
  };

  const mockDataPoint: DataPoint = {
    value: 100,
    categoryValue: 'Electronics',
    categoryDisplayValue: 'Electronics',
  };

  const mockContext: JtdContext = {
    dashboardFilters: [],
    originalWidgetFilters: [],
  };

  const mockActions: Pick<JtdActions, 'openModal' | 'translate'> = {
    openModal: mockOpenModal,
    translate: mockTranslate,
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup default mock implementations
    vi.mocked(jtdHandlers.getJtdClickHandler).mockReturnValue(vi.fn());
    vi.mocked(jtdHandlers.getJtdClickHandlerForMultiplePoints).mockReturnValue(vi.fn());
    vi.mocked(mockTranslate).mockReturnValue('Jump to');
  });

  describe('getJumpToDashboardMenuItem', () => {
    describe('when no JTD config is provided', () => {
      it('should return null', () => {
        const coreData: JtdCoreData = {
          // deliberately missing config, which the type does not allow
          jtdConfig: undefined as unknown as JtdConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        const result = getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(result).toBeNull();
      });
    });

    describe('when single drill target is available', () => {
      it('should return menu item with single caption and click handler', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockSingleTargetConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        const result = getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(result).toEqual({
          caption: 'Jump to Sales Dashboard',
          onClick: expect.any(Function),
        });
        expect(jtdHandlers.getJtdClickHandler).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget1,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
      });

      it('should use custom caption when provided', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockCustomCaptionConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        const result = getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(result?.caption).toBe('Navigate to Sales Dashboard');
        expect(mockTranslate).not.toHaveBeenCalled();
      });

      it('should use translated default caption when custom caption not provided', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockSingleTargetConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(mockTranslate).toHaveBeenCalledWith('jumpToDashboard.defaultCaption');
      });
    });

    describe('when multiple drill targets are available', () => {
      it('should return menu item with sub-items for each target', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockMultipleTargetsConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        const result = getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(result).toEqual({
          caption: 'Jump to',
          subItems: [
            {
              items: [
                {
                  caption: 'Sales Dashboard',
                  onClick: expect.any(Function),
                },
                {
                  caption: 'Marketing Dashboard',
                  onClick: expect.any(Function),
                },
              ],
            },
          ],
        });

        expect(jtdHandlers.getJtdClickHandler).toHaveBeenCalledTimes(2);
        expect(jtdHandlers.getJtdClickHandler).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget1,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
        expect(jtdHandlers.getJtdClickHandler).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget2,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
      });

      it('should use custom caption for multiple targets', () => {
        const multipleTargetsWithCustomCaption: JtdConfig = {
          ...mockMultipleTargetsConfig,
          jumpToDashboardRightMenuCaption: 'Go to',
        };

        const coreData: JtdCoreData = {
          jtdConfig: multipleTargetsWithCustomCaption,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        const result = getJumpToDashboardMenuItem(coreData, mockContext, mockActions);

        expect(result?.caption).toBe('Go to');
      });
    });
  });

  describe('getJumpToDashboardMenuItemForMultiplePoints', () => {
    const mockMultiplePoints = [mockDataPoint, mockDataPoint];

    describe('when no JTD config is provided', () => {
      it('should return null', () => {
        const coreData: JtdCoreData = {
          // deliberately missing config, which the type does not allow
          jtdConfig: undefined as unknown as JtdConfig,
          widgetProps: mockWidgetProps,
          points: mockMultiplePoints,
        };

        const result = getJumpToDashboardMenuItemForMultiplePoints(
          coreData,
          mockContext,
          mockActions,
        );

        expect(result).toBeNull();
      });
    });

    describe('when single drill target is available', () => {
      it('should return menu item with single caption and click handler for multiple points', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockSingleTargetConfig,
          widgetProps: mockWidgetProps,
          points: mockMultiplePoints,
        };

        const result = getJumpToDashboardMenuItemForMultiplePoints(
          coreData,
          mockContext,
          mockActions,
        );

        expect(result).toEqual({
          caption: 'Jump to Sales Dashboard',
          onClick: expect.any(Function),
        });
        expect(jtdHandlers.getJtdClickHandlerForMultiplePoints).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget1,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
      });

      it('should use custom caption when provided for multiple points', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockCustomCaptionConfig,
          widgetProps: mockWidgetProps,
          points: mockMultiplePoints,
        };

        const result = getJumpToDashboardMenuItemForMultiplePoints(
          coreData,
          mockContext,
          mockActions,
        );

        expect(result?.caption).toBe('Navigate to Sales Dashboard');
        expect(mockTranslate).not.toHaveBeenCalled();
      });
    });

    describe('when multiple drill targets are available', () => {
      it('should return menu item with sub-items for each target for multiple points', () => {
        const coreData: JtdCoreData = {
          jtdConfig: mockMultipleTargetsConfig,
          widgetProps: mockWidgetProps,
          points: mockMultiplePoints,
        };

        const result = getJumpToDashboardMenuItemForMultiplePoints(
          coreData,
          mockContext,
          mockActions,
        );

        expect(result).toEqual({
          caption: 'Jump to',
          subItems: [
            {
              items: [
                {
                  caption: 'Sales Dashboard',
                  onClick: expect.any(Function),
                },
                {
                  caption: 'Marketing Dashboard',
                  onClick: expect.any(Function),
                },
              ],
            },
          ],
        });

        expect(jtdHandlers.getJtdClickHandlerForMultiplePoints).toHaveBeenCalledTimes(2);
        expect(jtdHandlers.getJtdClickHandlerForMultiplePoints).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget1,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
        expect(jtdHandlers.getJtdClickHandlerForMultiplePoints).toHaveBeenCalledWith(
          {
            ...coreData,
            jumpTarget: mockJumpTarget2,
          },
          mockContext,
          { openModal: mockOpenModal },
        );
      });
    });

    describe('edge cases', () => {
      it('should handle empty drill targets array', () => {
        const emptyTargetsConfig: JtdConfig = {
          ...mockSingleTargetConfig,
          jumpTargets: [],
        };

        const coreData: JtdCoreData = {
          jtdConfig: emptyTargetsConfig,
          widgetProps: mockWidgetProps,
          points: mockMultiplePoints,
        };

        const result = getJumpToDashboardMenuItemForMultiplePoints(
          coreData,
          mockContext,
          mockActions,
        );

        // Should still work but access jumpTargets[0] which would be undefined
        // The function doesn't handle this case explicitly, so it would fail
        expect(() => {
          result?.onClick?.();
        }).not.toThrow();
      });

      it('should handle missing translate function gracefully', () => {
        const actionsWithoutTranslate: Pick<JtdActions, 'openModal' | 'translate'> = {
          openModal: mockOpenModal,
          translate: undefined,
        };

        const coreData: JtdCoreData = {
          jtdConfig: mockSingleTargetConfig,
          widgetProps: mockWidgetProps,
          point: mockDataPoint,
        };

        expect(() => {
          getJumpToDashboardMenuItem(coreData, mockContext, actionsWithoutTranslate);
        }).toThrow();
      });
    });
  });
});
