import { invalid } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { attempt } from '#lib/helpers/attempt.js';
import { CreateNoteSchema, DeleteNoteSchema } from '#lib/schemas/notes.js';
import { createNoteForUser, deleteNoteForUser, listNotes } from '#lib/server/notes.js';
import { guardQuery, requireAccess } from '#lib/server/remote-guards.js';
import { reportError } from '#lib/server/report-error.js';

export const getNotes = query(
	guardQuery(async (_: void, user) => {
		const result = await attempt(() => listNotes(user.id));
		if (result.error !== null) {
			reportError('notes.list', result.error);
			return { data: null, error: 'Unable to load notes.' } as const;
		}
		return result;
	})
);

export const createNote = form(CreateNoteSchema, async (input) => {
	const user = requireAccess();
	const result = await attempt(() => createNoteForUser(user.id, input));

	if (result.error !== null) {
		reportError('notes.create', result.error);
		// `invalid` keeps what the user typed; returning normally would reset the form.
		invalid('Unable to save note. Please try again.');
	}

	void getNotes().refresh();
});

export const deleteNote = form(DeleteNoteSchema, async ({ id }) => {
	const user = requireAccess();
	const result = await attempt(() => deleteNoteForUser(user.id, id));

	if (result.error !== null) {
		reportError('notes.delete', result.error);
		invalid('Unable to delete note. Please try again.');
	}
	if (!result.data) invalid('This note no longer exists.');

	void getNotes().refresh();
});
