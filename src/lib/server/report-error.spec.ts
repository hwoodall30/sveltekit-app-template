import { DrizzleQueryError } from 'drizzle-orm/errors';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportError } from './report-error.js';

const log = vi.spyOn(console, 'error');
const logged = () => log.mock.calls.flat().join('\n');

describe('reportError', () => {
	beforeEach(() => {
		log.mockReset().mockImplementation(() => {});
	});
	afterEach(() => {
		expect(log).toHaveBeenCalledTimes(1);
	});

	it('logs the operation, stack, and causes under the returned reference', () => {
		const id = reportError('notes.list', new Error('outer', { cause: new Error('inner') }));
		expect(id).toMatch(/^[0-9a-f]{8}$/);
		expect(logged()).toContain(`[${id}] notes.list failed`);
		expect(logged()).toContain('report-error.spec.ts');
		expect(logged()).toMatch(/outer[\s\S]*Caused by: Error: inner/);
	});

	it('leaves out query parameters but keeps the query and database error', () => {
		const cause = Object.assign(new Error('relation does not exist'), { code: '42P01' });
		const query = new DrizzleQueryError('select $1', ['private-value'], cause);
		reportError('notes.list', new Error('wrapper', { cause: query }));
		expect(logged()).toContain('Failed query: select $1');
		expect(logged()).toContain('relation does not exist');
		expect(logged()).toContain('code: 42P01');
		expect(logged()).not.toContain('private-value');
	});

	it('handles a cause that is not an Error', () => {
		reportError('odd', new Error('outer', { cause: Object.create(null) }));
		expect(logged()).toContain('Caused by: [Object: null prototype] {}');
	});

	it('stops at a circular cause', () => {
		const circular = new Error('loop');
		circular.cause = circular;
		reportError('odd', circular);
		expect(logged()).toContain('loop');
	});
});
