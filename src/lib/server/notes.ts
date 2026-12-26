import { and, desc, eq } from 'drizzle-orm';
import { db } from './db/index.js';
import { note } from './db/schema.js';

// Every operation is scoped to the owner inside the query itself.

export function listNotes(userId: string) {
	return db
		.select({ id: note.id, title: note.title })
		.from(note)
		.where(eq(note.userId, userId))
		.orderBy(desc(note.createdAt));
}

export async function createNoteForUser(userId: string, input: { title: string }) {
	await db.insert(note).values({ title: input.title, userId });
}

/** Returns whether a note was deleted. Another user's note looks the same as a missing one. */
export async function deleteNoteForUser(userId: string, id: string) {
	const deleted = await db
		.delete(note)
		.where(and(eq(note.id, id), eq(note.userId, userId)))
		.returning({ id: note.id });
	return deleted.length > 0;
}
