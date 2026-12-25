# Soranix (Electron) Stream Dock

Manage playback on 5x3 Keypad and Information slots (built-in Node 20).

## Controls
- Play/Pause, Next, Previous, Seek +-15s
- Volume Up/Down with percent and Mute
- Like status, Shuffle, Repeat, Play Liked
- Service switcher, cover, scrolling title, timer, launch button

## Setup
1. Grab the zip from Releases and unpack into %APPDATA%\HotSpot\StreamDock\plugins\.
2. Restart Stream Dock software.
3. Start Soranix via the plugin launch key so port 9222 opens locally.

## Notes
Uses local WebSocket and DevTools port 127.0.0.1:9222 without editing player files. Tested on Ajazz AKP153R (no dial or touchbar handlers). MIT license.
