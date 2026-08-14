// ponytail: fetch() on a blob: URL is the shortest way back to the bytes.

const blob_url_to_data_url = url =>
	fetch(url)
		.then(res => res.blob())
		.then(
			blob =>
				new Promise((resolve, reject) => {
					const reader = new FileReader();
					reader.onload = () => resolve(reader.result);
					reader.onerror = () => reject(reader.error);
					reader.readAsDataURL(blob);
				})
		)
		// A blob: URL is dead outside this page; if we can't read it,
		// keeping the original string is more honest than dropping it.
		.catch(() => url);

/**
 * Deep-copy `value`, replacing every `url: "blob:…"` with an inline
 * `data:` URI so the result is self-contained JSON.
 * `convert` is injectable for testing.
 */
export async function inline_blob_urls(value, convert = blob_url_to_data_url) {
	if (Array.isArray(value)) {
		return Promise.all(value.map(item => inline_blob_urls(item, convert)));
	}
	if (value && typeof value === 'object') {
		const entries = await Promise.all(
			Object.entries(value).map(async ([key, val]) => [
				key,
				key === 'url' &&
				typeof val === 'string' &&
				val.startsWith('blob:')
					? await convert(val)
					: await inline_blob_urls(val, convert)
			])
		);
		return Object.fromEntries(entries);
	}
	return value;
}

export const to_json = async data =>
	JSON.stringify(await inline_blob_urls(data), null, 2);

export function download_json(json) {
	const url = URL.createObjectURL(
		new Blob([json], { type: 'application/json' })
	);
	const a = document.createElement('a');
	a.href = url;
	a.download = `clipboard-${new Date()
		.toISOString()
		.replace(/[:.]/g, '-')}.json`;
	a.click();
	URL.revokeObjectURL(url);
}
