export type Currency = 'EUR' | 'USD';

export type HealthStatus = 'healthy' | 'warning' | 'loss';

export interface ModelPricing {
  readonly id: string;
  readonly name: string;
  readonly provider: 'OpenAI' | 'Anthropic' | 'Google' | 'DeepSeek';
  readonly inputPerMillionUsd: number;
  readonly cachedInputPerMillionUsd: number;
  readonly outputPerMillionUsd: number;
  readonly pricingUrl: string;
  readonly verifiedAt: string;
  readonly notes: string;
  readonly longContextThresholdTokens?: number;
}

export interface SimulationInput {
  readonly modelId: string;
  readonly currency: Currency;
  readonly monthlyPrice: number;
  readonly fixedCostPerUser: number;
  readonly messagesPerDay: number;
  readonly activeDaysPerMonth: number;
  readonly avgInputTokens: number;
  readonly avgOutputTokens: number;
  readonly mcpToolsCount: number;
  readonly tokensPerMcpTool: number;
  readonly persistentModeMultiplier: number;
  readonly promptCachingEnabled: boolean;
  readonly cacheHitRate: number;
  readonly deferLoadingEnabled: boolean;
  readonly deferLoadingReductionRate: number;
  readonly fxRateEurPerUsd: number;
}

export interface ScenarioBreakdown {
  readonly inputTokensPerTurn: number;
  readonly outputTokensPerTurn: number;
  readonly monthlyRequests: number;
  readonly inputCost: number;
  readonly outputCost: number;
  readonly aiCost: number;
  readonly fixedCost: number;
  readonly totalCost: number;
  readonly grossMargin: number;
  readonly grossMarginPct: number;
  readonly costPerRequest: number;
  readonly breakEvenMessagesPerDay: number | null;
  readonly exactBreakEvenMessagesPerDay: number | null;
  readonly healthStatus: HealthStatus;
}

export interface OptimizationSavings {
  readonly deferLoadingSavings: number;
  readonly promptCachingSavings: number;
  readonly totalAiSavings: number;
  readonly aiCostReductionPct: number;
  readonly extraHeadroomMessagesPerDay: number | null;
}

export interface SimulationResult {
  readonly model: ModelPricing;
  readonly input: SimulationInput;
  readonly baseline: ScenarioBreakdown;
  readonly optimized: ScenarioBreakdown;
  readonly savings: OptimizationSavings;
  readonly longContextWarning: boolean;
}

export interface ModelComparisonRow {
  readonly model: ModelPricing;
  readonly baselineAiCost: number;
  readonly optimizedAiCost: number;
  readonly totalCost: number;
  readonly grossMargin: number;
  readonly grossMarginPct: number;
  readonly breakEvenMessagesPerDay: number | null;
  readonly healthStatus: HealthStatus;
  readonly aiSavings: number;
}
