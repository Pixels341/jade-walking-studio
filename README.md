# Jade Walking Studio

An open world to walk, drive, fly, skate and bowl in, alone or with a friend. It runs on your own graphics card; two players connect directly with a four digit code.

## Play

1. Download [**JadeWalkingStudio.exe**](https://github.com/Pixels341/jade-walking-studio/releases/latest/download/JadeWalkingStudio.exe).
2. Start it. The first time it downloads the game (about 700 MB). After that it only fetches what changed.
3. That is all: every time you start it, it looks for a newer version and brings the game up to date by itself. Without internet it starts the version you have.

Windows 10 or 11 with a dedicated graphics card is recommended. The client is not signed, so Windows may say that it does not know it: choose *More info*, then *Run anyway*.

The game lies in `%LOCALAPPDATA%\Jade Walking Studio`. Your own scripts in `game\scripts` are never replaced. To remove everything, delete that folder and the .exe.

Both players need the same version, which the client takes care of.

## What is in here

| Folder | What it is |
| --- | --- |
| `src` | the game (three.js) |
| `tests` | `node --test tests/*.test.mjs` |
| `car`, `land`, `diner`, `shop`, `wear`, `people`, `person`, `hair`, `guns` | Blender scripts that make the models |
| `client` | the Windows client that keeps the game up to date, and the tools for a release |

The finished models are too large for this repository. They come with every release, packed and listed in `manifest.json` with their SHA-256 sums.
