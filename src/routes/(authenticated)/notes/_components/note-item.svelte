<script lang="ts">
	import TrashIcon from '@lucide/svelte/icons/trash-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { deleteNote } from '#lib/remote-functions/notes.remote.js';

	let { note }: { note: { id: string; title: string } } = $props();

	// Each row needs its own form instance so pending and error state stay separate.
	const remove = $derived(deleteNote.for(note.id));
</script>

<li class="rounded-lg border p-3">
	<form {...remove} class="flex items-center gap-2">
		<input {...remove.fields.id.as('hidden', note.id)} />
		<span class="min-w-0 flex-1 truncate">{note.title}</span>
		<Button
			type="submit"
			variant="ghost"
			size="icon"
			aria-label="Delete {note.title}"
			disabled={remove.pending > 0}
		>
			<TrashIcon />
		</Button>
	</form>
	<Field.Error errors={remove.fields.allIssues()} />
</li>
