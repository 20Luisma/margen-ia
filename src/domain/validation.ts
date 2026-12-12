import { DEFAULT_EUR_PER_USD, getModelById } from './models.js';
import type { Currency, SimulationInput } from './types.js';

export const DEFAULT_SIMULATION_INPUT: SimulationInput = {
  modelId: 'gpt-6.3-astra',
  currency: 'EUR',
  monthlyPrice: 29,
  fixedCostPerUser: 2,
  messagesPerDay: 40,
  activeDaysPerMonth: 22,
  avgInputTokens: 1800,
  avgOutputTokens: 650,
  mcpToolsCount: 25,
  tokensPerMcpTool: 320,
  persistentModeMultiplier: 1.0,
  promptCachingEnabled: true,
  cacheHitRate: 0.75,
  deferLoadingEnabled: true,
  deferLoadingReductionRate: 0.85,
  fxRateEurPerUsd: DEFAULT_EUR_PER_USD
};

/**
 * Error thrown when a simulation payload violates domain types or bounds.
 */
export class ValidationError extends Error {
  readonly field: string;
  readonly details: string;

  constructor(field: string, details: string) {
    super(`Invalid field "${field}": ${details}`);
    this.name = 'ValidationError';
    this.field = field;
    this.details = details;
  }
}

interface NumericConstraint {
  readonly min: number;
  readonly max: number;
  readonly integer?: boolean;
}

const NUMERIC_CONSTRAINTS: Record<
  Exclude<keyof SimulationInput, 'modelId' | 'currency' | 'promptCachingEnabled' | 'deferLoadingEnabled'>,
  NumericConstraint
> = {
  monthlyPrice: { min: 0, max: 100_000 },
  fixedCostPerUser: { min: 0, max: 50_000 },
  messagesPerDay: { min: 1, max: 10_000, integer: true },
  activeDaysPerMonth: { min: 1, max: 31, integer: true },
  avgInputTokens: { min: 50, max: 500_000, integer: true },
  avgOutputTokens: { min: 10, max: 200_000, integer: true },
  mcpToolsCount: { min: 0, max: 200, integer: true },
  tokensPerMcpTool: { min: 0, max: 5_000, integer: true },
  persistentModeMultiplier: { min: 1, max: 10 },
  cacheHitRate: { min: 0, max: 0.95 },
  deferLoadingReductionRate: { min: 0, max: 0.95 },
  fxRateEurPerUsd: { min: 0.5, max: 2.0 }
};

function readNumber(
  source: Record<string, unknown>,
  field: keyof typeof NUMERIC_CONSTRAINTS,
  fallback: number
): number {
  const raw = source[field];
  if (raw === undefined) {
    return fallback;
  }
  const constraint = NUMERIC_CONSTRAINTS[field];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    throw new ValidationError(field, 'must be a finite number');
  }
  if (raw < constraint.min || raw > constraint.max) {
    throw new ValidationError(field, `must be between ${constraint.min} and ${constraint.max}`);
  }
  if (constraint.integer && !Number.isInteger(raw)) {
    throw new ValidationError(field, 'must be an integer');
  }
  return raw;
}

function readBoolean(
  source: Record<string, unknown>,
  field: 'promptCachingEnabled' | 'deferLoadingEnabled',
  fallback: boolean
): boolean {
  const raw = source[field];
  if (raw === undefined) {
    return fallback;
  }
  if (typeof raw !== 'boolean') {
    throw new ValidationError(field, 'must be a boolean');
  }
  return raw;
}

function readCurrency(source: Record<string, unknown>, fallback: Currency): Currency {
  const raw = source.currency;
  if (raw === undefined) {
    return fallback;
  }
  if (raw !== 'EUR' && raw !== 'USD') {
    throw new ValidationError('currency', 'must be EUR or USD');
  }
  return raw;
}

function readModelId(source: Record<string, unknown>, fallback: string): string {
  const raw = source.modelId;
  if (raw === undefined) {
    return fallback;
  }
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new ValidationError('modelId', 'must be a non-empty string');
  }
  if (!getModelById(raw)) {
    throw new ValidationError('modelId', `unknown model "${raw}"`);
  }
  return raw;
}

/**
 * Validates and normalizes an untrusted simulation payload, filling undefined
 * fields with safe defaults while rejecting malformed values.
 */
export function validateSimulationInput(raw: unknown): SimulationInput {
  if (raw === undefined || raw === null) {
    return DEFAULT_SIMULATION_INPUT;
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('body', 'payload must be a JSON object');
  }
  const source = raw as Record<string, unknown>;

  return {
    modelId: readModelId(source, DEFAULT_SIMULATION_INPUT.modelId),
    currency: readCurrency(source, DEFAULT_SIMULATION_INPUT.currency),
    monthlyPrice: readNumber(source, 'monthlyPrice', DEFAULT_SIMULATION_INPUT.monthlyPrice),
    fixedCostPerUser: readNumber(source, 'fixedCostPerUser', DEFAULT_SIMULATION_INPUT.fixedCostPerUser),
    messagesPerDay: readNumber(source, 'messagesPerDay', DEFAULT_SIMULATION_INPUT.messagesPerDay),
    activeDaysPerMonth: readNumber(source, 'activeDaysPerMonth', DEFAULT_SIMULATION_INPUT.activeDaysPerMonth),
    avgInputTokens: readNumber(source, 'avgInputTokens', DEFAULT_SIMULATION_INPUT.avgInputTokens),
    avgOutputTokens: readNumber(source, 'avgOutputTokens', DEFAULT_SIMULATION_INPUT.avgOutputTokens),
    mcpToolsCount: readNumber(source, 'mcpToolsCount', DEFAULT_SIMULATION_INPUT.mcpToolsCount),
    tokensPerMcpTool: readNumber(source, 'tokensPerMcpTool', DEFAULT_SIMULATION_INPUT.tokensPerMcpTool),
    persistentModeMultiplier: readNumber(
      source,
      'persistentModeMultiplier',
      DEFAULT_SIMULATION_INPUT.persistentModeMultiplier
    ),
    promptCachingEnabled: readBoolean(
      source,
      'promptCachingEnabled',
      DEFAULT_SIMULATION_INPUT.promptCachingEnabled
    ),
    cacheHitRate: readNumber(source, 'cacheHitRate', DEFAULT_SIMULATION_INPUT.cacheHitRate),
    deferLoadingEnabled: readBoolean(
      source,
      'deferLoadingEnabled',
      DEFAULT_SIMULATION_INPUT.deferLoadingEnabled
    ),
    deferLoadingReductionRate: readNumber(
      source,
      'deferLoadingReductionRate',
      DEFAULT_SIMULATION_INPUT.deferLoadingReductionRate
    ),
    fxRateEurPerUsd: readNumber(source, 'fxRateEurPerUsd', DEFAULT_SIMULATION_INPUT.fxRateEurPerUsd)
  };
}
