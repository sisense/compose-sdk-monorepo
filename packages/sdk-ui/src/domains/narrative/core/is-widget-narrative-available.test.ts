import { describe, expect, it } from 'vitest';

import { isWidgetNarrativeAvailable } from './is-widget-narrative-available.js';

type Settings = Parameters<typeof isWidgetNarrativeAvailable>[0];

function makeSettings({
  hostEnabled = true,
  isEnabled = true,
  hasUserAccess = true,
  canGenerateNarrativeViaAI = true,
}: {
  hostEnabled?: boolean;
  isEnabled?: boolean;
  hasUserAccess?: boolean;
  canGenerateNarrativeViaAI?: boolean;
} = {}): Settings {
  return {
    narrativeConfig: { enabled: hostEnabled },
    narrative: { isEnabled, hasUserAccess, canGenerateNarrativeViaAI },
  } as Settings;
}

describe('isWidgetNarrativeAvailable', () => {
  it('is true when every gate is open', () => {
    expect(isWidgetNarrativeAvailable(makeSettings())).toBe(true);
  });

  it('is false when the host turned widget narratives off', () => {
    expect(isWidgetNarrativeAvailable(makeSettings({ hostEnabled: false }))).toBe(false);
  });

  it('is false when narration is off in the server AI settings', () => {
    expect(isWidgetNarrativeAvailable(makeSettings({ isEnabled: false }))).toBe(false);
  });

  it('is false when the user is denied the Narrative feature', () => {
    expect(isWidgetNarrativeAvailable(makeSettings({ hasUserAccess: false }))).toBe(false);
  });

  it('is true when the server sends no per-user access', () => {
    expect(
      isWidgetNarrativeAvailable({
        narrativeConfig: { enabled: true },
        narrative: { isEnabled: true, canGenerateNarrativeViaAI: true },
      } as Settings),
    ).toBe(true);
  });

  it('is false when AI generation is not available', () => {
    expect(isWidgetNarrativeAvailable(makeSettings({ canGenerateNarrativeViaAI: false }))).toBe(
      false,
    );
  });

  it('is false when settings are not loaded', () => {
    expect(isWidgetNarrativeAvailable(undefined)).toBe(false);
  });
});
