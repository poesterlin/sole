import { imageProxyPath, type MaImage } from './ma-library';
import { withMa } from './ma-client';

export async function savePlaylist(name: string, uris: string[]) {
	return withMa((call) => createPlaylistWithTracks(call, name, uris));
}

export async function createPlaylistWithTracks(
	call: (command: string, args?: Record<string, unknown>) => Promise<any>,
	name: string,
	uris: string[]
) {
	const playlist = await call('music/playlists/create_playlist', { name });
	const id = playlist?.item_id;
	if (id === undefined || id === null) {
		throw new Error('Music Assistant did not return a playlist ID');
	}
	try {
		await call('music/playlists/add_playlist_tracks', { db_playlist_id: id, uris });
	} catch (error) {
		throw new Error(`Playlist “${name}” was created, but adding tracks failed. Check it in Music Assistant before retrying. ${String(error)}`);
	}
	return { id: String(id), name: playlist.name ?? name, trackCount: uris.length };
}

export function likedPlaylists() {
	return withMa(readLikedPlaylists);
}

export async function readLikedPlaylists(
	call: (command: string, args?: Record<string, unknown>) => Promise<any>
) {
	const playlists: { id: string; name: string; cover?: string }[] = [];
	const limit = 500;
	for (let offset = 0; ; offset += limit) {
		const page = await call('music/playlists/library_items', {
			favorite: true, order_by: 'sort_name', limit, offset
		});
		if (!Array.isArray(page)) throw new Error('Invalid playlist response');
		for (const item of page) {
			if (item?.favorite === false || item?.available === false || !item?.name) continue;
			const id = String(item.item_id);
			if (!/^\d+$/.test(id)) continue;
			const images: MaImage[] = Array.isArray(item.metadata?.images) ? item.metadata.images : [];
			const cover = imageProxyPath(images.find((image) => image?.type === 'thumb'))
				?? imageProxyPath(item.image);
			playlists.push({ id, name: item.name, ...(cover ? { cover } : {}) });
		}
		if (page.length < limit) return playlists;
	}
}
