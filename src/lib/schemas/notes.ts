import * as v from 'valibot';

// Shared with the browser for preflight validation; remote files cannot export schemas.
export const CreateNoteSchema = v.object({
	title: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty('Enter a title.'),
		v.maxLength(200, 'Use at most 200 characters.')
	)
});

export const DeleteNoteSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
