#!/usr/bin/env node
// Translates the English pages in src/content/docs into every other site language with Claude.
//
//   npm run translate                 translate new or changed pages
//   npm run translate -- --lang ru    only one language
//   npm run translate -- --dry-run    list what would be translated, call nothing
//   npm run translate -- --force      retranslate everything (overwrites hand edits!)
//
// Needs ANTHROPIC_API_KEY (or an `ant auth login` profile).
// A page is retranslated only when its English source changed since the last run
// (tracked in translations.lock.json), so hand-fixed translations survive.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import matter from 'gray-matter';
import yaml from 'js-yaml';
import Anthropic from '@anthropic-ai/sdk';

const LANGS = {
	ru: 'Russian',
	lv: 'Latvian',
	lt: 'Lithuanian',
	hu: 'Hungarian',
	es: 'Spanish',
	ko: 'Korean',
};
const DOCS = 'src/content/docs';
const LOCK = 'translations.lock.json';
const GLOSSARY = 'glossary.json';
const MODEL = 'claude-opus-5-5';
const CONCURRENCY = 3;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const force = args.includes('--force');
const langArg = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null;
if (langArg && !LANGS[langArg]) {
	console.error(`Unknown language "${langArg}". Use one of: ${Object.keys(LANGS).join(', ')}`);
	process.exit(1);
}
const targetLangs = langArg ? [langArg] : Object.keys(LANGS);

const readJson = (file, fallback) =>
	fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
const lock = readJson(LOCK, {});
const glossary = readJson(GLOSSARY, { terms: {} }).terms ?? {};

// English source pages: everything under DOCS except the language folders.
function englishPages(dir = DOCS) {
	const out = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		const rel = path.relative(DOCS, full);
		if (entry.isDirectory()) {
			if (dir === DOCS && LANGS[entry.name]) continue;
			out.push(...englishPages(full));
		} else if (/\.mdx?$/.test(entry.name)) {
			out.push(rel);
		}
	}
	return out;
}

function glossaryFor(lang) {
	const lines = Object.entries(glossary)
		.filter(([, names]) => names?.[lang])
		.map(([en, names]) => `- "${en}" → "${names[lang]}"`);
	return lines.length ? lines.join('\n') : '(no entries)';
}

const OUTPUT_SCHEMA = {
	type: 'object',
	properties: {
		title: { type: 'string' },
		description: { type: 'string' },
		body: { type: 'string' },
		hero_title: { type: 'string' },
		hero_tagline: { type: 'string' },
	},
	required: ['title', 'description', 'body', 'hero_title', 'hero_tagline'],
	additionalProperties: false,
};

let client = null;

async function translate(lang, page) {
	const system = `You translate pages of a fan-made tips guide for the mobile game "Last Asylum: Plague" from English into ${LANGS[lang]}.
The readers are alliance members who play the game in ${LANGS[lang]}, so game terms must match what the game shows them.

Glossary (official in-game names; always use these exactly):
${glossaryFor(lang)}

Game terms that are not in the glossary (hero, building, event and item names) stay in English.
Keep the Markdown structure exactly: headings, lists, tables, bold/italics, links (translate link text, never URLs), images, code, and any HTML or MDX components and their props.
Keep Starlight asides (:::tip, :::note, :::danger[Title], closing :::) on their own lines; translate only the title inside the brackets. Drop HTML comments (<!-- ... -->); they are notes for editors.
Write naturally, the way a fluent player would explain it. Do not add or drop content.
Return the translated title, description, body, hero title and hero tagline. Return an empty string for any of them that is empty.`;

	const user = `Title: ${page.data.title ?? ''}
Description: ${page.data.description ?? ''}
Hero title: ${page.data.hero?.title ?? ''}
Hero tagline: ${page.data.hero?.tagline ?? ''}

Body:
${page.content}`;

	const stream = client.beta.messages.stream({
		model: MODEL,
		max_tokens: 32000,
		betas: ['server-side-fallback-2026-07-01'],
		fallbacks: 'default',
		output_config: {
			effort: 'medium',
			format: { type: 'json_schema', schema: OUTPUT_SCHEMA },
		},
		system,
		messages: [{ role: 'user', content: user }],
	});
	const message = await stream.finalMessage();

	if (message.stop_reason === 'refusal') {
		throw new Error(`model declined (${message.stop_details?.category ?? 'no category'})`);
	}
	if (message.stop_reason === 'max_tokens') {
		throw new Error('output was cut off (page too long)');
	}
	const text = message.content.find((b) => b.type === 'text')?.text;
	if (!text) throw new Error('no text in response');
	return JSON.parse(text);
}

function render(lang, page, result) {
	// Keep the English frontmatter (sidebar order, template, ...) and swap in the translations.
	// Title and description are always written as quoted strings so a ":" can't break the YAML.
	const { title, description, ...rest } = structuredClone(page.data);
	if (rest.hero) {
		if (result.hero_title) rest.hero.title = result.hero_title;
		if (result.hero_tagline) rest.hero.tagline = result.hero_tagline;
	}
	let fm = `title: ${JSON.stringify(result.title)}\n`;
	if (description !== undefined || result.description) {
		fm += `description: ${JSON.stringify(result.description)}\n`;
	}
	if (Object.keys(rest).length) fm += yaml.dump(rest);
	// Internal links like (/events/) must point at the same language: (/ru/events/).
	const body = result.body.trim().replace(/\]\(\/(?!\/)/g, `](/${lang}/`);
	return `---\n${fm}---\n\n${body}\n`;
}

// Build the job list.
const jobs = [];
for (const rel of englishPages()) {
	const raw = fs.readFileSync(path.join(DOCS, rel), 'utf8');
	const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
	const page = matter(raw);
	for (const lang of targetLangs) {
		const target = path.join(DOCS, lang, rel);
		const known = lock[rel]?.[lang];
		if (!force && fs.existsSync(target)) {
			if (known === hash) continue; // up to date
			if (known === undefined) {
				// Translated by hand before the lock existed: adopt it as current.
				(lock[rel] ??= {})[lang] = hash;
				continue;
			}
		}
		jobs.push({ rel, lang, hash, page, target });
	}
}

if (!jobs.length) {
	console.log('Everything is up to date.');
} else if (dryRun) {
	for (const j of jobs) console.log(`would translate ${j.rel} → ${j.lang}`);
} else {
	client = new Anthropic();
	let failed = 0;
	const queue = [...jobs];
	const worker = async () => {
		for (let job = queue.shift(); job; job = queue.shift()) {
			try {
				const result = await translate(job.lang, job.page);
				fs.mkdirSync(path.dirname(job.target), { recursive: true });
				fs.writeFileSync(job.target, render(job.lang, job.page, result));
				(lock[job.rel] ??= {})[job.lang] = job.hash;
				console.log(`✓ ${job.rel} → ${job.lang}`);
			} catch (err) {
				failed++;
				console.error(`✗ ${job.rel} → ${job.lang}: ${err.message}`);
			}
		}
	};
	await Promise.all(Array.from({ length: CONCURRENCY }, worker));
	if (failed) process.exitCode = 1;
	console.log(`\nDone: ${jobs.length - failed} translated, ${failed} failed.`);
}

if (!dryRun) {
	fs.writeFileSync(LOCK, JSON.stringify(lock, null, 2) + '\n');
}
