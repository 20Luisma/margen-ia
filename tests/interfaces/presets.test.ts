import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildShareUrl, readInputFromUrl } from '../../public/js/presets.js';
import { ValidationError, validateSimulationInput } from '../../src/domain/validation.js';

describe('Share URL presets round-trip', () => {
  it('round-trips cacheHitRate and deferLoadingReductionRate for 0%, 1%, 75%, and 95%', () => {
    for (const rate of [0, 0.01, 0.75, 0.95]) {
      const valid = validateSimulationInput({
        cacheHitRate: rate,
        deferLoadingReductionRate: rate
      });
      const url = buildShareUrl('https://margen.creawebes.com/simulador', valid);
      const parsed = readInputFromUrl(new URL(url).search);
      const revalidated = validateSimulationInput(parsed);

      assert.equal(revalidated.cacheHitRate, rate);
      assert.equal(revalidated.deferLoadingReductionRate, rate);
    }
  });

  it('keeps backward compatibility with fractional rate query params', () => {
    const parsed = readInputFromUrl('?cacheRate=0.75&deferRate=0.01');
    const validated = validateSimulationInput(parsed);

    assert.equal(validated.cacheHitRate, 0.75);
    assert.equal(validated.deferLoadingReductionRate, 0.01);
  });

  it('still rejects out-of-range rates above 95%', () => {
    const parsed100 = readInputFromUrl('?cacheRate=100&deferRate=100');
    assert.equal(parsed100.cacheHitRate, 1);
    assert.throws(() => validateSimulationInput(parsed100), ValidationError);

    const parsed99 = readInputFromUrl('?cacheRate=0.99&deferRate=0.99');
    assert.equal(parsed99.cacheHitRate, 0.99);
    assert.throws(() => validateSimulationInput(parsed99), ValidationError);
  });
});
