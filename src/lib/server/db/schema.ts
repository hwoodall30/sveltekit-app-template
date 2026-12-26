import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema.js';

// Add app tables here. User-owned tables need an indexed, non-null `userId` that references
// `user.id` with `onDelete: 'cascade'`.
export * from './auth-schema.js';

/** Example feature; see "Example feature" in agent-docs/feature-pattern.md. */
export const note = pgTable(
	'note',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [index('note_userId_createdAt_idx').on(table.userId, table.createdAt)]
);
