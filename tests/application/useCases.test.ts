import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compareModelsUseCase } from '../../src/application/CompareModels.js';
import { simulateMargin } from '../../src/application/SimulateMargin.js';
import {
  DEFAULT_SIMULATION_INPUT,
  ValidationError,
  validateSimulationInput
} from '../../src/domain/validation.js';

describe('Application use cases & validation', () => {
  it('fills defaults when receiving undefined or empty object', () => {
    assert.deepEqual(validateSimulationInput(undefined), DEFAULT_SIMULATION_INPUT);
    assert.deepEqual(validateSimulationInput({}), DEFAULT_SIMULATION_INPUT);
  });

  it('returns simulation and 8-model comparison from simulateMargin', () => {
    const response = simulateMargin({
      modelId: 'claude-opus-5-5',
      monthlyPrice: 49,
      messagesPerDay: 60
    });

    assert.equal(response.simulation.model.id, 'claude-opus-5-5');
    assert.equal(response.simulation.input.monthlyPrice, 49);
    assert.equal(response.comparison.length, 11);
    assert.equal(compareModelsUseCase({ monthlyPrice: 49 }).length, 11);
  });

  it('rejects malformed payloads, unknown models, and out-of-range numbers', () => {
    assert.throws(() => validateSimulationInput(['bad']), ValidationError);
    assert.throws(() => validateSimulationInput({ modelId: 'unknown-model' }), ValidationError);
    assert.throws(() => validateSimulationInput({ modelId: '' }), ValidationError);
    assert.throws(() => validateSimulationInput({ currency: 'GBP' }), ValidationError);
    assert.throws(() => validateSimulationInput({ monthlyPrice: -5 }), ValidationError);
    assert.throws(() => validateSimulationInput({ messagesPerDay: 12.5 }), ValidationError);
    assert.throws(() => validateSimulationInput({ cacheHitRate: 1.2 }), ValidationError);
    assert.throws(() => validateSimulationInput({ promptCachingEnabled: 'yes' }), ValidationError);
    assert.throws(() => validateSimulationInput({ avgInputTokens: Number.NaN }), ValidationError);
  });
});
