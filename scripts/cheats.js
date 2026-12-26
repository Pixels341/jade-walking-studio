// Cheat codes. Type them into the chat (T) or the console (F8). Every one of them costs criminal rating.
GameAPI.registerScript({
  name: 'Cheats',
  onStart(api) {
    api.registerCheatCommand('rockon', {
      ratingPenalty: 200,
      help: '100 iron',
      handler() { api.giveItem('iron', 100); api.toast('You have 100 more iron.', 'ok'); },
    });
    api.registerCheatCommand('robinhood', {
      ratingPenalty: 300,
      help: '1,000 gold',
      handler() { api.giveItem('gold', 1000); api.toast('You have 1,000 more gold.', 'ok'); },
    });
  },
});
