# Soranix Stream Dock Plugin

Control Soranix player from Stream Dock (Ajazz AKP153R and compatible Stream Dock devices, keypad `5x3` and side `Information` slots).

## Features

- Play / Pause, Next, Previous
- Seek `-15s` / `+15s`
- Volume Up / Down (with live percentage) and Mute
- Like toggle with live saved-track status
- Shuffle and Repeat (`off` / `all` / `one`)
- Play Liked Songs (keeps current shuffle state)
- Switch active music service (`svcShown`) with service icons (Spotify, Yandex Music, YouTube Music, SoundCloud, Local, Plex, Navidrome, Radio, Pandora, TuneIn)
- Live track cover, scrolling track title, and timer (works on both `Keypad` and `Information` slots)
- Launch / restore Soranix window from taskbar

## Installation

1. Download `com.soranix.streamdock.sdPlugin.zip` from Releases (or pack `com.soranix.streamdock.sdPlugin`).
2. Extract `com.soranix.streamdock.sdPlugin` into:
   `%APPDATA%\HotSpot\StreamDock\plugins\`
3. Restart Stream Dock software.
4. Launch Soranix using the plugin's Launch button (it starts Soranix with `--remote-debugging-port=9222 --remote-allow-origins=*`), or add those flags to your Soranix shortcut.

## How It Works

The plugin does not modify any Soranix files. It connects locally to Stream Dock over WebSocket and communicates with the running Soranix Electron window via Chrome DevTools Protocol (`127.0.0.1:9222`).

## License

MIT