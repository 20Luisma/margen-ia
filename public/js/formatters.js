const CURRENCY_SYMBOLS = {
  EUR: '€',
  USD: '$'
};

/**
 * Formats a numeric monetary amount with tabular precision.
 */
export function formatMoney(amount, currency) {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '€';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return currency === 'USD' ? `${sign}${symbol}${formatted}` : `${sign}${formatted} ${symbol}`;
}

/**
 * Formats percentages consistently with one decimal place.
 */
export function formatPercent(value) {
  return `${value.toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} %`;
}

/**
 * Formats integer token or request counts.
 */
export function formatCount(value) {
  return Math.round(value).toLocaleString('es-ES');
}

/**
 * Formats daily break-even messages threshold.
 */
export function formatBreakEven(value) {
  if (value === null) {
    return 'Ilimitado';
  }
  return `${formatCount(value)} msg/día`;
}

/**
 * Maps health status enum to a human-readable Spanish label.
 */
export function formatStatusLabel(status) {
  if (status === 'healthy') {
    return 'Rentable';
  }
  if (status === 'warning') {
    return 'Margen bajo';
  }
  return 'Pérdida';
}

/**
 * Generates a ready-to-share Markdown summary for Slack, Notion, or LinkedIn.
 */
export function buildMarkdownSummary(simulation, shareUrl) {
  const { model, input, baseline, optimized, savings } = simulation;
  const cur = input.currency;

  return [
    `### Simulación de Margen IA — ${model.name} (${model.provider})`,
    `- **Plan mensual:** ${formatMoney(input.monthlyPrice, cur)} · **Coste fijo:** ${formatMoney(input.fixedCostPerUser, cur)}`,
    `- **Uso:** ${input.messagesPerDay} msg/día × ${input.activeDaysPerMonth} días (${formatCount(optimized.monthlyRequests)} turnos/mes)`,
    `- **MCP & contexto:** ${input.mcpToolsCount} tools × ${input.tokensPerMcpTool} tok · Factor Persistent Mode ${input.persistentModeMultiplier}x`,
    `- **Sin optimizar:** coste IA ${formatMoney(baseline.aiCost, cur)} · margen ${formatMoney(baseline.grossMargin, cur)} (${formatPercent(baseline.grossMarginPct)}) · quiebre ${formatBreakEven(baseline.breakEvenMessagesPerDay)}`,
    `- **Optimizado (caché ${input.promptCachingEnabled ? Math.round(input.cacheHitRate * 100) + '%' : 'off'} + defer_loading ${input.deferLoadingEnabled ? Math.round(input.deferLoadingReductionRate * 100) + '%' : 'off'}):** coste IA ${formatMoney(optimized.aiCost, cur)} · margen ${formatMoney(optimized.grossMargin, cur)} (${formatPercent(optimized.grossMarginPct)}) · quiebre ${formatBreakEven(optimized.breakEvenMessagesPerDay)}`,
    `- **Ahorro mensual en IA:** ${formatMoney(savings.totalAiSavings, cur)} (${formatPercent(savings.aiCostReductionPct)})`,
    `- **Escenario:** ${shareUrl}`
  ].join('\n');
}
