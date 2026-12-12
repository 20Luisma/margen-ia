import { calculateSimulation, compareAllModels } from '../domain/marginCalculator.js';
import { getModelById, listModels } from '../domain/models.js';
import type { ModelComparisonRow, SimulationResult } from '../domain/types.js';
import { ValidationError, validateSimulationInput } from '../domain/validation.js';

export interface SimulateMarginResponse {
  readonly simulation: SimulationResult;
  readonly comparison: ModelComparisonRow[];
}

/**
 * Validates untrusted input and executes both the single-model unit economics
 * simulation and the full catalog comparison for the same scenario.
 */
export function simulateMargin(rawInput: unknown): SimulateMarginResponse {
  const input = validateSimulationInput(rawInput);
  const model = getModelById(input.modelId);
  if (!model) {
    throw new ValidationError('modelId', `unknown model "${input.modelId}"`);
  }
  const simulation = calculateSimulation(input, model);
  const comparison = compareAllModels(input, listModels());
  return { simulation, comparison };
}
