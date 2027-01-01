# IngUn Notes website

Static site, no build step. Vercel serves this folder, at https://ingun-notes.vercel.app once it is set up.

- `release.js`: version and download addresses. While `published` is `false`, the site shows "being prepared" and no links. The repository is private: make it public, or host the files elsewhere, before setting it to `true`.
- `index.html`: Thai text. English text is in `EN` in `app.js`, matched by `data-i`.
- `manual.html`, `manual.css`, `manual.js`: the user guide at `/manual`. Its words, Thai and English, are in `manual-text.js`; describe only what the published version does. It shares the `theme` and `lang` settings, the fonts and the `img/tour/` pictures with the main page.
- `privacy.html`: the privacy policy at `/privacy`, Thai and English. Google requires it for the consent screen of signing in to Google Drive; keep it true when the app starts to use other data.
- `style.css`: the colour tokens match the app's `ui/ui.css`. Both follow the logo: yellow `#ffc21a` to orange `#f58a07`, navy `#0c0f29`, mint `#53d3bd`.
- `img/tour/`: real screenshots of the app with sample notes, made by `desktop/tests/shots.py` (`desktop-*` at 1100 × 720, `phone-*` at 412 × 880, each light and dark). Run it again when the interface changes.
- `img/logo-full*.webp`, `img/logo.png` and the favicons come from the logo PlayCH supplied (`../assets/logo-original.png`). `logo-full-dark.webp` has a light wordmark.

`vercel.json` sets a Content-Security-Policy. The theme script in each page's `<head>` is allowed by its hash, so a changed script needs a new hash.

Font: Anuphan, SIL Open Font License (`fonts/OFL.txt`).
