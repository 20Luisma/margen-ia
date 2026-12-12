import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_EUR_PER_USD,
  MODEL_CATALOG,
  PRICING_VERIFIED_DATE,
  getModelById,
  listModels
} from '../../src/domain/models.js';

describe('Model catalog', () => {
  it('contains 8 verified models with unique IDs and valid HTTPS pricing links', () => {
    const models = listModels();
    assert.equal(models.length, 8);
    assert.ok(DEFAULT_EUR_PER_USD > 0);

    const ids = new Set(models.map((m) => m.id));
    assert.equal(ids.size, models.length);

    for (const model of models) {
      assert.ok(model.inputPerMillionUsd > 0);
      assert.ok(model.cachedInputPerMillionUsd > 0);
      assert.ok(model.cachedInputPerMillionUsd < model.inputPerMillionUsd);
      assert.ok(model.outputPerMillionUsd > 0);
      assert.equal(model.pricingUrl.startsWith('https://'), true);
      assert.equal(model.verifiedAt, PRICING_VERIFIED_DATE);
      assert.ok(model.notes.length > 5);
    }
  });

  it('finds known models and returns undefined for unknown IDs', () => {
    const astra = getModelById('gpt-6.3-astra');
    assert.ok(astra);
    assert.equal(astra.outputPerMillionUsd, 40);
    assert.equal(astra.longContextThresholdTokens, 272_000);
    assert.equal(MODEL_CATALOG[0]?.id, 'gpt-6.3-astra');
    assert.equal(getModelById('non-existent-model'), undefined);
  });
});
