import { checkFusionCompatibility } from './fusion-compatibility';
import { createWarnOnce, toFusionCompatibilityWarning } from './fusion-compatibility-warning';

const packages = { version: '1.2.3', internalVersion: '0.45.0-rc.0' };

describe('toFusionCompatibilityWarning', () => {
  it('names both packages, both versions and the compatibility table when Fusion is too old', () => {
    const message = toFusionCompatibilityWarning(
      { status: 'too-old', minimum: '2026.4.2', current: 'L2026.3.1.10' },
      packages,
    );
    expect(message).toContain('@sisense/sdk-assistant 1.2.3');
    expect(message).toContain('@sisense/sdk-assistant-internal 0.45.0-rc.0');
    expect(message).toContain('Sisense 2026.4.2 or later');
    expect(message).toContain('L2026.3.1.10');
    expect(message).toContain('packages/sdk-assistant#compatibility-with-fusion');
  });

  it('names the unreadable value when the version is unknown', () => {
    const message = toFusionCompatibilityWarning(
      { status: 'unknown', minimum: '2026.4.2', current: 'latest' },
      packages,
    );
    expect(message).toContain('"latest"');
    expect(message).toContain('2026.4.2');
  });

  it('says that no version was reported when the value is empty', () => {
    expect(
      toFusionCompatibilityWarning(
        { status: 'unknown', minimum: '2026.4.2', current: '' },
        packages,
      ),
    ).toContain('reported no version');
  });

  it('has nothing to say when Fusion is compatible', () => {
    expect(
      toFusionCompatibilityWarning(
        { status: 'compatible', minimum: '2026.4.2', current: '2026.4.2' },
        packages,
      ),
    ).toBeUndefined();
  });

  it.each([['0.0.23207-develop'], ['custom-develop'], ['2026.3.1-develop']])(
    'has nothing to say for the develop build %j',
    (current) => {
      expect(
        toFusionCompatibilityWarning(checkFusionCompatibility(current, '2026.4.2'), packages),
      ).toBeUndefined();
    },
  );
});

describe('createWarnOnce', () => {
  it('writes the first message only', () => {
    const warn = vi.fn();
    const warnOnce = createWarnOnce(warn);

    warnOnce(undefined);
    warnOnce('first');
    warnOnce('second');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('first');
  });
});
