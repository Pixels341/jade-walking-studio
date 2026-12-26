// An example that shows how scripts work: a glowing ring in the car park, a place on the map and a menu.
// Change it, copy it, or take its name out of list.js if you do not want it.
const SPOT = [-31, 4];

GameAPI.registerScript({
  name: 'Welcome',
  visits: 0,

  onStart(api) {
    api.registerBlip({ id: 'welcome', pos: SPOT, color: '#ff4f9a', label: 'Welcome', visibility: 'BOTH' });

    api.registerMarker({
      id: 'welcome', type: 'cylinder', pos: SPOT, scale: 1.1, color: '#ff4f9a', opacity: 0.45, pulse: true, label: 'What is this?',
      onEnter: () => { this.visits += 1; },
      onInteract: () => this.menu(api),
    });
  },

  menu(api) {
    api.openMenu({
      title: 'Welcome',
      text: `You have been here ${this.visits} ${this.visits === 1 ? 'time' : 'times'}. This ring comes from scripts/welcome.js.`,
      choices: [
        { text: 'Show me the emotes', note: '/emotemenu', go: () => api.openEmotes() },
        { text: 'Wave', note: '/e wave', go: () => api.playEmote('wave') },
        { text: 'What am I called?', go: () => api.toast(`Criminal rating ${api.getScore('criminal')}: ${api.titleOf('criminal')}`) },
        { text: 'Bring my vehicle', note: 'F4 has more', go: () => { if (!api.bringVehicle()) api.toast('There is no room for it here.'); } },
        { text: 'Close' },
      ],
    });
  },

  onEvent(name, data) {
    if (name === 'onCriminalRatingThreshold' && data.state === 'ANGEL_ADMIN') GameAPI.toast('10,000! The admin menu (F4) is yours, even as a guest.', 'ok');
  },
});
