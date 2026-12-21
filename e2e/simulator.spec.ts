import { expect, test } from '@playwright/test';

test.describe('Simulador de Margen IA E2E', () => {
  test('renders explanatory landing page and navigates to /simulador with 11 models', async ({
    page
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Calcula si tu SaaS o agente de IA gana o pierde dinero/
      })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Abrir simulador →' }).first().click();
    await expect(page).toHaveURL(/\/simulador$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Simulador de Margen IA' })).toBeVisible();

    const modelOptions = page.locator('#modelId option');
    await expect(modelOptions).toHaveCount(11);
    await expect(page.locator('#modelId')).toContainText('Claude Opus 5.6');
    await expect(page.locator('#modelId')).toContainText('Gemini Helium');

    const tableRows = page.locator('#comparison-tbody tr');
    await expect(tableRows).toHaveCount(11);

    await expect(page.locator('#kpi-ai-cost')).not.toHaveText('—');
    await expect(page.locator('#kpi-gross-margin')).not.toHaveText('—');
  });

  test('loads ?preset=power-user and toggles Prompt Caching & defer_loading', async ({ page }) => {
    await page.goto('/simulador?preset=power-user');
    await expect(page.locator('#messagesPerDay')).toHaveValue('140');
    await expect(page.locator('#verdict-banner')).toHaveClass(/verdict-loss/);

    const savingsBefore = await page.locator('#kpi-savings').textContent();
    await page.locator('#promptCachingEnabled').uncheck();
    await page.locator('#deferLoadingEnabled').uncheck();

    await expect(page.locator('#kpi-savings')).not.toHaveText(savingsBefore ?? '');
    await expect(page.locator('#kpi-savings')).toContainText('0,00');
  });

  test('redirects legacy /?model=... links to /simulador and hydrates state', async ({ page }) => {
    await page.goto('/?model=gemini-4-neon&plan=49&msg=80');

    await expect(page).toHaveURL(/\/simulador\?model=gemini-4-neon&plan=49&msg=80$/);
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
