import type { Component } from 'svelte';
import type { RouteId } from '$app/types';
import FolderIcon from '@lucide/svelte/icons/folder';
import HouseIcon from '@lucide/svelte/icons/house';
import NotebookIcon from '@lucide/svelte/icons/notebook';
import SettingsIcon from '@lucide/svelte/icons/settings';

type NavRoute = Exclude<Extract<RouteId, `/(authenticated)${string}`>, `${string}[${string}`>;
type NavLink = { title: string; /** Omit for a placeholder link. */ route?: NavRoute };
export type NavItem = NavLink & { icon: Component; items?: NavLink[] };

// Library and Settings are placeholder navigation until those routes exist.
export const navItems: NavItem[] = [
	{ title: 'Home', icon: HouseIcon, route: '/(authenticated)' },
	{ title: 'Notes', icon: NotebookIcon, route: '/(authenticated)/notes' },
	{
		title: 'Library',
		icon: FolderIcon,
		items: [{ title: 'All items' }, { title: 'Recent' }, { title: 'Archived' }]
	},
	{
		title: 'Settings',
		icon: SettingsIcon,
		items: [{ title: 'General' }, { title: 'Account' }]
	}
];
