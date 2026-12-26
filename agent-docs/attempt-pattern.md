# Attempt Pattern

## Purpose and scope

Use `attempt` from `#lib/helpers/attempt.js` at recoverable operation boundaries throughout the app: server I/O, remote query/command operations, browser APIs, parsing untrusted data, and client event handlers. Every captured failure needs an explicit outcome: return a safe failure, show recovery UI, retry deliberately, or propagate to the appropriate error boundary.

Wrap the smallest operation whose failure you can meaningfully handle. Pure calculations, ordinary state assignments, and functions that already return a handled result do not need another wrapper. Catching an error does not validate input, authorize access, roll back writes, or make an operation safe by itself.

[feature-pattern.md](feature-pattern.md) owns feature data flow and guarded query composition. [auth-pattern.md](auth-pattern.md) owns authentication and authorization. Their framework control flow remains outside `attempt`.

## Helper contract

The implementation is [src/lib/helpers/attempt.ts](../src/lib/helpers/attempt.ts). It accepts synchronous callbacks and callbacks returning a Promise or thenable, and infers the data type:

```ts
import { attempt } from '#lib/helpers/attempt.js';

const parsed = attempt((): unknown => JSON.parse(input));
const loaded = await attempt(() => fetch(url));
```

| Outcome        | Result                         |
| -------------- | ------------------------------ |
| Success        | `{ data: value, error: null }` |
| Caught failure | `{ data: null, error: Error }` |

Select the failure branch with `result.error !== null`, then use `result.data`. Truthiness checks on `data` misclassify valid values such as `0`, `false`, or an empty string.

- A thrown `Error` is returned unchanged, with its class, stack, and cause.
- Any other thrown value is kept as the `cause` of a new `Error`. SvelteKit's `HttpError` is not an `Error`, so check a rejected remote call with `isHttpError(result.error.cause, 401)`.
- Annotate callbacks that return `any`, as with `JSON.parse` above; otherwise TypeScript selects the async signature.

## Server operations and safe responses

Authenticate, validate input, and enforce authorization before entering an operation callback. Keep `redirect(...)`, SvelteKit `error(...)`, and framework validation outside it, including in functions called by the callback. `attempt` cannot distinguish those thrown signals from ordinary failures.

Use the helper around persistence or external-service work. Convert internal errors into a fixed, feature-specific public message at the server response boundary. Return only serializable data needed by the client. Raw database, provider, and network error text can expose implementation details or sensitive information.

```ts
// Illustrative remote handler body after authorization; service/type are placeholders.
const result = await attempt(() => saveItemForUser(user.id, input));

if (result.error !== null) {
	reportError('items.save', result.error);
	return { data: null, error: 'Unable to save item.' } as const;
}

return result;
```

`attempt` does not log. Before replacing an unexpected error with a public message, call `reportError('<feature>.<operation>', result.error)` from `#lib/server/report-error.js`. It logs the stack and causes, omits Drizzle's query parameters, and is the one place to add a monitoring service. Never return `result.error` itself or its message to the browser. Do not put credentials or personal data in messages you throw.

Errors nobody catches reach `handleError` in `src/hooks.server.ts`, which reports them and gives the user a safe message with a reference to the log entry. `src/routes/+error.svelte` displays it. Deliberate `error(...)` calls and 404s are not logged, so report the underlying failure before raising one.

For `fetch`, check `response.ok` explicitly: HTTP failure statuses do not reject the Promise. Validate parsed response data before treating it as a domain type. A successful `attempt` only means the callback completed without throwing.

Let inner services throw ordinary operation errors and convert them once at the boundary that owns the response. When calling an existing result-returning operation, inspect its result directly; wrapping it again creates a second result layer rather than handling its failure.

## Initial page loading

Await initial remote data in the child component enclosed by the route's boundary, as described in the feature pattern. A remote call may reject for transport or framework reasons, or resolve with an operation failure. Handle the returned result explicitly; let rejected initial calls reach the boundary.

```ts
const result = await getItems(); // illustrative query
if (result.error !== null) throw new Error(result.error);
// Use result.data only after the failure check.
```

Use generic public wording in failed UI. A boundary provides recovery UI; it does not replace server authorization or error sanitization.

## Client events and mutations

Event handlers own their failures; rendering boundaries do not catch event-handler errors. For a remote call that returns a result, distinguish a rejected call from a returned operation failure. An outer `attempt` is useful here specifically for the transport failure; inspect both layers.

```ts
// Illustrative component handler; saveItem returns the server result envelope.
async function handleSave() {
	if (saving) return;
	saving = true;
	saveError = null;

	try {
		const call = await attempt(() => saveItem(input));
		if (call.error !== null) {
			saveError = 'Unable to reach the server. Please try again.';
			return;
		}

		const result = call.data;
		if (result.error !== null) {
			saveError = result.error; // server-sanitized public message
			return;
		}

		// Reconcile local state and refresh affected queries after confirmed success.
	} finally {
		saving = false;
	}
}
```

For protected remote calls, integrate the auth pattern's expired-session handling before treating a rejection as a generic connectivity failure. Browser APIs such as clipboard or storage can use the same operation-boundary approach with an appropriate visible fallback. Keep user edits available when a save fails. Handle failures from subsequent refresh/reconciliation work as well; report a refresh failure separately from an already successful write.

Use `finally` for cleanup such as saving flags and resource release. Traditional `try`/`catch` remains appropriate when error identity, framework signals, or cleanup require it; `attempt` is a result-handling tool, not a replacement for all exception handling.

## Recovery and side effects

Await operations whose outcomes matter. For intentionally detached work, attach an explicit failure handler; a discarded result silently hides failure. For independent work run in parallel, inspect every result rather than accepting partial success implicitly.

Retry only when the failure is recoverable and the operation is safe to repeat. A network failure can occur after a server write succeeded; use an idempotency strategy or reconcile server state before repeating a mutation. Use database transactions for multi-step writes that must succeed together. `attempt` supplies neither retries nor atomicity.

When adding or changing a failure path, verify its visible outcome, loading-state cleanup, preservation of edits, safe public message, and server-side permissions. Exercise both returned failures and rejected calls when both can occur.
