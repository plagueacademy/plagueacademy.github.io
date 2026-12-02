// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// GitHub Pages address. With a repo named "plagueacademy.github.io" the site lives at
// https://plagueacademy.github.io/ and BASE stays '/'. With any other repo name, e.g. "lap-guide",
// set BASE to '/lap-guide'.
const GITHUB_USER = 'plagueacademy';
const BASE = '/';

const group = (directory, label, translations) => ({
	label,
	translations,
	items: [{ autogenerate: { directory } }],
});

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
				lt: { label: 'Lietuvių', lang: 'lt' },
				hu: { label: 'Magyar', lang: 'hu' },
				es: { label: 'Español', lang: 'es' },
				ko: { label: '한국어', lang: 'ko' },
			},
			customCss: ['./src/styles/theme.css'],
			components: {
				Header: './src/components/Header.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				ThemeProvider: './src/components/ThemeProvider.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
				MobileMenuFooter: './src/components/MobileMenuFooter.astro',
			},
			head: [{ tag: 'meta', attrs: { name: 'theme-color', content: '#171b1d' } }],
			// One sidebar group per folder in src/content/docs. Page order: `sidebar.order` in each page.
			sidebar: [
				group('alliance', 'Alliance', { ru: 'Альянс', lv: 'Alianse', lt: 'Aljansas', hu: 'Szövetség', es: 'Alianza', ko: '연맹' }),
				group('events', 'Events', { ru: 'События', lv: 'Notikumi', lt: 'Renginiai', hu: 'Események', es: 'Eventos', ko: '이벤트' }),
				group('heroes', 'Heroes', { ru: 'Герои', lv: 'Varoņi', lt: 'Herojai', hu: 'Hősök', es: 'Héroes', ko: '영웅' }),
				group('buildings', 'Buildings', { ru: 'Здания', lv: 'Ēkas', lt: 'Pastatai', hu: 'Épületek', es: 'Edificios', ko: '건물' }),
				group('research', 'Research', { ru: 'Исследования', lv: 'Pētniecība', lt: 'Tyrimai', hu: 'Kutatás', es: 'Investigación', ko: '연구' }),
				group('kingdom', 'Kingdom', { ru: 'Королевство', lv: 'Karaliste', lt: 'Karalystė', hu: 'Királyság', es: 'Reino', ko: '왕국' }),
			],
		}),
	],
});
