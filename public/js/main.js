import { buildMarkdownSummary } from './formatters.js';
import { PRESETS, buildShareUrl, readInputFromUrl, readPresetFromUrl } from './presets.js';
import {
  renderErrorBanner,
  renderModelOptions,
  renderModelPricingMeta,
  renderSimulationResult
} from './renderers.js';

const state = {
  models: [],
  defaultEurPerUsd: 0.92,
  defaultInput: null,
  lastPayload: null,
  debounceTimer: null
};

const NUMERIC_FIELDS = [
  'monthlyPrice',
  'fixedCostPerUser',
  'messagesPerDay',
  'activeDaysPerMonth',
  'avgInputTokens',
  'avgOutputTokens',
  'mcpToolsCount',
  'tokensPerMcpTool',
  'persistentModeMultiplier'
];

function applyValuesToForm(values) {
  const modelSelect = document.getElementById('modelId');
  if (modelSelect instanceof HTMLSelectElement && values.modelId) {
    modelSelect.value = values.modelId;
  }

  const currencySelect = document.getElementById('currency');
  if (currencySelect instanceof HTMLSelectElement && values.currency) {
    currencySelect.value = values.currency;
  }

  for (const field of NUMERIC_FIELDS) {
    const input = document.getElementById(field);
    if (input instanceof HTMLInputElement && values[field] !== undefined) {
      input.value = String(values[field]);
    }
  }

  const cacheCheck = document.getElementById('promptCachingEnabled');
  if (cacheCheck instanceof HTMLInputElement && values.promptCachingEnabled !== undefined) {
    cacheCheck.checked = values.promptCachingEnabled;
  }

  const cacheRateInput = document.getElementById('cacheHitRate');
  if (cacheRateInput instanceof HTMLInputElement && values.cacheHitRate !== undefined) {
    cacheRateInput.value = String(Math.round(values.cacheHitRate * 100));
  }

  const deferCheck = document.getElementById('deferLoadingEnabled');
  if (deferCheck instanceof HTMLInputElement && values.deferLoadingEnabled !== undefined) {
    deferCheck.checked = values.deferLoadingEnabled;
  }

  const deferRateInput = document.getElementById('deferLoadingReductionRate');
  if (
    deferRateInput instanceof HTMLInputElement &&
    values.deferLoadingReductionRate !== undefined
  ) {
    deferRateInput.value = String(Math.round(values.deferLoadingReductionRate * 100));
  }
}

function readInputFromForm() {
  const getVal = (id) => {
    const el = document.getElementById(id);
    return el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el.value : '';
  };
  const getChecked = (id) => {
    const el = document.getElementById(id);
    return el instanceof HTMLInputElement ? el.checked : false;
  };

  const payload = {
    modelId: getVal('modelId'),
    currency: getVal('currency'),
    fxRateEurPerUsd: state.defaultEurPerUsd,
    promptCachingEnabled: getChecked('promptCachingEnabled'),
    cacheHitRate: Number(getVal('cacheHitRate')) / 100,
    deferLoadingEnabled: getChecked('deferLoadingEnabled'),
    deferLoadingReductionRate: Number(getVal('deferLoadingReductionRate')) / 100
  };

  for (const field of NUMERIC_FIELDS) {
    payload[field] = Number(getVal(field));
  }

  return payload;
}

function syncToggleInputsState() {
  const cacheEnabled = document.getElementById('promptCachingEnabled');
  const cacheRate = document.getElementById('cacheHitRate');
  if (cacheEnabled instanceof HTMLInputElement && cacheRate instanceof HTMLInputElement) {
    cacheRate.disabled = !cacheEnabled.checked;
  }

  const deferEnabled = document.getElementById('deferLoadingEnabled');
  const deferRate = document.getElementById('deferLoadingReductionRate');
  if (deferEnabled instanceof HTMLInputElement && deferRate instanceof HTMLInputElement) {
    deferRate.disabled = !deferEnabled.checked;
  }
}

async function runSimulation() {
  syncToggleInputsState();
  const payload = readInputFromForm();
  const activeModel = state.models.find((m) => m.id === payload.modelId);
  renderModelPricingMeta(activeModel);

  try {
    const response = await fetch('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      renderErrorBanner(data.error ?? 'Revisa los valores introducidos.');
      return;
    }

    renderErrorBanner('');
    state.lastPayload = data;
    renderSimulationResult(data, (selectedModelId) => {
      applyValuesToForm({ modelId: selectedModelId });
      void runSimulation();
    });
  } catch {
    renderErrorBanner('No se pudo conectar con el motor de cálculo local.');
  }
}

function scheduleSimulation() {
  if (state.debounceTimer !== null) {
    window.clearTimeout(state.debounceTimer);
  }
  state.debounceTimer = window.setTimeout(() => {
    void runSimulation();
  }, 80);
}

async function copyTextWithFeedback(text, message) {
  const statusEl = document.getElementById('copy-status');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
    }
    if (statusEl) {
      statusEl.textContent = message;
    }
  } catch {
    if (statusEl) {
      statusEl.textContent = 'No se pudo copiar automáticamente; copia desde la barra de direcciones.';
    }
  }
}

async function bootstrap() {
  const response = await fetch('/api/models');
  const catalog = await response.json();
  state.models = catalog.models ?? [];
  state.defaultEurPerUsd = catalog.defaultEurPerUsd ?? 0.92;
  state.defaultInput = catalog.defaultInput ?? {};

  const badge = document.getElementById('verified-date-badge');
  if (badge && catalog.verifiedAt) {
    badge.textContent = `Tarifas verificadas ${catalog.verifiedAt}`;
  }

  const presetKey = readPresetFromUrl(window.location.search) ?? 'saas-b2b';
  const presetValues = PRESETS[presetKey] ?? PRESETS['saas-b2b'];
  const urlOverrides = readInputFromUrl(window.location.search);
  const mergedBase = {
    ...state.defaultInput,
    ...presetValues,
    ...urlOverrides
  };
  const initialModelId =
    mergedBase.modelId && state.models.some((m) => m.id === mergedBase.modelId)
      ? mergedBase.modelId
      : (state.models[0]?.id ?? 'gpt-6.3-astra');

  const modelSelect = document.getElementById('modelId');
  if (modelSelect instanceof HTMLSelectElement) {
    renderModelOptions(modelSelect, state.models, initialModelId);
  }

  applyValuesToForm({
    ...mergedBase,
    modelId: initialModelId
  });

  const form = document.getElementById('simulator-form');
  if (form) {
    form.addEventListener('input', scheduleSimulation);
    form.addEventListener('change', scheduleSimulation);
  }

  for (const btn of document.querySelectorAll('[data-preset]')) {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset');
      if (key && PRESETS[key]) {
        applyValuesToForm({ ...state.defaultInput, ...PRESETS[key] });
        void runSimulation();
      }
    });
  }

  const copyLinkBtn = document.getElementById('copy-link-btn');
  copyLinkBtn?.addEventListener('click', () => {
    if (!state.lastPayload) {
      return;
    }
    const shareUrl = buildShareUrl(window.location.href, state.lastPayload.simulation.input);
    window.history.replaceState({}, '', shareUrl);
    void copyTextWithFeedback(shareUrl, 'Enlace del escenario copiado al portapapeles.');
  });

  const copyMdBtn = document.getElementById('copy-markdown-btn');
  copyMdBtn?.addEventListener('click', () => {
    if (!state.lastPayload) {
      return;
    }
    const shareUrl = buildShareUrl(window.location.href, state.lastPayload.simulation.input);
    const md = buildMarkdownSummary(state.lastPayload.simulation, shareUrl);
    void copyTextWithFeedback(md, 'Resumen Markdown copiado al portapapeles.');
  });

  await runSimulation();
}

void bootstrap();
