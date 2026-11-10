/** @vitest-environment jsdom */
import { screen } from '@testing-library/react';

import { setup } from '@/__test-helpers__';

import type { RenderItemProps } from './reorderable-list.js';
import { ReorderableList } from './reorderable-list.js';

const minTouchTargetStyle = { minWidth: '24px', minHeight: '24px' };

// Mirrors a filter tile header: the drag handle wraps the title only, next to the tile's own controls.
const renderTile = ({ id, withDragHandle }: RenderItemProps) => (
  <div data-testid={`tile-${id}`}>
    <button type="button" aria-label="collapse" />
    {withDragHandle(<span>{`Title ${id}`}</span>)}
    <input type="checkbox" role="switch" aria-label="Enable/disable filter" />
  </div>
);

describe('ReorderableList', () => {
  describe('A11Y-03 minimum touch target size', () => {
    it('applies 24×24 min dimensions to the drag handle wrapper', () => {
      setup(
        <ReorderableList
          items={['item-1']}
          onReorder={() => {}}
          renderItem={({ withDragHandle }) =>
            withDragHandle(<span data-testid="handle-content">Title</span>)
          }
        />,
      );

      const content = screen.getByTestId('handle-content');
      expect(content.parentElement).toHaveStyle(minTouchTargetStyle);
    });
  });

  describe('nested interactive controls (WCAG 4.1.2)', () => {
    it('puts the sortable button semantics on the drag handle, not on the item wrapper', () => {
      setup(<ReorderableList items={['item-1']} onReorder={() => {}} renderItem={renderTile} />);

      const handle = screen.getByRole('button', { name: 'Title item-1' });
      expect(handle).toHaveAttribute('tabindex', '0');
      expect(handle).toHaveAttribute('aria-roledescription', 'sortable');
      expect(handle).toHaveAttribute('aria-describedby');

      const itemWrapper = screen.getByTestId('tile-item-1').parentElement;
      expect(itemWrapper).not.toHaveAttribute('role');
      expect(itemWrapper).not.toHaveAttribute('tabindex');
      expect(itemWrapper).not.toHaveAttribute('aria-roledescription');
    });

    it('does not nest the item controls inside a focusable button', () => {
      setup(
        <ReorderableList
          items={['item-1', 'item-2']}
          onReorder={() => {}}
          renderItem={renderTile}
        />,
      );

      const controls = [
        ...screen.getAllByRole('button', { name: 'collapse' }),
        ...screen.getAllByRole('switch'),
      ];
      controls.forEach((control) => {
        expect(control.parentElement?.closest('button, [role="button"], [tabindex]')).toBeNull();
      });
    });

    it('renders no sortable button semantics when reordering is disabled', () => {
      const { container } = setup(
        <ReorderableList
          disabled
          items={['item-1']}
          onReorder={() => {}}
          renderItem={renderTile}
        />,
      );

      expect(screen.queryByRole('button', { name: 'Title item-1' })).toBeNull();
      expect(container.querySelector('[aria-roledescription="sortable"]')).toBeNull();
      expect(container.querySelector('[role="button"]')).toBeNull();
      expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
    });
  });

  describe('keyboard reordering', () => {
    it('keeps focus on the drag handle when a keyboard drag swaps the item content', async () => {
      // Like the filters panel, render a different subtree (with a new handle) while dragging.
      const { user } = setup(
        <ReorderableList
          items={['item-1', 'item-2']}
          onReorder={() => {}}
          renderItem={(args) =>
            args.isDragging
              ? args.withDragHandle(<span>{`Dragging ${args.id}`}</span>)
              : renderTile(args)
          }
        />,
      );

      const handle = screen.getByRole('button', { name: 'Title item-1' });
      handle.focus();
      await user.keyboard('[Space]');

      expect(screen.getByRole('button', { name: 'Dragging item-1' })).toHaveFocus();
    });
  });
});
