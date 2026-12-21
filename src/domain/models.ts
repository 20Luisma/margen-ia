import type { ModelPricing } from './types.js';

export const PRICING_VERIFIED_DATE = '2026-12-21';
export const DEFAULT_EUR_PER_USD = 0.92;

export const MODEL_CATALOG: readonly ModelPricing[] = [
  {
    id: 'gpt-6.3-astra',
    name: 'GPT-6.3 Astra',
    provider: 'OpenAI',
    inputPerMillionUsd: 8.0,
    cachedInputPerMillionUsd: 0.4,
    outputPerMillionUsd: 40.0,
    longContextThresholdTokens: 272_000,
    pricingUrl: 'https://platform.openai.com/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Tarifa estándar (<272K contexto); Persistent Mode hasta 24h.'
  },
  {
    id: 'claude-fable-5-2',
    name: 'Claude Fable 5.2',
    provider: 'Anthropic',
    inputPerMillionUsd: 8.0,
    cachedInputPerMillionUsd: 0.2,
    outputPerMillionUsd: 40.0,
    pricingUrl: 'https://docs.anthropic.com/en/docs/about-claude/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Cache read 0.025x; Fast Mode disponible a 2x.'
  },
  {
    id: 'claude-opus-5-6',
    name: 'Claude Opus 5.6',
    provider: 'Anthropic',
    inputPerMillionUsd: 4.0,
    cachedInputPerMillionUsd: 0.2,
    outputPerMillionUsd: 20.0,
    pricingUrl: 'https://docs.anthropic.com/en/docs/about-claude/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Lanzamiento 21 dic 2026; cache read 0.05x; Fast Mode 2x; Batch API -50%.'
  },
  {
    id: 'claude-sonnet-5-6',
    name: 'Claude Sonnet 5.6',
    provider: 'Anthropic',
    inputPerMillionUsd: 2.0,
    cachedInputPerMillionUsd: 0.1,
    outputPerMillionUsd: 10.0,
    pricingUrl: 'https://docs.anthropic.com/en/docs/about-claude/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Lanzamiento 21 dic 2026; mayor fiabilidad en alto volumen; cache read 0.05x.'
  },
  {
    id: 'claude-opus-5-5',
    name: 'Claude Opus 5.5',
    provider: 'Anthropic',
    inputPerMillionUsd: 4.0,
    cachedInputPerMillionUsd: 0.2,
    outputPerMillionUsd: 20.0,
    pricingUrl: 'https://docs.anthropic.com/en/docs/about-claude/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Cache read 0.05x; Batch API -50%.'
  },
  {
    id: 'claude-sonnet-5-5',
    name: 'Claude Sonnet 5.5',
    provider: 'Anthropic',
    inputPerMillionUsd: 2.0,
    cachedInputPerMillionUsd: 0.1,
    outputPerMillionUsd: 10.0,
    pricingUrl: 'https://docs.anthropic.com/en/docs/about-claude/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Equilibrio coste/calidad en producción; cache read 0.05x.'
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    provider: 'Google',
    inputPerMillionUsd: 3.0,
    cachedInputPerMillionUsd: 0.15,
    outputPerMillionUsd: 15.0,
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Output incluye thinking tokens; ventana 1M.'
  },
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    provider: 'Google',
    inputPerMillionUsd: 1.5,
    cachedInputPerMillionUsd: 0.075,
    outputPerMillionUsd: 7.5,
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Sucesor de Hydrogen (18 dic 2026); >40% menos output tokens en High; output incluye thinking.'
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'Google',
    inputPerMillionUsd: 1.5,
    cachedInputPerMillionUsd: 0.075,
    outputPerMillionUsd: 7.5,
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Modelo rápido/ligero; output incluye thinking tokens.'
  },
  {
    id: 'deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    provider: 'DeepSeek',
    inputPerMillionUsd: 0.66,
    cachedInputPerMillionUsd: 0.022,
    outputPerMillionUsd: 1.98,
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Tarifa Off-Peak (~79% semana); Peak (01-04/06-10 UTC L-V) = 2x.'
  },
  {
    id: 'deepseek-flash',
    name: 'DeepSeek V4.1 Flash',
    provider: 'DeepSeek',
    inputPerMillionUsd: 0.15,
    cachedInputPerMillionUsd: 0.003,
    outputPerMillionUsd: 0.6,
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedAt: PRICING_VERIFIED_DATE,
    notes: 'Tarifa Off-Peak (~79% semana); Peak = 2x; caché automático.'
  }
];

/**
 * Returns a model pricing entry by its unique identifier, if present.
 */
export function getModelById(id: string): ModelPricing | undefined {
  return MODEL_CATALOG.find((model) => model.id === id);
}

/**
 * Returns the full immutable list of verified AI model pricings.
 */
export function listModels(): readonly ModelPricing[] {
  return MODEL_CATALOG;
}
