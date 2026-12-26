export const PRESETS = {
  'saas-b2b': {},
  'mcp-agent': {
    modelId: 'claude-opus-5-5',
    monthlyPrice: 49,
    fixedCostPerUser: 3,
    messagesPerDay: 65,
    activeDaysPerMonth: 24,
    avgInputTokens: 2800,
    avgOutputTokens: 950,
    mcpToolsCount: 40,
    tokensPerMcpTool: 350,
    persistentModeMultiplier: 1.25,
    cacheHitRate: 0.8
  },
  'power-user': {
    messagesPerDay: 140,
    activeDaysPerMonth: 28,
    avgInputTokens: 6000,
    avgOutputTokens: 1600,
    mcpToolsCount: 45,
    tokensPerMcpTool: 360,
    persistentModeMultiplier: 2.5,
    cacheHitRate: 0.7
  }
};

function parsePositiveNumber(params, key) {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') {
    return undefined;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function normalizeRateParam(value) {
  return value >= 1 ? value / 100 : value;
}

function parseBoolParam(params, key) {
  const raw = params.get(key);
  if (raw === '1' || raw === 'true') {
    return true;
  }
  if (raw === '0' || raw === 'false') {
    return false;
  }
  return undefined;
}

/**
 * Reads an optional named preset (?preset=...) from URL query parameters.
 */
export function readPresetFromUrl(search) {
  const params = new URLSearchParams(search);
  const key = params.get('preset');
  return key && Object.prototype.hasOwnProperty.call(PRESETS, key) ? key : undefined;
}

/**
 * Extracts simulation overrides from URL query parameters without throwing on unknown values.
 */
export function readInputFromUrl(search) {
  const params = new URLSearchParams(search);
  const overrides = {};

  const model = params.get('model');
  if (model) {
    overrides.modelId = model;
  }
  const cur = params.get('cur');
  if (cur === 'EUR' || cur === 'USD') {
    overrides.currency = cur;
  }

  const numericMap = {
    plan: 'monthlyPrice',
    fixed: 'fixedCostPerUser',
    msg: 'messagesPerDay',
    days: 'activeDaysPerMonth',
    in: 'avgInputTokens',
    out: 'avgOutputTokens',
    mcp: 'mcpToolsCount',
    mcptok: 'tokensPerMcpTool',
    persist: 'persistentModeMultiplier'
  };

  for (const [paramKey, field] of Object.entries(numericMap)) {
    const parsed = parsePositiveNumber(params, paramKey);
    if (parsed !== undefined) {
      overrides[field] = parsed;
    }
  }

  const cache = parseBoolParam(params, 'cache');
  if (cache !== undefined) {
    overrides.promptCachingEnabled = cache;
  }
  const cacheRate = parsePositiveNumber(params, 'cacheRate');
  if (cacheRate !== undefined) {
    overrides.cacheHitRate = normalizeRateParam(cacheRate);
  }

  const defer = parseBoolParam(params, 'defer');
  if (defer !== undefined) {
    overrides.deferLoadingEnabled = defer;
  }
  const deferRate = parsePositiveNumber(params, 'deferRate');
  if (deferRate !== undefined) {
    overrides.deferLoadingReductionRate = normalizeRateParam(deferRate);
  }

  return overrides;
}

/**
 * Builds a clean shareable URL representing the current scenario.
 */
export function buildShareUrl(baseHref, input) {
  const url = new URL(baseHref);
  url.search = '';
  const params = url.searchParams;
  params.set('model', input.modelId);
  params.set('cur', input.currency);
  params.set('plan', String(input.monthlyPrice));
  params.set('fixed', String(input.fixedCostPerUser));
  params.set('msg', String(input.messagesPerDay));
  params.set('days', String(input.activeDaysPerMonth));
  params.set('in', String(input.avgInputTokens));
  params.set('out', String(input.avgOutputTokens));
  params.set('mcp', String(input.mcpToolsCount));
  params.set('mcptok', String(input.tokensPerMcpTool));
  params.set('persist', String(input.persistentModeMultiplier));
  params.set('cache', input.promptCachingEnabled ? '1' : '0');
  params.set('cacheRate', String(Math.round(input.cacheHitRate * 100)));
  params.set('defer', input.deferLoadingEnabled ? '1' : '0');
  params.set('deferRate', String(Math.round(input.deferLoadingReductionRate * 100)));
  return url.toString();
}
