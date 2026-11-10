import { useRef } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { revealWidget } from './reveal-widget.js';

const WIDGETS = [
  'Average Admission Cost',
  'Total Cost',
  'Average Days Admitted',
  'Total Patients Admitted',
  'Total Patient Admissions & Length of Stay',
  'Total Admissions by Division',
  'Top 10 Diagnosis',
  'Doctors Workload',
];

/** A dashboard-like page taller than the viewport, with a button per widget that reveals it. */
function RevealWidgetDemo() {
  const cells = useRef<Record<string, HTMLDivElement | null>>({});

  return (
    <div style={{ background: '#f4f4f8', padding: 24, fontFamily: 'Open Sans, sans-serif' }}>
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          paddingBottom: 12,
          background: '#f4f4f8',
        }}
      >
        {WIDGETS.map((title) => (
          <button
            key={title}
            type="button"
            data-testid={`reveal-${title}`}
            onClick={() => {
              const cell = cells.current[title];
              if (cell) revealWidget(cell, { color: '#94F5F0' });
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {WIDGETS.map((title, index) => (
          <div
            key={title}
            ref={(node) => {
              cells.current[title] = node;
            }}
            data-testid={`widget-${title}`}
            style={{
              position: 'relative',
              height: index === 4 ? 1200 : 320,
              background: '#ffffff',
              border: '1px solid #e1e4e8',
              borderRadius: 4,
              padding: 14,
              fontSize: 12,
              fontWeight: 600,
              textTransform: 'uppercase',
            }}
          >
            {title}
          </div>
        ))}
      </div>
    </div>
  );
}

const meta: Meta<typeof RevealWidgetDemo> = {
  title: 'Dashboarding/Reveal Widget',
  component: RevealWidgetDemo,
};
export default meta;

/**
 * Click a button: the page scrolls the widget to the centre and highlights it. `Total Patient
 * Admissions` is taller than most viewports; the last widgets cannot be centred.
 */
export const Default: StoryObj<typeof RevealWidgetDemo> = {};
