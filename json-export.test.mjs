import test from 'node:test';
import assert from 'node:assert/strict';
import { inline_blob_urls } from './json-export.mjs';

const fake_convert = async url => `data:image/png;base64,FAKE(${url})`;

test('replaces blob: URLs at any depth, leaves everything else alone', async () => {
	const input = {
		type: 'DataTransfer',
		types: [{ type: 'text/plain', data: 'hello' }],
		items: [
			{
				kind: 'file',
				type: 'image/png',
				as_string_or_file: {
					name: 'cat.png',
					size: 12,
					type: 'image/png',
					url: 'blob:https://example.com/abc'
				}
			}
		],
		files: null
	};

	const out = await inline_blob_urls(input, fake_convert);

	assert.equal(
		out.items[0].as_string_or_file.url,
		'data:image/png;base64,FAKE(blob:https://example.com/abc)'
	);
	assert.equal(out.items[0].as_string_or_file.name, 'cat.png');
	assert.equal(out.types[0].data, 'hello');
	assert.equal(out.files, null);
	// input must not be mutated: the page still renders from it
	assert.equal(
		input.items[0].as_string_or_file.url,
		'blob:https://example.com/abc'
	);
	// and the whole thing round-trips through JSON
	assert.ok(JSON.parse(JSON.stringify(out)));
});

test('leaves non-blob urls untouched', async () => {
	const out = await inline_blob_urls(
		{ url: 'https://example.com/cat.png' },
		fake_convert
	);
	assert.equal(out.url, 'https://example.com/cat.png');
});
