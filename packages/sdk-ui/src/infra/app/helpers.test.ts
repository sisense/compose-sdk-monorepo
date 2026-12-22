import { describe, expect, it } from 'vitest';

import {
  normalizeSystemSettings,
  pickApiTelemetryHeaders,
  prepareApiTelemetryHeaders,
  withOverridingHeaders,
} from './helpers';

describe('normalizeSystemSettings', () => {
  it('maps wire displayName to displayNameConfig', () => {
    const config = { enabled: true, useNewSearchByDisplayNameApi: true };
    expect(
      normalizeSystemSettings({
        tracking: { apiTelemetry: false },
        displayName: config,
      }),
    ).toEqual({
      tracking: { apiTelemetry: false },
      displayNameConfig: config,
    });
  });

  it('keeps displayNameConfig when already normalized', () => {
    const config = { enabled: false, useNewSearchByDisplayNameApi: false };
    expect(
      normalizeSystemSettings({
        displayNameConfig: config,
      }),
    ).toEqual({ displayNameConfig: config });
  });

  it('prefers displayNameConfig over wire displayName when both are present', () => {
    const fromConfig = { enabled: true, useNewSearchByDisplayNameApi: true };
    const fromWire = { enabled: false, useNewSearchByDisplayNameApi: false };
    expect(
      normalizeSystemSettings({
        displayName: fromWire,
        displayNameConfig: fromConfig,
      }),
    ).toEqual({ displayNameConfig: fromConfig });
  });

  it('returns undefined for nullish input', () => {
    expect(normalizeSystemSettings(undefined)).toBeUndefined();
    expect(normalizeSystemSettings(null)).toBeUndefined();
  });
});

describe('pickApiTelemetryHeaders', () => {
  it('keeps only x-sisense- headers', () => {
    expect(
      pickApiTelemetryHeaders({
        'x-sisense-ai': 'true',
        authorization: 'Bearer x',
        'x-other': 'no',
      }),
    ).toEqual({ 'x-sisense-ai': 'true' });
  });

  it('matches the prefix ignoring case and keeps the original spelling of the key', () => {
    expect(pickApiTelemetryHeaders({ 'X-Sisense-AI': 'true', Authorization: 'Bearer x' })).toEqual({
      'X-Sisense-AI': 'true',
    });
  });

  it('keeps only the last of two keys that differ in case alone', () => {
    expect(pickApiTelemetryHeaders({ 'x-sisense-ai': 'a', 'X-Sisense-AI': 'b' })).toEqual({
      'X-Sisense-AI': 'b',
    });
  });

  it('returns an empty object for undefined input', () => {
    expect(pickApiTelemetryHeaders(undefined)).toEqual({});
  });
});

describe('prepareApiTelemetryHeaders', () => {
  it('adds the allowed headers from appConfig on top of the SDK headers', () => {
    expect(
      prepareApiTelemetryHeaders('sdk-ui', {
        apiTelemetryHeaders: { 'x-sisense-embed': 'iframe', other: 'dropped' },
      }),
    ).toEqual({ 'x-sisense-sdk': 'csdk-sdk-ui', 'x-sisense-embed': 'iframe' });
  });

  it('replaces an SDK header spelled in another case instead of sending both', () => {
    expect(
      prepareApiTelemetryHeaders('sdk-ui', {
        apiTelemetryHeaders: { 'X-Sisense-Embed': 'iframe' },
      }),
    ).toEqual({ 'x-sisense-sdk': 'csdk-sdk-ui', 'X-Sisense-Embed': 'iframe' });
  });
});

describe('withOverridingHeaders', () => {
  it('overrides a base header whatever its case, keeping the override spelling', () => {
    expect(withOverridingHeaders({ 'x-sisense-ai': 'false' }, { 'X-Sisense-AI': 'true' })).toEqual({
      'X-Sisense-AI': 'true',
    });
  });

  it('keeps base headers that are not overridden', () => {
    expect(withOverridingHeaders({ 'x-sisense-sdk': 'csdk' }, { 'x-sisense-ai': 'true' })).toEqual({
      'x-sisense-sdk': 'csdk',
      'x-sisense-ai': 'true',
    });
  });
});
