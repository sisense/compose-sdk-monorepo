import { render, screen, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider, setup } from '../../../../__test-helpers__';
import type { DropdownProps } from './dropdown';
import { Dropdown } from './dropdown';
import type { RadioGroupProps } from './radio';
import { RadioGroup } from './radio';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('common component tests', () => {
  it('should render Dropdown options when clicked', async () => {
    const props: DropdownProps = {
      elements: [<div key={1}>test1</div>, <div key={2}>test2</div>],
      icon: <div>icon</div>,
      selectedIdx: 0,
    };
    const { user } = setup(
      <MockedSisenseContextProvider>
        <Dropdown {...props} />
      </MockedSisenseContextProvider>,
    );
    const element = screen.getByText('test1');
    expect(element).toBeInTheDocument();
    await user.click(element);
    const elts = screen.getAllByText('test1');
    expect(elts.length).toBe(2);
    const element2 = screen.getByText('test2');
    expect(element2).toBeInTheDocument();
  });
  it('should anchor the Dropdown menu to its button', async () => {
    const { user } = setup(
      <MockedSisenseContextProvider>
        <Dropdown elements={[<div key={1}>test1</div>, <div key={2}>test2</div>]} selectedIdx={0} />
      </MockedSisenseContextProvider>,
    );
    await user.click(screen.getByRole('button'));

    // Popper.js positions, and marks with a placement, only a popper that has an anchor element.
    await waitFor(() =>
      expect(screen.getByRole('tooltip')).toHaveAttribute('data-popper-placement', 'bottom-start'),
    );
  });
  it('should render RadioGroup options with correct selected option', () => {
    const props: RadioGroupProps = {
      items: ['test1', 'test2'],
      currentSelection: 'test1',
      title: 'title',
    };
    render(
      <MockedSisenseContextProvider>
        <RadioGroup {...props} />
      </MockedSisenseContextProvider>,
    );
    const title = screen.getByText('title');
    expect(title).toBeInTheDocument();
    const element1 = screen.getByText('test1').children[0];
    expect(element1).toBeInTheDocument();
    expect(element1).toBeChecked();
    const element2 = screen.getByText('test2').children[0];
    expect(element2).toBeInTheDocument();
    expect(element2).not.toBeChecked();
  });
});
