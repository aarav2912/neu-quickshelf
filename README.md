# QuickShelf — Developer Snippet Manager
### Built with Neutralinojs · GSoC 2026 Demo

![Neutralinojs](https://img.shields.io/badge/Neutralinojs-v5.1.0-00e5a0?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux%20%7C%20macOS-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)

QuickShelf is a developer snippet manager built with **Neutralinojs** and **vanilla JavaScript** — no React, no Electron, no npm. Snippets persist across sessions using Neutralino's native storage API, and clipboard/filesystem integration is handled entirely through native APIs with zero browser permission prompts.

---

## Features

- **Save & organize** code snippets by language and tags
- **Persistent storage** via `Neutralino.storage` — data survives app restarts
- **Import from clipboard** — paste code directly into a new snippet
- **Export / Import JSON** — native file dialogs, no browser file API
- **Copy all or line-by-line** — click any line to copy just that line
- **Pin snippets** — keep frequently used ones at the top
- **Usage tracking** — see how many times each snippet was copied
- **Auto language detection** — detects JS, Python, Bash, Rust, Go, SQL and more
- **Sensitive-aware** — search, filter by language and tags

---

## Native APIs Used

### `Neutralino.storage`
| API | Used for |
|-----|---------|
| `storage.setData(key, value)` | Persist snippets and tags across sessions |
| `storage.getData(key)` | Load snippets and tags on startup |

> This is the key differentiator from a web app — data is stored natively on disk by the Neutralino runtime, no IndexedDB, no localStorage limits.

### `Neutralino.clipboard`
| API | Used for |
|-----|---------|
| `clipboard.readText()` | Import snippet code directly from clipboard |
| `clipboard.writeText(data)` | Copy snippet (full or single line), export paths |

### `Neutralino.os`
| API | Used for |
|-----|---------|
| `os.showSaveDialog(title, options)` | Native save dialog for JSON export |
| `os.showOpenDialog(title, options)` | Native open dialog for JSON import |
| `os.showMessageBox(...)` | Confirm deletes, show success/error messages |

### `Neutralino.filesystem`
| API | Used for |
|-----|---------|
| `filesystem.writeFile(path, data)` | Write exported snippets to disk |
| `filesystem.readFile(path)` | Read imported JSON file from disk |

### `Neutralino.window` / `Neutralino.app` / `Neutralino.events`
Custom titlebar with minimize, maximize, close and `windowClose` event handling.

---

<img width="1917" height="1008" alt="image" src="https://github.com/user-attachments/assets/c66c7d54-66a2-4b62-af02-ae664cb699a2" />


## Project Structure

```
quickshelf/
├── neutralino.config.json
└── resources/
    ├── index.html       # All UI markup — three-panel layout
    ├── css/app.css      # All styles
    └── js/
        ├── neutralino.js  # Neutralino client (downloaded by neu update)
        └── main.js        # All app logic — vanilla JS
```

---

## Getting Started

```bash
git clone https://github.com/YOUR_USERNAME/quickshelf
cd quickshelf
neu update --latest
neu run
```

---

## Key Learnings

Same as [neu-syspulse](https://github.com/aarav2912/neu-syspulse) — always run `neu update --latest`. Version mismatch between binary and client library breaks the WebSocket handshake and all native APIs silently fail.

---

*Built for the Neutralinojs community · GSoC 2026*
