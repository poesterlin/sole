import { likedPlaylists } from '$lib/server/playlists';
import { playUris } from '$lib/server/player';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		return Response.json({ playlists: await likedPlaylists() }, {
			headers: { 'Cache-Control': 'no-store' }
		});
	} catch (error) {
		console.error('[liked-playlists] lookup failed', error);
		return Response.json({ error: 'Could not load liked playlists.' }, { status: 502 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	if (typeof body?.playlistId !== 'string' || !/^\d+$/.test(body.playlistId)) {
		return Response.json({ error: 'Invalid playlist ID.' }, { status: 400 });
	}
	try {
		const playlist = (await likedPlaylists()).find((item) => item.id === body.playlistId);
		if (!playlist) {
			return Response.json({ error: 'Playlist is no longer available or liked.' }, { status: 404 });
		}
		await playUris([`library://playlist/${playlist.id}`]);
		return Response.json({ success: true });
	} catch (error) {
		console.error('[liked-playlists] playback failed', error);
		return Response.json({ error: 'Could not start playlist.' }, { status: 502 });
	}
};
