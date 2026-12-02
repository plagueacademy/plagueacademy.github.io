# Last Asylum: Plague Guide

Tips & tricks for our alliance in **English, Russian, Latvian, Hungarian, Spanish and Korean**.
Built with [Astro Starlight](https://starlight.astro.build), hosted on GitHub Pages.

## Adding or changing a tip

1. Write it in English as a Markdown file in `src/content/docs/guides/`, e.g. `heroes.md`:

   ```md
   ---
   title: Best hero lineups
   description: Which heroes to put together.
   ---

   Your tip here…
   ```

2. Preview it: `npm run dev` → http://localhost:4321
3. Translate it (see below), then commit and push. The site updates itself a minute later.

Pages that aren't translated yet show the English version with a notice.

## Translating

```sh
export ANTHROPIC_API_KEY=sk-ant-...   # once per terminal
npm run translate                     # only new/changed pages
npm run translate -- --dry-run        # see what would be translated
npm run translate -- --lang ko        # just one language
```

The script sends each changed English page to Claude (`claude-opus-5-5`) and writes the result to
`src/content/docs/<lang>/…`. `translations.lock.json` remembers which English version each
translation was made from. **Commit it**, otherwise everything is retranslated next time.

- **Fixing a bad translation:** just edit the file in its language folder. It's only overwritten
  when the English page changes (or with `--force`).
- **Game terms:** fill in `glossary.json` with the names the game shows in each language
  (switch the game's language to look them up). Terms without an entry stay in English.
- Ask one fluent member per language to check the first translations.

## Publishing (first time)

1. Create a repo on the `plagueacademy` GitHub account.
   - Named **`plagueacademy.github.io`** → site at `https://plagueacademy.github.io/` (no config change).
   - Any other name, e.g. `lap-guide` → set `BASE = '/lap-guide'` in `astro.config.mjs`.
2. Push this folder to `main`.
3. On GitHub: **Settings → Pages → Source → GitHub Actions**.

`.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.
Translation never runs on GitHub, only on your machine.

## Adding a language

1. Add it to `locales` in `astro.config.mjs` (and the sidebar `translations`).
2. Add it to `LANGS` in `scripts/translate.mjs`.
3. Add a column for it in `glossary.json`, then run `npm run translate`.
