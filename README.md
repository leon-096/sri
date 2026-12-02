# For Sri

A tiny static website that delivers one handwritten-style letter inside a
digital envelope. No frameworks, no build step, no backend — just HTML,
CSS and a little vanilla JavaScript.

## What's inside

```
for-sri/
├── index.html          ← the page (envelope scene + letter scene)
├── assets/
│   └── fonts/          ← self-hosted fonts (no external requests)
├── css/
│   ├── main.css        ← fonts, colours, base layout, backdrop
│   ├── envelope.css    ← the sealed envelope and its layers
│   ├── letter.css      ← the paper and the letter typography
│   └── animations.css  ← keyframes, petals, transitions, reduced motion
├── js/
│   ├── main.js         ← bootstraps everything
│   ├── envelope.js     ← the opening sequence (tap → flap → letter → reading)
│   └── letter.js       ← renders the letter + scroll-driven paper unfolding
├── content/
│   └── letter.js       ← ✏️ THE LETTER — the only file you edit
├── README.md
└── .gitignore
```

## Editing the letter

Open **`content/letter.js`** — it is the only file you need to touch.

- Each paragraph is one `"quoted string"` inside the `paragraphs` list.
- To add a paragraph, add a new quoted line with a comma; to remove one,
  delete the line.
- `greeting` is the opening line and `signoff` holds the closing lines.
- Keep the quotes, commas and brackets as they are.
- The text is rendered exactly as written — the website never changes,
  corrects or adds a single word.

## Run locally

No server needed — just double-click `index.html` and it opens in your
browser.

## Deploy to GitHub Pages (free)

1. Create a new repository on GitHub (for example `for-sri`) and set it
   to **Public** (public repos get Pages on the free plan).
2. Upload the **contents** of this folder, keeping the folder structure:
   - `index.html`
   - the `assets/`, `css/`, `js/` and `content/` folders
   - `README.md` and `.gitignore`
   (On github.com → "Add file" → "Upload files", you can drag the whole
   set in; GitHub keeps the sub-folders.)
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**,
   choose the branch (`main`) and folder **/ (root)**, then Save.
4. Wait about a minute — the site appears at
   `https://YOUR-USERNAME.github.io/for-sri/`

Send her that link. Refreshing always restarts from the sealed envelope —
that is intentional, so it is a fresh gift every time.

## Notes

- The letter renders through safe text nodes only (`textContent`, never
  `innerHTML`).
- Fonts are self-hosted; the site makes zero external requests.
- `prefers-reduced-motion` is respected: petals hide, animations simplify
  and the full letter is immediately readable.
- Without JavaScript, a polite notice asks for it to be enabled.
