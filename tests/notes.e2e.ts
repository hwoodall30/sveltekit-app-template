import { expect, signedOutTest, test, type Page } from './fixtures.js';

const notes = (page: Page) => page.getByRole('list', { name: 'Notes' }).getByRole('listitem');

async function addNote(page: Page, title: string) {
	await page.getByLabel('Title').fill(title);
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(notes(page).filter({ hasText: title })).toBeVisible();
}

signedOutTest('signed-out visitors cannot open notes', async ({ page }) => {
	await page.goto('/notes');
	await expect(page).toHaveURL('/login');
});

test('notes can be added and deleted, and persist', async ({ page }) => {
	await page.goto('/notes');
	await expect(page.getByText('No notes yet')).toBeVisible();

	await addNote(page, 'First');
	await expect(page.getByLabel('Title')).toHaveValue('');
	await addNote(page, 'Second');
	await page.reload();
	await expect(notes(page)).toHaveText(['Second', 'First']);

	await page.getByRole('button', { name: 'Delete First' }).click();
	await expect(notes(page)).toHaveText(['Second']);
	await page.reload();
	await expect(notes(page)).toHaveText(['Second']);
});

test('a blank title is rejected', async ({ page }) => {
	await page.goto('/notes');
	await page.getByLabel('Title').fill('   ');
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByRole('alert')).toHaveText('Enter a title.');
	await expect(page.getByText('No notes yet')).toBeVisible();
});

test("users cannot see or delete each other's notes", async ({ page, browser, createSession }) => {
	await page.goto('/notes');
	await addNote(page, 'Private');
	const privateId = await notes(page).locator('input[type="hidden"]').inputValue();

	const other = await browser.newContext();
	await other.addCookies((await createSession()).cookies);
	const otherPage = await other.newPage();
	await otherPage.goto('/notes');
	await expect(otherPage.getByText('No notes yet')).toBeVisible();

	// Submit the first user's note ID from the second user's own delete form.
	await addNote(otherPage, 'Mine');
	await notes(otherPage)
		.locator('input[type="hidden"]')
		.evaluate((input: HTMLInputElement, id) => (input.value = id), privateId);
	await otherPage.getByRole('button', { name: 'Delete Mine' }).click();
	await expect(otherPage.getByRole('alert')).toHaveText('This note no longer exists.');
	await other.close();

	await page.reload();
	await expect(notes(page)).toHaveText(['Private']);
});
