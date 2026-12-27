<img src="docs/icon.svg" width="96" alt="">

# Post2Prompt

[Português](README.pt-BR.md)

A Chrome extension that turns X (Twitter) posts, threads and articles into clean Markdown, saves the file and opens it in Claude, Claude Code or Codex with your prompt already typed in.

Free and open source under the [MIT License](LICENSE): use it, copy it, change it, sell it. No account, no analytics, no dependencies and no build step.

![The Post2Prompt menu open on a demo post](docs/screenshot.png)

## What it does

- Saves the open post to a folder inside Downloads, or copies the Markdown.
- Joins the author's whole thread into one file (can be turned off).
- Converts X articles: headings, nested lists, links, code, images, videos and embedded posts.
- Keeps polls, quoted posts, alt text and community notes.
- Adds YAML front matter with title, author, date and source.
- Works from the toolbar popup, a button on the page or the keyboard: `Alt+Shift+S` saves, `Alt+Shift+A` saves and opens your chosen app. Change them at `chrome://extensions/shortcuts`.
- Interface in English and Brazilian Portuguese.

## Install

1. Download [post2prompt.zip](https://github.com/Rodriguestmo/post2prompt/releases/latest/download/post2prompt.zip) and unzip it somewhere permanent. Chrome runs the extension from that folder, so do not delete it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `post2prompt` folder.
4. Open any post on X and click the orange button on the right edge. Reload X tabs that were already open.

Requires Chrome 122 or newer.

### Good to know

- **Developer mode has to stay on.** Post2Prompt is not on the Chrome Web Store, and Chrome only runs extensions from outside the store in this mode. Chrome may remind you about it when it starts.
- **It does not update itself.** For a new version, download the new zip, replace the contents of the folder and click the reload icon on the extension's card. To hear about new versions, use **Watch > Custom > Releases** on this page.
- **Shortcut does nothing?** Another extension may be using the same keys. Check `chrome://extensions/shortcuts`.
- **"Open in" does nothing?** The app you chose has to be installed. Saving and copying work without any app.

## Privacy

When you run an action, the id of that post is sent to the public [FxTwitter API](https://docs.fxtwitter.com), which returns its content. Nothing else leaves your browser, and nothing is sent before you act. Settings stay in the browser's local storage.

| Permission | Why |
| --- | --- |
| `activeTab` | Read the address of the open post |
| `downloads` | Save the file and learn its path, which the apps need |
| `clipboardWrite` | Copy the Markdown |
| `storage` | Keep your settings |
| Access to x.com and twitter.com | Show the button on posts |

## Limits

- Private and deleted posts cannot be read.
- On `x.com/i/article/...` pages, open the post that shared the article instead: the API only looks up posts.
- It stops working if FxTwitter is down.
- The prompt is never sent for you. Posts are written by strangers, so review it before you press Enter.
- The folder parameter of Claude's desktop link is not documented by Anthropic and may change.

## Development

```
npm test      # unit tests, Node 20 or newer
npm run zip   # dist/post2prompt.zip
```

`extension/core` holds the conversion as pure functions, `background.js` does all the work, and `content.js` and `ui/` are only interface.

## Contributing

Everyone is welcome. Open an issue for bugs and ideas, or send a pull request. For small fixes, no need to ask first.

- Run `npm test` before you send it, and add a test when you change the conversion.
- To add a language, copy `extension/_locales/en` to your [locale code](https://developer.chrome.com/docs/extensions/reference/api/i18n#locales) and translate the messages.
- Please keep it free of dependencies, accounts and tracking.

Contributions are released under the same MIT License.

## Credits

Inspired by the paid extension "X to Markdown for Claude and Codex". Post2Prompt is an independent implementation, written from scratch, and shares no code, text or artwork with it. Not affiliated with X, Anthropic, OpenAI or FxTwitter.
