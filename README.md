# Plainsight

A distraction-free Markdown editor with seamless live preview, in the spirit of Typora. Markdown turns into formatted text as soon as you leave a block; click any block to edit its source again.

The web version is a single `index.html` file with no build step. Desktop apps for Linux, macOS and Windows are built from the same page in [`desktop/`](desktop).

## Features

- **Live preview** — headings, lists, task lists (clickable checkboxes), quotes, tables, highlighted code blocks, inline and display maths (KaTeX), links and images render in place
- **Typora-style editing** — Enter, Backspace and the arrow keys split, merge and move between blocks; lists, quotes and tables continue on Enter
- **Sidebar** — a list of documents (new, rename, delete) and a clickable outline of headings
- **Modes** — source mode (`Ctrl /`), focus mode (`F8`), typewriter mode (`F9`), light and dark
- **Files** — open or drag in a `.md` file; paste or drop an image to embed it
- **Export** — copy the document as Markdown or HTML
- **Autosave** — documents are kept in the browser's `localStorage`

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Bold · italic · inline code | `Ctrl B` · `Ctrl I` · `Ctrl Shift `` ` `` |
| Strikethrough | `Alt Shift 5` |
| Link | `Ctrl K` |
| Heading 1–6 · paragraph | `Ctrl Alt 1–6` · `Ctrl Alt 0` |
| Indent · outdent list item | `Tab` · `Shift Tab` |
| New line inside a paragraph | `Shift Enter` |
| Stop editing a block | `Esc` |
| Source mode | `Ctrl /` |
| Focus · typewriter mode | `F8` · `F9` |
| Toggle sidebar | `Ctrl Shift L` |
| Undo · redo | `Ctrl Z` · `Ctrl Shift Z` |

On a Mac, use `⌘` in place of `Ctrl`.

## Running it

Open `index.html` in a browser, or serve the folder with any static server:

```sh
python3 -m http.server
```

To host it on **GitHub Pages**, go to the repository's *Settings → Pages*, choose *Deploy from a branch*, and pick `main` / root.

## Desktop app

Installers for Linux, macOS and Windows are on the [Releases](https://github.com/akhats/plainsight/releases) page:

| System | File |
|---|---|
| Debian / Ubuntu (64-bit) | `plainsight_<version>_amd64.deb` — install with `sudo apt install ./plainsight_<version>_amd64.deb` |
| macOS, Apple silicon | `Plainsight-<version>-mac-arm64.dmg` |
| macOS, Intel | `Plainsight-<version>-mac-x64.dmg` |
| Windows 10 / 11 | `Plainsight-Setup-<version>.exe` |

The desktop app works offline and opens and saves `.md` files on disk (File → Open, Save, Save As, Export as HTML). Notes also autosave between sessions.

The macOS and Windows builds are not code-signed. On macOS, right-click the app and choose **Open** the first time (or run `xattr -cr /Applications/Plainsight.app` if macOS calls it damaged). On Windows, choose **More info → Run anyway** if SmartScreen warns you.

### How releases are built

Every push to `main` that changes `index.html`, `desktop/` or the workflow runs [`.github/workflows/release.yml`](.github/workflows/release.yml). It builds the installers on GitHub's Linux, macOS and Windows machines and publishes them as release `v<version>`, taking the version from `desktop/package.json`. To make a new release, raise that version.

### Building it yourself

You need Node.js 20 and Python 3.

```sh
cd desktop
npm install
npm start          # run the app
npm run dist       # build an installer for the system you are on
```

| File | Purpose |
|---|---|
| `main.js` | Electron main process: window, menus, open/save dialogs |
| `preload.js` | Safe bridge between the page and the main process |
| `bridge.js` | Page code for files on disk, inserted by `make-page.py` |
| `make-page.py` | Builds the offline desktop page from the web `index.html` |
| `prepare.mjs` | Assembles the app (page, libraries, fonts, icon) in `build/app` |
| `package.json` | Dependencies and electron-builder settings for each system |
| `icon.svg` | App icon |

## Libraries

Loaded from cdnjs: [marked](https://github.com/markedjs/marked) 12.0.2, [DOMPurify](https://github.com/cure53/DOMPurify) 3.1.6, [highlight.js](https://highlightjs.org) 11.9.0 and [KaTeX](https://katex.org) 0.16.9. Fonts from Google Fonts.

## Notes

In the web version, documents live only in the browser where they were written. Clearing site data deletes them, so use *Copy as Markdown* to keep a copy elsewhere.

## License

MIT — see [LICENSE](LICENSE).
