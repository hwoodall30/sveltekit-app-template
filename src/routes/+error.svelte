<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { APP_NAME } from '#lib/app-name.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';

	const notFound = $derived(page.status === 404);
	const title = $derived(notFound ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} · {APP_NAME}</title>
</svelte:head>

<main class="grid grid-cols-[minmax(0,28rem)] place-content-center p-4">
	<Empty.Root>
		<Empty.Header>
			<h1 class="text-xl font-semibold">{title}</h1>
			<Empty.Description>
				{notFound ? 'This page does not exist or has moved.' : page.error?.message}
			</Empty.Description>
			{#if page.error?.errorId}
				<p class="text-xs text-muted-foreground">Reference: {page.error.errorId}</p>
			{/if}
		</Empty.Header>
		<Empty.Content>
			<Button href={resolve('/(authenticated)')}>Go home</Button>
		</Empty.Content>
	</Empty.Root>
</main>
