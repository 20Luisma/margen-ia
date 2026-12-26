import type {
  HealthStatus,
  ModelComparisonRow,
  ModelPricing,
  OptimizationSavings,
  ScenarioBreakdown,
  SimulationInput,
  SimulationResult
} from './types.js';

const ONE_MILLION = 1_000_000;
const FLOAT_EPSILON = 1e-9;

function roundCurrency(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function resolveHealthStatus(grossMargin: number, grossMarginPct: number): HealthStatus {
  if (grossMargin < 0) {
    return 'loss';
  }
  if (grossMarginPct < 50) {
    return 'warning';
  }
  return 'healthy';
}

function computeBreakEven(
  monthlyPrice: number,
  fixedCostPerUser: number,
  costPerRequest: number,
  activeDaysPerMonth: number
): { breakEvenMessagesPerDay: number | null; exactBreakEvenMessagesPerDay: number | null } {
  const budget = monthlyPrice - fixedCostPerUser;
  if (budget <= 0) {
    return { breakEvenMessagesPerDay: 0, exactBreakEvenMessagesPerDay: 0 };
  }
  if (costPerRequest <= 0) {
    return { breakEvenMessagesPerDay: null, exactBreakEvenMessagesPerDay: null };
  }
  const rawExact = budget / (costPerRequest * activeDaysPerMonth);
  return {
    breakEvenMessagesPerDay: Math.floor(rawExact + FLOAT_EPSILON),
    exactBreakEvenMessagesPerDay: roundOneDecimal(rawExact)
  };
}

function buildScenario(
  input: SimulationInput,
  model: ModelPricing,
  inputTokensPerTurn: number,
  cacheHitFraction: number
): ScenarioBreakdown {
  const fx = input.currency === 'EUR' ? input.fxRateEurPerUsd : 1;
  const monthlyRequests = input.messagesPerDay * input.activeDaysPerMonth;
  const outputTokensPerTurn = input.avgOutputTokens;

  const totalInputTokens = inputTokensPerTurn * monthlyRequests;
  const totalOutputTokens = outputTokensPerTurn * monthlyRequests;

  const uncachedFraction = 1 - cacheHitFraction;
  const inputCostUsd =
    ((totalInputTokens * uncachedFraction) / ONE_MILLION) * model.inputPerMillionUsd +
    ((totalInputTokens * cacheHitFraction) / ONE_MILLION) * model.cachedInputPerMillionUsd;
  const outputCostUsd = (totalOutputTokens / ONE_MILLION) * model.outputPerMillionUsd;

  const inputCost = roundCurrency(inputCostUsd * fx);
  const outputCost = roundCurrency(outputCostUsd * fx);
  const aiCost = roundCurrency(inputCost + outputCost);
  const fixedCost = roundCurrency(input.fixedCostPerUser);
  const totalCost = roundCurrency(aiCost + fixedCost);
  const grossMargin = roundCurrency(input.monthlyPrice - totalCost);
  const grossMarginPct =
    input.monthlyPrice > 0
      ? roundPercent((grossMargin / input.monthlyPrice) * 100)
      : grossMargin < 0
        ? -100
        : 0;
  const unitInputCostUsd =
    ((inputTokensPerTurn * uncachedFraction) / ONE_MILLION) * model.inputPerMillionUsd +
    ((inputTokensPerTurn * cacheHitFraction) / ONE_MILLION) * model.cachedInputPerMillionUsd;
  const unitOutputCostUsd = (outputTokensPerTurn / ONE_MILLION) * model.outputPerMillionUsd;
  const exactCostPerRequest = (unitInputCostUsd + unitOutputCostUsd) * fx;

  const { breakEvenMessagesPerDay, exactBreakEvenMessagesPerDay } = computeBreakEven(
    input.monthlyPrice,
    fixedCost,
    exactCostPerRequest,
    input.activeDaysPerMonth
  );

  return {
    inputTokensPerTurn: Math.round(inputTokensPerTurn),
    outputTokensPerTurn,
    monthlyRequests,
    inputCost,
    outputCost,
    aiCost,
    fixedCost,
    totalCost,
    grossMargin,
    grossMarginPct,
    costPerRequest: roundCurrency(exactCostPerRequest),
    breakEvenMessagesPerDay,
    exactBreakEvenMessagesPerDay,
    healthStatus: resolveHealthStatus(grossMargin, grossMarginPct)
  };
}

function computeSavings(
  baseline: ScenarioBreakdown,
  deferOnly: ScenarioBreakdown,
  optimized: ScenarioBreakdown
): OptimizationSavings {
  const deferLoadingSavings = roundCurrency(baseline.aiCost - deferOnly.aiCost);
  const promptCachingSavings = roundCurrency(deferOnly.aiCost - optimized.aiCost);
  const totalAiSavings = roundCurrency(deferLoadingSavings + promptCachingSavings);
  const aiCostReductionPct =
    baseline.aiCost > 0 ? roundPercent((totalAiSavings / baseline.aiCost) * 100) : 0;

  let extraHeadroomMessagesPerDay: number | null = null;
  if (
    optimized.breakEvenMessagesPerDay !== null &&
    baseline.breakEvenMessagesPerDay !== null
  ) {
    extraHeadroomMessagesPerDay = Math.max(
      0,
      optimized.breakEvenMessagesPerDay - baseline.breakEvenMessagesPerDay
    );
  }

  return {
    deferLoadingSavings,
    promptCachingSavings,
    totalAiSavings,
    aiCostReductionPct,
    extraHeadroomMessagesPerDay
  };
}

/**
 * Computes deterministic unit economics, Prompt Caching & defer_loading savings,
 * and break-even daily message limits for a given model and usage profile.
 */
export function calculateSimulation(
  input: SimulationInput,
  model: ModelPricing
): SimulationResult {
  const basePromptTokens = input.avgInputTokens * input.persistentModeMultiplier;
  const mcpSchemaTokensRaw = input.mcpToolsCount * input.tokensPerMcpTool;

  const baselineInputTokens = basePromptTokens + mcpSchemaTokensRaw;
  const effectiveMcpTokens = input.deferLoadingEnabled
    ? mcpSchemaTokensRaw * (1 - input.deferLoadingReductionRate)
    : mcpSchemaTokensRaw;
  const optimizedInputTokens = basePromptTokens + effectiveMcpTokens;
  const activeCacheHitRate = input.promptCachingEnabled ? input.cacheHitRate : 0;

  const baseline = buildScenario(input, model, baselineInputTokens, 0);
  const deferOnly = buildScenario(input, model, optimizedInputTokens, 0);
  const optimized = buildScenario(input, model, optimizedInputTokens, activeCacheHitRate);
  const savings = computeSavings(baseline, deferOnly, optimized);

  const longContextWarning =
    model.longContextThresholdTokens !== undefined &&
    optimized.inputTokensPerTurn > model.longContextThresholdTokens;

  return {
    model,
    input,
    baseline,
    optimized,
    savings,
    longContextWarning
  };
}

/**
 * Evaluates all models in the catalog under the same usage scenario and returns
 * rows sorted by highest optimized gross margin first.
 */
export function compareAllModels(
  input: SimulationInput,
  models: readonly ModelPricing[]
): ModelComparisonRow[] {
  const rows = models.map((model) => {
    const sim = calculateSimulation({ ...input, modelId: model.id }, model);
    return {
      model,
      baselineAiCost: sim.baseline.aiCost,
      optimizedAiCost: sim.optimized.aiCost,
      totalCost: sim.optimized.totalCost,
      grossMargin: sim.optimized.grossMargin,
      grossMarginPct: sim.optimized.grossMarginPct,
      breakEvenMessagesPerDay: sim.optimized.breakEvenMessagesPerDay,
      healthStatus: sim.optimized.healthStatus,
      aiSavings: sim.savings.totalAiSavings
    };
  });

  return rows.sort((a, b) => b.grossMargin - a.grossMargin);
}
