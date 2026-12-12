import { compareAllModels } from '../domain/marginCalculator.js';
import { listModels } from '../domain/models.js';
import type { ModelComparisonRow } from '../domain/types.js';
import { validateSimulationInput } from '../domain/validation.js';

/**
 * Validates untrusted scenario parameters and compares gross margins across
 * all verified models in the catalog.
 */
export function compareModelsUseCase(rawInput: unknown): ModelComparisonRow[] {
  const input = validateSimulationInput(rawInput);
  return compareAllModels(input, listModels());
}
