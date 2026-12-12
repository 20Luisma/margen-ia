import {
  formatBreakEven,
  formatCount,
  formatMoney,
  formatPercent,
  formatStatusLabel
} from './formatters.js';

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = text;
  }
}

/**
 * Populates the model <select> safely using DOM APIs.
 */
export function renderModelOptions(selectEl, models, selectedId) {
  selectEl.replaceChildren();
  for (const model of models) {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = `${model.name} (${model.provider}) — $${model.inputPerMillionUsd}/$${model.outputPerMillionUsd} por 1M`;
    if (model.id === selectedId) {
      option.selected = true;
    }
    selectEl.appendChild(option);
  }
}

/**
 * Updates the pricing reference text and official provider URL beneath the selector.
 */
export function renderModelPricingMeta(model) {
  if (!model) {
    return;
  }
  setText(
    'model-rates-text',
    `Entrada $${model.inputPerMillionUsd}/M · Caché $${model.cachedInputPerMillionUsd}/M · Salida $${model.outputPerMillionUsd}/M · ${model.notes}`
  );
  const link = document.getElementById('model-pricing-link');
  if (link instanceof HTMLAnchorElement) {
    link.href = model.pricingUrl;
  }
}

function renderVerdictBanner(simulation) {
  const banner = document.getElementById('verdict-banner');
  if (!banner) {
    return;
  }
  const { optimized, input, model } = simulation;
  banner.className = `verdict-banner verdict-${optimized.healthStatus}`;

  if (optimized.healthStatus === 'healthy') {
    setText('verdict-title', 'Margen bruto saludable');
    setText(
      'verdict-subtitle',
      `${model.name} deja ${formatPercent(optimized.grossMarginPct)} de margen con margen para escalar.`
    );
  } else if (optimized.healthStatus === 'warning') {
    setText('verdict-title', 'Margen comprimido (< 50 %)');
    setText(
      'verdict-subtitle',
      `Con ${input.messagesPerDay} msg/día queda poco colchón; un power user puede volverlo negativo.`
    );
  } else {
    setText('verdict-title', 'Cliente en pérdida neta');
    setText(
      'verdict-subtitle',
      `El coste total (${formatMoney(optimized.totalCost, input.currency)}) supera el precio del plan.`
    );
  }

  const longCtxAlert = document.getElementById('long-context-alert');
  if (longCtxAlert) {
    longCtxAlert.classList.toggle('hidden', !simulation.longContextWarning);
  }
}

function renderComparisonBars(simulation) {
  const { baseline, optimized, input } = simulation;
  const maxCost = Math.max(baseline.aiCost, optimized.aiCost, 0.01);
  const baselinePct = Math.min(100, Math.round((baseline.aiCost / maxCost) * 100));
  const optimizedPct = Math.min(100, Math.round((optimized.aiCost / maxCost) * 100));

  const baselineFill = document.getElementById('bar-baseline-fill');
  const optimizedFill = document.getElementById('bar-optimized-fill');
  if (baselineFill) {
    baselineFill.style.width = `${baselinePct}%`;
  }
  if (optimizedFill) {
    optimizedFill.style.width = `${optimizedPct}%`;
  }

  setText('bar-baseline-label', formatMoney(baseline.aiCost, input.currency));
  setText('bar-optimized-label', formatMoney(optimized.aiCost, input.currency));
}

/**
 * Renders all KPI cards, A/B optimization savings, and comparison table rows.
 */
export function renderSimulationResult(payload, onSelectModel) {
  const { simulation, comparison } = payload;
  const { baseline, optimized, savings, input } = simulation;
  const cur = input.currency;

  renderVerdictBanner(simulation);
  renderComparisonBars(simulation);

  setText('kpi-ai-cost', formatMoney(optimized.aiCost, cur));
  setText('kpi-ai-baseline', `Sin optimizar: ${formatMoney(baseline.aiCost, cur)}`);

  setText('kpi-gross-margin', formatMoney(optimized.grossMargin, cur));
  setText(
    'kpi-margin-pct',
    `${formatPercent(optimized.grossMarginPct)} · sin opt: ${formatMoney(baseline.grossMargin, cur)}`
  );

  setText('kpi-breakeven', formatBreakEven(optimized.breakEvenMessagesPerDay));
  setText('kpi-breakeven-baseline', `Sin optimizar: ${formatBreakEven(baseline.breakEvenMessagesPerDay)}`);

  setText('kpi-savings', formatMoney(savings.totalAiSavings, cur));
  setText('kpi-savings-pct', `Reducción IA: ${formatPercent(savings.aiCostReductionPct)}`);

  setText('detail-defer-savings', formatMoney(savings.deferLoadingSavings, cur));
  setText('detail-cache-savings', formatMoney(savings.promptCachingSavings, cur));
  setText(
    'detail-input-tokens',
    `${formatCount(baseline.inputTokensPerTurn)} → ${formatCount(optimized.inputTokensPerTurn)} tok`
  );
  setText(
    'detail-cost-split',
    `${formatMoney(optimized.inputCost, cur)} / ${formatMoney(optimized.outputCost, cur)} / ${formatMoney(optimized.fixedCost, cur)}`
  );

  renderComparisonTable(comparison, cur, input.modelId, onSelectModel);
}

function renderComparisonTable(rows, currency, activeModelId, onSelectModel) {
  const tbody = document.getElementById('comparison-tbody');
  if (!tbody) {
    return;
  }
  tbody.replaceChildren();

  for (const row of rows) {
    const tr = document.createElement('tr');
    if (row.model.id === activeModelId) {
      tr.className = 'row-active';
    }

    const modelCell = document.createElement('td');
    const link = document.createElement('a');
    link.href = row.model.pricingUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = row.model.name;
    modelCell.appendChild(link);

    const providerCell = document.createElement('td');
    providerCell.textContent = row.model.provider;

    const baseCell = document.createElement('td');
    baseCell.className = 'num';
    baseCell.textContent = formatMoney(row.baselineAiCost, currency);

    const optCell = document.createElement('td');
    optCell.className = 'num';
    optCell.textContent = formatMoney(row.optimizedAiCost, currency);

    const marginCell = document.createElement('td');
    marginCell.className = 'num';
    marginCell.textContent = `${formatMoney(row.grossMargin, currency)} (${formatPercent(row.grossMarginPct)})`;

    const breakEvenCell = document.createElement('td');
    breakEvenCell.className = 'num';
    breakEvenCell.textContent = formatBreakEven(row.breakEvenMessagesPerDay);

    const statusCell = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = `status-pill status-${row.healthStatus}`;
    pill.textContent = formatStatusLabel(row.healthStatus);
    statusCell.appendChild(pill);

    const actionCell = document.createElement('td');
    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'btn btn-secondary btn-sm';
    selectBtn.textContent = row.model.id === activeModelId ? 'Activo' : 'Simular';
    selectBtn.disabled = row.model.id === activeModelId;
    selectBtn.addEventListener('click', () => onSelectModel(row.model.id));
    actionCell.appendChild(selectBtn);

    tr.append(
      modelCell,
      providerCell,
      baseCell,
      optCell,
      marginCell,
      breakEvenCell,
      statusCell,
      actionCell
    );
    tbody.appendChild(tr);
  }
}

/**
 * Displays or clears the inline validation error banner.
 */
export function renderErrorBanner(message) {
  const banner = document.getElementById('form-error-banner');
  if (!banner) {
    return;
  }
  if (!message) {
    banner.textContent = '';
    banner.classList.add('hidden');
    return;
  }
  banner.textContent = message;
  banner.classList.remove('hidden');
}
