export type AttemptSuccess<T> = { data: T; error: null };
export type AttemptFailure = { data: null; error: Error };
export type AttemptResult<T> = AttemptSuccess<T> | AttemptFailure;

/**
 * Runs an operation and returns its outcome instead of throwing. Thrown `Error`s are returned
 * unchanged; anything else, including SvelteKit's `HttpError`, becomes the `cause` of a new `Error`.
 */
export function attempt<T>(operation: () => PromiseLike<T>): Promise<AttemptResult<T>>;
export function attempt<T>(operation: () => T): AttemptResult<T>;
export function attempt<T>(
	operation: () => T | PromiseLike<T>
): AttemptResult<T> | Promise<AttemptResult<T>> {
	try {
		const result = operation();
		return isPromiseLike(result) ? Promise.resolve(result).then(success, failure) : success(result);
	} catch (thrown) {
		return failure(thrown);
	}
}

function success<T>(data: T): AttemptSuccess<T> {
	return { data, error: null };
}

function failure(thrown: unknown): AttemptFailure {
	const error =
		thrown instanceof Error ? thrown : new Error('A non-Error value was thrown', { cause: thrown });
	return { data: null, error };
}

function isPromiseLike<T>(value: T | PromiseLike<T>): value is PromiseLike<T> {
	return (
		value !== null &&
		(typeof value === 'object' || typeof value === 'function') &&
		'then' in value &&
		typeof value.then === 'function'
	);
}
