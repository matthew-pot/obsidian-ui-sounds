**English** | [日本語](README.ja.md) | [简体中文](README.zh.md) | [한국어](README.ko.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md)

# UI Sounds

Sound effects for Obsidian's main actions, the way Mac and Windows play a sound for system events.
The plugin comes with its own sounds. It does not use your computer's system sounds.

| Action | On by default | When it plays |
| --- | --- | --- |
| Create | Yes | A note or folder is created |
| Delete | Yes | A note or folder is moved to the trash |
| Move or rename | Yes | A file is dragged to another folder or renamed |
| Complete | Yes | A checkbox is checked |
| Clipboard | Yes | Text, a link or a block reference is copied |
| Startup | Yes | The vault opens |
| Switch view | No | A note opens or the tab changes |

When several actions happen at once (creating a note also opens it), only the most important sound plays.
Priority: delete, create, move or rename, complete, clipboard, switch view.

## Sound panel

Click the music note icon at the bottom right (in the status bar) to mute, change the volume, switch the theme or change the sound of each action without opening the settings. The icon is dimmed and crossed out while muted.
Right-click the icon, or use the gear button in the panel, to go straight to the settings.
On mobile, which has no status bar, use the command **Open sound panel**. There is also a command to mute or unmute.

## Settings

- Mute all, overall volume and theme.
- For each action: on or off, sound, preview, volume, and a button to go back to the theme's sound.
  Sounds you choose for an action stay when you change the theme.
- Import your own audio: MP3, WAV, M4A/AAC, FLAC or WebM. It is converted to MP3, cut to 3 seconds and saved in a vault folder (`UI Sounds` by default), so it syncs to your other devices.
  AIFF and CAF files can't be imported, including the macOS system sounds in `/System/Library/Sounds`. Convert them to WAV first, for example:
  `afconvert -f WAVE -d LEI16 /System/Library/Sounds/Glass.aiff Glass.wav`
  You are responsible for having the rights to sounds you import.

## Themes

- Standard

## Languages

The settings, panel and commands follow Obsidian's display language: English, Japanese, Simplified Chinese, Traditional Chinese, Korean, French, German, Spanish, Portuguese (Brazil), Italian, Indonesian, Turkish, Ukrainian, Vietnamese and Russian. Other languages show English.
Translations other than English and Japanese are AI drafts. Suggestions are welcome.

## Licenses

- The code is under the MIT License. **It does not apply to the bundled sounds.**
- The bundled sounds are from [Pixabay](https://pixabay.com/) and used under the [Pixabay Content License](https://pixabay.com/service/license-summary/). See [sounds/CREDITS.md](sounds/CREDITS.md) for each sound's source, author and download date.

## Development

```sh
npm install
npm run sounds -- "<folder with the original downloads>"   # converts the originals into sounds/ (macOS: uses afconvert)
npm run build
npm test
npm run lint
```

The original downloads are not kept in this repository; only the converted files in `sounds/` are.
