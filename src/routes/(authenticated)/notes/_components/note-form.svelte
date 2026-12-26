<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { createNote } from '#lib/remote-functions/notes.remote.js';
	import { CreateNoteSchema } from '#lib/schemas/notes.js';

	// Includes form-level failures as well as problems with the title.
	const issues = $derived(createNote.fields.allIssues());
</script>

<form {...createNote.preflight(CreateNoteSchema)}>
	<Field.Field data-invalid={issues ? true : undefined}>
		<Field.Label for="note-title">Title</Field.Label>
		<div class="flex gap-2">
			<Input id="note-title" autocomplete="off" {...createNote.fields.title.as('text')} />
			<Button type="submit" disabled={createNote.pending > 0}>Add note</Button>
		</div>
		<Field.Error errors={issues} />
	</Field.Field>
</form>
