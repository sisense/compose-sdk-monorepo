import React from 'react';

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { VisualizationProps } from './Visualization';
import { Visualization } from './Visualization';

const TestVisualization = Visualization as React.FC<VisualizationProps>;

describe('Visualization', () => {
  it('renders without crashing', () => {
    const { getByText } = render(
      <TestVisualization dataOptions={{ category: [], value: [], breakBy: [] }} />,
    );
    expect(getByText('Visualization goes here')).toBeInTheDocument();
  });
});
