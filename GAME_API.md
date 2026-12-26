# Game API

Everything a script can do goes through one object: `window.GameAPI`. Scripts are plain `.js` files in the `scripts` folder. The game itself never has to be changed.

## Adding a script

1. Put your file into the `scripts` folder, for example `scripts/taxi.js`.
2. Add its name to `scripts/list.js`:

   ```js
   GameAPI.loadScripts(['cheats.js', 'welcome.js', 'taxi.js']);
   ```

3. Reload the page. Press **F8**: the console says which scripts are loaded, and shows every mistake.

The list is needed because a page that is opened from your disk is not allowed to look into a folder by itself.

A script that makes a mistake does not stop the game. The mistake is written to the console. After 20 mistakes the same function is not called again.

## The shape of a script

```js
GameAPI.registerScript({
  name: 'My script',

  onStart(api) {},          // once, when everything is loaded
  onTick(dt) {},            // for every picture; dt is the time since the last one, in seconds
  onKeyDown(key, event) {}, // key is a code such as 'KeyG'. event.preventDefault() keeps the key from the game
  onEvent(name, data) {},   // see "Events"
});
```

Inside these functions `this` is your object, so you can keep your own values in it. The same four hooks exist as single functions: `GameAPI.onStart(f)`, `onTick(f)`, `onKeyDown(f)`, `onEvent(f)` and `onEvent('name', f)`. The last four give back a function that ends them.

Names (`id`) consist of letters, numbers, `-`, `_` and `.`, up to 40 characters. Registering the same `id` again replaces the old one.

Places can be `[x, z]`, `[x, y, z]`, `{ x, y, z }`, or a function that returns one of these for things that move. Without a height the ground is used. Type `/where` in the console to read where you are standing. One unit is one meter. Things of scripts appear in the country of today, not on the race track and not in other times.

## Commands and cheats

| Function | What it does |
| --- | --- |
| `registerCommand(name, handler, { help, admin })` | A command for the console (F8) and the chat (T). `handler(args, rest)`: `/taxi call "Main Street"` gives `['call', 'Main Street']` and the text as it was typed. Return a text to print it. |
| `registerCheatCommand(name, { ratingPenalty, handler, help })` | The same, but it lowers the criminal rating. Return `false` if nothing happened: then it costs nothing. |
| `run(line)` | Runs a command. `false` if there is no such command. |
| `print(text, kind)` | Writes to the console. `kind`: `'info'`, `'ok'` or `'error'`. |

Built in: `/help`, `/quit`, `/clear`, `/me`, `/e`, `/emotemenu`, `/items`, `/rating`, `/scripts`, `/where`, and for the one who created the game `/tp`, `/car`, `/bring`, `/night`, `/heal`, `/give`, `/cash`, `/setrating`. The cheats are `/howdoiturnthison`, `/rockon` and `/robinhood`. The last two are in `scripts/cheats.js`.

## Things in the world

```js
api.registerInteractable({
  id: 'bench', pos: [-31, 4], radius: 1.6, label: 'Sit down',
  onInteract(player) {},        // E
  hold: 0,                      // seconds E must be held
  when: () => true,             // shown only while this is true
});

api.registerWorldButton({ id: 'bell', mesh, label: 'Ring', reach: 2.6, onPress() {} });

api.registerMarker({
  id: 'start', type: 'checkpoint', pos: [0, 120],
  scale: 2, radius: 2, color: '#ffd21e', opacity: 0.55,
  spin: true, bob: true, pulse: true,
  label: 'Start', onEnter() {}, onExit() {}, onInteract() {},
});

api.registerBlip({ id: 'garage', pos: [-15, 34], color: '#39c6ff', label: 'Garage', visibility: 'BOTH' });
```

- **World button**: `mesh` is a three.js object that is already in the world (`api.addObject`). It is pressed with a click or E while the crosshair is on it. Press ` to free the mouse and click it directly.
- **Marker types**: `cylinder`, `circle`, `triangle`, `arrow`, `corona`, `checkpoint`, `box`. For a model of your own use `shapeOrModel: myObject`. `scale` is a number or `[x, y, z]`. `onEnter` and `onExit` also work from inside a vehicle.
- **Blip**: `visibility` is `MAP_ONLY`, `MINIMAP_ONLY` or `BOTH`. `icon` is a black and white picture with a clear background, which is given the color. With `radius` the blip appears only within that distance. A minimap does not exist yet, so `MINIMAP_ONLY` blips are kept but not shown.

To remove them: `removeInteractable(id)`, `removeWorldButton(id)`, `removeMarker(id)`, `removeBlip(id)`.

| Function | What it does |
| --- | --- |
| `addObject(object)` | Puts a three.js object into the country. It appears once it can be drawn without a pause. |
| `removeObject(object)` | Takes it out again. |
| `THREE` | three.js, for building objects. |
| `heightAt(x, z)` | Height of the ground. |

## Menus and boxes

```js
api.openMenu({
  title: 'Garage', text: 'What will it be?',
  choices: [
    { text: 'Paint', note: '$50', go() {} },
    { text: 'Closed today', off: true },
    { text: 'Leave' },
  ],
});

api.registerPanel({ id: 'fare', title: 'Taxi', side: 'left', text: () => `$${fare}` });  // return '' to hide it
api.registerAdminButton({ id: 'fill', group: 'Taxi', label: 'Fill up', onPress() {} });
api.registerAdminToggle({ id: 'free', group: 'Taxi', label: 'Free rides', get: () => free, set: (on) => { free = on; } });
api.registerAdminSlider({ id: 'tip', group: 'Taxi', label: 'Tip', min: 0, max: 100, step: 1, get: () => tip, set: (v) => { tip = v; } });
```

A menu has up to nine choices. The admin menu (F4) belongs to the one who created the game. A guest gets it at a criminal rating of 10,000. It does nothing while a race or a battle is running.

`toast(text, kind)` shows a short message at the bottom.

## You and the other player

| Function | What it does |
| --- | --- |
| `getPlayer()` | `{ id, name, x, y, z, yaw, outside, state, health, down, weapon, vehicle }`. `vehicle` is `null` or `{ id, name, mph, driving }`. |
| `getOther()` | The other player, or `null`: `{ id, name, x, y, z, health, driving }`. |
| `isHost()`, `isAdmin()`, `isPlaying()` | Who created the game, who may use the admin menu, and whether a race or a battle is running. |
| `teleport(x, z, yaw)` | Puts you there, with your vehicle if you sit in it. |
| `setHealth(n)` | 1 to 100. |
| `giveWeapon(id)` | `'rifle'`, `'pistol'`, `'knife'`, `'sniper'` or `null` for none. |
| `giveVehicle(id)`, `getVehicles()`, `bringVehicle()` | Another vehicle, the list of all, your vehicle comes to you. |
| `isNight()`, `setNight(on)` | Day and night. |
| `playEmote(name)`, `stopEmote()`, `openEmotes()` | For example `'wave'` or `'sit'`. `/e` without a name shows them all. |
| `say(text)` | Text over your head, like `/me`. |
| `chat(text)` | A line in your own chat. |
| `sound(name, volume)` | A sound of the game, for example `'click'`. |

`broadcast(name, data)` sends an event to the other player. There it arrives in `onEvent(name, data)`, and `data.from` is `'other'`. Send only plain data, up to 4,000 characters and 40 times a second. Always check what arrives: it comes from another computer. Both players need the same scripts.

## Items, money and points

```js
api.registerItem({ id: 'wrench', name: 'Wrench', kind: 'use', stack: 5 });
api.giveItem('wrench', 1);      // false if it did not work
api.takeItem('wrench', 1);      // false if there are not enough
api.countItem('wrench');
api.getItems();                 // [{ id, name, kind, count }]
api.getCash();  api.addCash(-50);

api.registerRecipe({ benchType: 'toolbench', inputs: { iron: 3 }, output: { id: 'wrench', count: 1 } });
api.recipesFor('toolbench').forEach((r) => api.craft(r));

api.registerScorecard({ id: 'driving', name: 'Driving', title: (v) => (v > 500 ? 'Chauffeur' : 'Beginner') });
api.addScore('driving', 25);  api.getScore('driving');  api.titleOf('driving');
```

`iron`, `gold` and the scorecard `criminal` are built in. Scores go from -10,000 to 10,000. Items, money and scores are remembered in this browser. They show in the inventory (Tab), `stack` to a slot. Using an item there calls its `onUse(player)`: return `false` if nothing happened, then it is not used up. `kind` is `'mats'`, `'use'`, `'weapon'`, `'key'` or `'trophy'`.

## Parts for the paint shop

```js
api.registerCarCustomization({
  slot: 'roof', id: 'taxi-light', name: 'Big taxi light',
  make(kit) {
    const { THREE } = GameAPI, y = kit.skin.top(0, -0.2).y;
    kit.add(new THREE.BoxGeometry(0.5, 0.14, 0.16), '*#ffc800', { at: [0, y + 0.07, -0.2] });
  },
  fits: (vehicle) => !vehicle.saddle,      // not on the bike and the four-wheeler
});
```

- **Slots**: `spoiler`, `hood`, `hood_clips`, `front_bumper`, `bash_bars`, `side_skirts`, `rear_bumper`, `exhaust`, `trunk`, `roof`, `rollbars`, `ornament`, `lashes`, `antenna`, `tow_hook`, `mirror_dangler`, `handlebar`. For a new one give `{ id, name, look: 'roof' }` instead of a name. `look` is the side the camera shows.
- **Directions**: x is left, y is up, z is forward, in meters from the middle of the vehicle on the ground.
- **Materials**: `'trim'` (the color chosen in the shop), `'chrome'`, `'dark'`, or a color of your own: `'*#ffc800'` is shiny, `'#ffc800'` is dull.
- **`kit.skin`** knows the shape of the vehicle: `top(x, z)`, `front(x, y)`, `back(x, y)` and `side(y, z)` give the point on its surface, or `null` where there is nothing.
- `kit.both((side) => { ... })` builds something for both sides. `side` is 1 and -1.

The other player sees the part only if they have the same script.

## Events

| Name | Data |
| --- | --- |
| `gameStarted` | |
| `teleported` | `{ x, z }` |
| `itemChanged` | `{ id, count, change }` |
| `cashChanged` | `{ cash, change }` |
| `scoreChanged` | `{ id, value, change, title }` |
| `titleChanged` | `{ id, value, title }` |
| `onCriminalRatingThreshold` | `{ playerId, rating, state }`. `state` is `'CHICKEN'` at -10,000, `'ANGEL_ADMIN'` at 10,000, otherwise `'NORMAL'` |
| `cheatUsed` | `{ name, ratingPenalty }` |
| `chat`, `me`, `emote` | `{ from, text }` or `{ from, name }`. `from` is `'me'` or `'other'` |
| `registered` | `{ kind, id }` |

`onEvent('myEvent', { any: 'data' })` lets an event of your own happen, for the scripts on this computer.

## Kept for later

`register(kind, { id, ... })` stores something for a part of the game that does not exist yet, such as `'mission'`, `'business'` or `'faction'`. `registered(kind)` gives the list. When that part is added, it can start with what is there.
