// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// GitHub Pages address. With a repo named "plagueacademy.github.io" the site lives at
// https://plagueacademy.github.io/ and BASE stays '/'. With any other repo name, e.g. "lap-guide",
// set BASE to '/lap-guide'.
const GITHUB_USER = 'plagueacademy';
const BASE = '/';

export default defineConfig({
	site: `https://${GITHUB_USER}.github.io`,
	base: BASE,
	integrations: [
		starlight({
			title: 'Last Asylum: Plague Guide',
			// English lives at the root (/guides/...); other languages get a prefix (/ru/guides/...).
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				ru: { label: 'Русский', lang: 'ru' },
				lv: { label: 'Latviešu', lang: 'lv' },
				hu: { label: 'Magyar', lang: 'hu' },
				es: { label: 'Español', lang: 'es' },
				ko: { label: '한국어', lang: 'ko' },
			},
			social: [
				{ icon: 'github', label: 'GitHub', href: `https://github.com/${GITHUB_USER}` },
			],
			sidebar: [
				{
					label: 'Guides',
					translations: {
						ru: 'Гайды',
						lv: 'Ceļveži',
						hu: 'Útmutatók',
						es: 'Guías',
						ko: '가이드',
					},
					items: [{ autogenerate: { directory: 'guides' } }],
				},
			],
		}),
	],
});
