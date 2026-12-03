# Last Asylum: Plague Guide

Tips & tricks for our alliance in **English, Russian, Latvian, Lithuanian, Hungarian, Spanish and Korean**.
Built with [Astro Starlight](https://starlight.astro.build), hosted on GitHub Pages.

## Adding or changing a tip

1. Write it in English as a Markdown file in the folder of its menu section:

   | Folder in `src/content/docs/` | Menu section |
   |---|---|
   | `alliance/` | Alliance |
   | `events/` | Events |
   | `heroes/` | Heroes |
   | `buildings/` | Buildings |
   | `research/` | Research |
   | `kingdom/` | Kingdom |

   For example `src/content/docs/events/apex-arena.md`:

   ```md
   ---
   title: "Apex Arena"
   description: "Tips for the weekly arena."
   sidebar:
     order: 7
   ---

   Your tip here…
   ```

   Put titles and descriptions in quotes. `order` sets the position in the menu.
   To add a whole new menu section, add a `group(...)` line in `astro.config.mjs`.

2. Preview it: `npm run dev` → http://localhost:4321
3. Translate it (see below), then commit and push. The site updates itself a minute later.

Pages that aren't translated yet show the English version with a notice.

## Images and screenshots

1. Put the file in `src/images/` (subfolders are fine), e.g. `src/images/events/duel-day-2.png`.
2. Use it in a page with the `@images/` path:

   ```md
   ![Alliance Duel Day 2 points screen](@images/events/duel-day-2.png)

   *Caption text goes here (optional).*
   ```

Always use `@images/…`, never `./`. The same line then works in every language after translation.
PNG, JPG and WebP work. Big phone screenshots are shrunk to WebP automatically.
The text in `[ ]` is translated; describe what the picture shows.

**The site is public:** crop or blur player names, chat and anything private before adding a screenshot.

## Translating

Put your key in a `.env` file in the project folder (it's never committed):

```
ANTHROPIC_API_KEY=sk-ant-...
```

```sh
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

1. Add it to `locales` in `astro.config.mjs`, and to each `group(...)` line's translations.
2. Add it to `LANGS` in `scripts/translate.mjs`.
3. Add it to every term in `glossary.json`, then run `npm run translate`.
