import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const { coverageReport, parseMaxDrop } = createRequire(import.meta.url)('./notify-e2e-nightly.cjs');

const job = (coverage, status = 'success') => ({
  status,
  coverage,
  pipeline: { web_url: 'https://ci/p/1' },
});

test('reports the delta when coverage stays within the limit', () => {
  assert.deepEqual(coverageReport(job(84.3), job(84.5), 0.5), {
    alert: false,
    line: 'Unit-test branch coverage: 84.30% (−0.20 pp vs previous nightly)',
  });
  assert.equal(coverageReport(job(84.6), job(84.5), 0.5).alert, false);
});

test('alerts when coverage drops by more than the limit', () => {
  const { alert, line } = coverageReport(job(83.9), job(84.5), 0.5);
  assert.equal(alert, true);
  assert.match(line, /dropped: 83\.90% \(−0\.60 pp vs previous nightly, limit 0\.5 pp\)/);
  assert.match(line, /Previous: https:\/\/ci\/p\/1/);
});

test('alerts when the coverage job produced no number', () => {
  assert.equal(coverageReport(job(null, 'failed'), job(84.5), 0.5).alert, true);
  assert.equal(coverageReport(undefined, null, 0.5).alert, true);
});

test('has nothing to compare on the first nightly', () => {
  assert.deepEqual(coverageReport(job(84.3), null, 0.5), {
    alert: false,
    line: 'Unit-test branch coverage: 84.30% (no earlier nightly value in the last week)',
  });
});

test('alerts only on a drop larger than the limit', () => {
  assert.equal(coverageReport(job(84.3), job(84.5), 0.2).alert, false);
  assert.equal(coverageReport(job(84.29), job(84.5), 0.2).alert, true);
});

test('reads the limit from the environment value', () => {
  assert.equal(parseMaxDrop(undefined), 0.2);
  assert.equal(parseMaxDrop(''), 0.2);
  assert.equal(parseMaxDrop('0'), 0);
  assert.equal(parseMaxDrop('0.5'), 0.5);
  assert.equal(parseMaxDrop('0.2pp'), 0.2);
  assert.equal(parseMaxDrop('-1'), 0.2);
});

test('says the comparison failed when the previous value could not be read', () => {
  assert.deepEqual(coverageReport(job(84.3), { lookupFailed: true }, 0.2), {
    alert: false,
    line: 'Unit-test branch coverage: 84.30% (comparison failed: the previous nightly value could not be read)',
  });
});
