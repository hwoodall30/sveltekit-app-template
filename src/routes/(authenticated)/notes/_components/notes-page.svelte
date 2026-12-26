<script lang="ts">
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { getNotes } from '#lib/remote-functions/notes.remote.js';
	import NoteForm from './note-form.svelte';
	import NoteItem from './note-item.svelte';

	const result = $derived(await getNotes());
	const notes = $derived.by(() => {
		// Reaches the failed snippet in +page.svelte.
		if (result.error !== null) throw new Error(result.error);
		return result.data;
	});
</script>

<div class="grid max-w-xl grid-cols-[minmax(0,1fr)] content-start gap-6">
	<h1 class="text-2xl font-semibold">Notes</h1>
	<NoteForm />

	{#if notes.length > 0}
		<ul class="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label="Notes">
			{#each notes as note (note.id)}
				<NoteItem {note} />
			{/each}
		</ul>
	{:else}
		<Empty.Root>
			<Empty.Header>
				<Empty.Title>No notes yet</Empty.Title>
				<Empty.Description>Add your first note above.</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/if}
</div>
