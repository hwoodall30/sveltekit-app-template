<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import NotesPage from './_components/notes-page.svelte';
</script>

<svelte:head>
	<title>Notes</title>
	<meta name="description" content="Your notes." />
</svelte:head>

<svelte:boundary>
	<NotesPage />

	{#snippet pending()}
		<p>Loading notes...</p>
	{/snippet}

	<!-- eslint-disable-next-line @typescript-eslint/no-unused-vars -- Show a safe message instead of the rendering error. -->
	{#snippet failed(error, reset)}
		<div class="grid justify-items-start gap-2">
			<p>Unable to load notes.</p>
			<Button variant="outline" onclick={reset}>Try again</Button>
		</div>
	{/snippet}
</svelte:boundary>
