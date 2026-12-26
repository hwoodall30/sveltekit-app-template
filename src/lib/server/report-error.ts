import { inspect } from 'node:util';
import { DrizzleQueryError } from 'drizzle-orm/errors';

const MAX_CAUSES = 5;

/**
 * Logs an unexpected failure and returns a short reference that finds it in the logs.
 * This is the one place to send errors to a monitoring service. Never throws.
 */
export function reportError(operation: string, error: unknown): string {
	const errorId = crypto.randomUUID().slice(0, 8);
	console.error(`[${errorId}] ${operation} failed\n${describe(error)}`);
	return errorId;
}

function describe(error: unknown, depth = 0): string {
	if (!(error instanceof Error)) return inspect(error, { depth: 2 });

	let text = error.stack ?? `${error.name}: ${error.message}`;
	// Drizzle puts query parameters, which can be user data or session tokens, in its message.
	if (error instanceof DrizzleQueryError) {
		text = text.replace(error.message, () => `Failed query: ${error.query}`);
	}
	if ('code' in error) text += `\n    code: ${String(error.code)}`;
	if (error.cause !== undefined && depth < MAX_CAUSES) {
		text += `\nCaused by: ${describe(error.cause, depth + 1)}`;
	}
	return text;
}
