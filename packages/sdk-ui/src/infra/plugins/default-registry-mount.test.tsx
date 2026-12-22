/** @vitest-environment jsdom */
// The premise the default mount rests on: every mount point gives its children a registry on their
// very first render. The mount picks its output shape from the root context, so a subtree whose
// root went from `null` to a registry would be remounted — React replaces the parent fiber when an
// ancestor is inserted, which remounts a subtree whichever shape is rendered. No mount point does
// that, and this test is what fails if one is ever made lazy.
import { useContext } from 'react';

import { render, screen } from '@testing-library/react';

import { WidgetDefinitionRegistryRootContext } from '@/domains/widgets/widget-definitions';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

import { CustomPluginContextProvider } from './custom-plugin-context-provider';

// The client application is created in an effect and awaited; the probe below reads the context
// during the first render, before any of that resolves.
vi.mock('@/infra/app/client-application', () => ({
  createClientApplication: () => new Promise(() => {}),
}));

/** Records what the root registry context held on each render, first render included. */
const registriesSeen: (object | null)[] = [];

const Probe = () => {
  registriesSeen.push(useContext(WidgetDefinitionRegistryRootContext));
  return <div data-testid="probe" />;
};

beforeEach(() => {
  registriesSeen.length = 0;
});

describe('a mount point of the widget definition registry', () => {
  // `SisenseContextProvider` renders its children once i18n has loaded, so the child's first
  // render comes later than the provider's; what matters is that it is a render with a registry.
  it('gives its children a registry on their first render (SisenseContextProvider)', async () => {
    render(
      <SisenseContextProvider url="http://localhost" token="token">
        <Probe />
      </SisenseContextProvider>,
    );

    expect(await screen.findByTestId('probe')).toBeInTheDocument();
    expect(registriesSeen[0]).not.toBeNull();
  });

  it('gives its children a registry on their first render (CustomPluginContextProvider)', () => {
    render(
      <CustomPluginContextProvider context={{ plugins: [] }}>
        <Probe />
      </CustomPluginContextProvider>,
    );

    expect(registriesSeen.length).toBeGreaterThan(0);
    expect(registriesSeen[0]).not.toBeNull();
  });
});
