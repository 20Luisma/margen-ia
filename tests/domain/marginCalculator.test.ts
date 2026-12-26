import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateSimulation, compareAllModels } from '../../src/domain/marginCalculator.js';
import { getModelById, listModels } from '../../src/domain/models.js';
import type { SimulationInput } from '../../src/domain/types.js';
import { DEFAULT_SIMULATION_INPUT } from '../../src/domain/validation.js';

function mustGetModel(id: string) {
  const model = getModelById(id);
  if (!model) {
    throw new Error(`Missing model ${id}`);
  }
  return model;
}

describe('marginCalculator', () => {
  it('computes exact USD math without FX distortion for GPT-6.3 Astra', () => {
    const astra = mustGetModel('gpt-6.3-astra');
    const input: SimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      modelId: 'gpt-6.3-astra',
      currency: 'USD',
      monthlyPrice: 50,
      fixedCostPerUser: 5,
      messagesPerDay: 50,
      activeDaysPerMonth: 20,
      avgInputTokens: 2000,
      avgOutputTokens: 1000,
      mcpToolsCount: 10,
      tokensPerMcpTool: 500,
      persistentModeMultiplier: 1,
      promptCachingEnabled: true,
      cacheHitRate: 0.8,
      deferLoadingEnabled: true,
      deferLoadingReductionRate: 0.8
    };

    const result = calculateSimulation(input, astra);

    assert.equal(result.baseline.monthlyRequests, 1000);
    assert.equal(result.baseline.inputTokensPerTurn, 7000);
    assert.equal(result.baseline.inputCost, 56);
    assert.equal(result.baseline.outputCost, 40);
    assert.equal(result.baseline.aiCost, 96);
    assert.equal(result.baseline.grossMargin, -51);
    assert.equal(result.baseline.healthStatus, 'loss');

    assert.equal(result.optimized.inputTokensPerTurn, 3000);
    assert.equal(result.optimized.inputCost, 5.76);
    assert.equal(result.optimized.outputCost, 40);
    assert.equal(result.optimized.aiCost, 45.76);
    assert.equal(result.optimized.totalCost, 50.76);
    assert.equal(result.optimized.grossMargin, -0.76);
    assert.equal(result.optimized.healthStatus, 'loss');

    assert.equal(result.savings.deferLoadingSavings, 32);
    assert.equal(result.savings.promptCachingSavings, 18.24);
    assert.equal(result.savings.totalAiSavings, 50.24);
  });

  it('applies EUR conversion and healthy status for affordable models', () => {
    const flash = mustGetModel('deepseek-flash');
    const result = calculateSimulation(
      {
        ...DEFAULT_SIMULATION_INPUT,
        modelId: 'deepseek-flash',
        currency: 'EUR',
        fxRateEurPerUsd: 0.92,
        monthlyPrice: 29,
        fixedCostPerUser: 2
      },
      flash
    );

    assert.equal(result.optimized.healthStatus, 'healthy');
    assert.ok(result.optimized.grossMargin > 25);
    assert.ok(result.optimized.grossMarginPct > 85);
    assert.ok((result.optimized.breakEvenMessagesPerDay ?? 0) > 1000);
    assert.equal(result.longContextWarning, false);
  });

  it('flags warning status when gross margin is positive but under 50%', () => {
    const neon = mustGetModel('gemini-4-neon');
    const result = calculateSimulation(
      {
        ...DEFAULT_SIMULATION_INPUT,
        modelId: 'gemini-4-neon',
        currency: 'USD',
        monthlyPrice: 25,
        fixedCostPerUser: 2,
        messagesPerDay: 45,
        activeDaysPerMonth: 20,
        avgInputTokens: 2000,
        avgOutputTokens: 700,
        mcpToolsCount: 0,
        promptCachingEnabled: false,
        deferLoadingEnabled: false
      },
      neon
    );

    assert.ok(result.optimized.grossMargin > 0);
    assert.ok(result.optimized.grossMarginPct < 50);
    assert.equal(result.optimized.healthStatus, 'warning');
  });

  it('triggers longContextWarning when GPT-6.3 Astra exceeds 272K input tokens per turn', () => {
    const astra = mustGetModel('gpt-6.3-astra');
    const result = calculateSimulation(
      {
        ...DEFAULT_SIMULATION_INPUT,
        modelId: 'gpt-6.3-astra',
        avgInputTokens: 80_000,
        persistentModeMultiplier: 4,
        deferLoadingEnabled: false
      },
      astra
    );
    assert.ok(result.optimized.inputTokensPerTurn > 272_000);
    assert.equal(result.longContextWarning, true);
  });

  it('handles zero budget and zero AI cost edge cases cleanly in break-even', () => {
    const opus = mustGetModel('claude-opus-5-5');
    const zeroBudget = calculateSimulation(
      {
        ...DEFAULT_SIMULATION_INPUT,
        monthlyPrice: 10,
        fixedCostPerUser: 10
      },
      opus
    );
    assert.equal(zeroBudget.optimized.breakEvenMessagesPerDay, 0);
    assert.equal(zeroBudget.optimized.exactBreakEvenMessagesPerDay, 0);

    const zeroPlan = calculateSimulation(
      {
        ...DEFAULT_SIMULATION_INPUT,
        monthlyPrice: 0,
        fixedCostPerUser: 0
      },
      opus
    );
    assert.equal(zeroPlan.optimized.grossMarginPct, -100);
  });

  it('sorts model comparison rows from highest to lowest gross margin', () => {
    const rows = compareAllModels(DEFAULT_SIMULATION_INPUT, listModels());
    assert.equal(rows.length, 11);
    for (let i = 1; i < rows.length; i += 1) {
      const prev = rows[i - 1];
      const curr = rows[i];
      assert.ok(prev && curr);
      assert.ok(prev.grossMargin >= curr.grossMargin);
    }
    assert.equal(rows[0]?.model.id, 'deepseek-flash');
  });

  it('keeps break-even invariant to daily volume and avoids false unlimited null', () => {
    const flash = mustGetModel('deepseek-flash');
    const tinyBase: SimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      modelId: 'deepseek-flash',
      currency: 'USD',
      monthlyPrice: 10,
      fixedCostPerUser: 0,
      activeDaysPerMonth: 1,
      avgInputTokens: 50,
      avgOutputTokens: 10,
      mcpToolsCount: 0,
      promptCachingEnabled: false,
      deferLoadingEnabled: false
    };

    const lowVol = calculateSimulation({ ...tinyBase, messagesPerDay: 1 }, flash);
    const highVol = calculateSimulation({ ...tinyBase, messagesPerDay: 1000 }, flash);

    assert.equal(lowVol.optimized.breakEvenMessagesPerDay, 740740);
    assert.equal(highVol.optimized.breakEvenMessagesPerDay, 740740);

    const driftBase: SimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      modelId: 'deepseek-flash',
      currency: 'USD',
      monthlyPrice: 29,
      fixedCostPerUser: 2,
      activeDaysPerMonth: 22,
      avgInputTokens: 100,
      avgOutputTokens: 50,
      mcpToolsCount: 0,
      promptCachingEnabled: false,
      deferLoadingEnabled: false
    };

    const driftLow = calculateSimulation({ ...driftBase, messagesPerDay: 1 }, flash);
    const driftHigh = calculateSimulation({ ...driftBase, messagesPerDay: 100 }, flash);

    assert.equal(driftLow.optimized.breakEvenMessagesPerDay, 27272);
    assert.equal(driftHigh.optimized.breakEvenMessagesPerDay, 27272);
  });

  it('never overestimates break-even into a net loss scenario', () => {
    const astra = mustGetModel('gpt-6.3-astra');
    const base: SimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      modelId: 'gpt-6.3-astra',
      currency: 'USD',
      monthlyPrice: 16,
      fixedCostPerUser: 0,
      messagesPerDay: 10,
      activeDaysPerMonth: 22,
      avgInputTokens: 2000,
      avgOutputTokens: 1000,
      mcpToolsCount: 0,
      promptCachingEnabled: false,
      deferLoadingEnabled: false
    };

    const initial = calculateSimulation(base, astra);
    assert.equal(initial.optimized.breakEvenMessagesPerDay, 12);

    const atBreakEven = calculateSimulation({ ...base, messagesPerDay: 12 }, astra);
    assert.ok(atBreakEven.optimized.grossMargin >= 0);
    assert.notEqual(atBreakEven.optimized.healthStatus, 'loss');
  });

  it('protects exact integer break-even against IEEE-754 float noise', () => {
    const astra = mustGetModel('gpt-6.3-astra');
    const base: SimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      modelId: 'gpt-6.3-astra',
      currency: 'EUR',
      fxRateEurPerUsd: 0.92,
      monthlyPrice: 27.6,
      fixedCostPerUser: 0,
      messagesPerDay: 10,
      activeDaysPerMonth: 20,
      avgInputTokens: 1250,
      avgOutputTokens: 1000,
      mcpToolsCount: 0,
      promptCachingEnabled: false,
      deferLoadingEnabled: false
    };

    const result = calculateSimulation(base, astra);
    assert.equal(result.optimized.breakEvenMessagesPerDay, 30);

    const atBreakEven = calculateSimulation({ ...base, messagesPerDay: 30 }, astra);
    assert.equal(atBreakEven.optimized.grossMargin, 0);
  });
});
