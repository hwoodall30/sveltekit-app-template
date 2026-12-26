import { describe, expect, it } from 'vitest';
import { attempt } from './attempt.js';

describe('attempt', () => {
	it.each([0, '', false, null, undefined])('returns the sync and async value %j', async (value) => {
		expect(attempt(() => value)).toEqual({ data: value, error: null });
		expect(await attempt(async () => value)).toEqual({ data: value, error: null });
	});

	it('returns the same Error for a sync throw and an async rejection', async () => {
		const error = new TypeError('broken');
		const sync = attempt((): unknown => {
			throw error;
		});
		const async = await attempt(() => Promise.reject(error));
		expect(sync.data).toBeNull();
		expect(sync.error).toBe(error);
		expect(async.data).toBeNull();
		expect(async.error).toBe(error);
	});

	it.each([undefined, null, 'text', { status: 401 }, Object.create(null)])(
		'wraps a thrown non-Error value and keeps it as the cause',
		async (thrown) => {
			const sync = attempt((): unknown => {
				throw thrown;
			});
			const async = await attempt(() => Promise.reject(thrown));
			for (const { error } of [sync, async]) {
				expect(error).toBeInstanceOf(Error);
				expect(error?.cause).toBe(thrown);
			}
		}
	);

	it('awaits any thenable, such as a Drizzle query', async () => {
		const thenable: PromiseLike<number> = {
			then: (resolve, reject) => Promise.resolve(1).then(resolve, reject)
		};
		expect(await attempt(() => thenable)).toEqual({ data: 1, error: null });
	});
});
