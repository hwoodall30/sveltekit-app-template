import { expect, signedOutTest } from './fixtures.js';

signedOutTest('unknown pages show a not-found page with a way home', async ({ page }) => {
	const response = await page.goto('/does-not-exist');
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Page not found', level: 1 })).toBeVisible();
	await page.getByRole('link', { name: 'Go home' }).click();
	await expect(page).toHaveURL('/login');
});
