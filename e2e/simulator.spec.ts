import { expect, test } from '@playwright/test';

test.describe('Simulador de Margen IA E2E', () => {
  test('renders initial simulator, 8 models, and comparison table', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Simulador de Margen IA/);
    await expect(page.getByRole('heading', { level: 1, name: 'Simulador de Margen IA' })).toBeVisible();

    const modelOptions = page.locator('#modelId option');
    await expect(modelOptions).toHaveCount(8);

    const tableRows = page.locator('#comparison-tbody tr');
    await expect(tableRows).toHaveCount(8);

    await expect(page.locator('#kpi-ai-cost')).not.toHaveText('—');
    await expect(page.locator('#kpi-gross-margin')).not.toHaveText('—');
  });

  test('applies presets and toggles Prompt Caching & defer_loading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#kpi-gross-margin')).not.toHaveText('—');

    await page.getByRole('button', { name: 'Power user · Persistent Mode' }).click();
    await expect(page.locator('#messagesPerDay')).toHaveValue('140');
    await expect(page.locator('#verdict-banner')).toHaveClass(/verdict-loss/);

    const savingsBefore = await page.locator('#kpi-savings').textContent();
    await page.locator('#promptCachingEnabled').uncheck();
    await page.locator('#deferLoadingEnabled').uncheck();

    await expect(page.locator('#kpi-savings')).not.toHaveText(savingsBefore ?? '');
    await expect(page.locator('#kpi-savings')).toContainText('0,00');
  });

  test('hydrates state from URL query parameters', async ({ page }) => {
    await page.goto('/?model=gemini-4-neon&plan=49&msg=80');

    await expect(page.locator('#modelId')).toHaveValue('gemini-4-neon');
    await expect(page.locator('#monthlyPrice')).toHaveValue('49');
    await expect(page.locator('#messagesPerDay')).toHaveValue('80');
    await expect(page.locator('#verdict-subtitle')).toContainText('Gemini 4 Neon');
  });

  test('returns clean 404 and 400 on negative API paths', async ({ request }) => {
    const notFound = await request.get('/api/no-existe');
    expect(notFound.status()).toBe(404);

    const invalidPayload = await request.post('/api/simulate', {
      data: { modelId: 'invalido' }
    });
    expect(invalidPayload.status()).toBe(400);
  });
});
