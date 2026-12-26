// Which key does what, in the order you need them. _ stands for a space inside a key's name.
export const KEYS = [
  { id: 'foot', name: 'On foot', parts: [
    ['Moving', [['W A S D', 'Walk'], ['Shift', 'Hold to run'], ['Space', 'Jump'], ['Hold_C', 'Crouch as long as you hold it'], ['Ctrl', 'Crouch. Again: stand up'], ['Hold_Ctrl', 'Lie down and crawl. While you run: dive'], ['Shift + A or D', 'While lying: roll over']]],
    ['Looking', [['Mouse', 'Look around'], ['`', 'Free the mouse, and lock it again'], ['V', 'Next view: further back, own eyes, over the shoulder'], ['Hold_V', 'Look around freely'], ['X', 'Left or right shoulder']]],
    ['Doing things', [['E', 'Open, use, pick up, talk'], ['F', 'Get in or on'], ['Hold_F + W A S D', 'Go to the door or seat you push toward'], ['Tab', 'Inventory. At a stash or a trunk both open side by side'], ['P', 'Phone: call a vehicle'], ['T', 'Write to the other player. Up brings back earlier lines']]],
    ['Water hose', [['E', 'Take it or hang it up'], ['Left_click', 'Hold for water'], ['Right_click', 'Hold for a wide spray']]],
  ] },
  { id: 'air', name: 'Grapple and glider', parts: [
    ['Grapple', [['Z', 'Hook on to what you look at'], ['Space', 'On the line: let go and glide'], ['W S', 'On a wall: climb'], ['C', 'On a vehicle in the air: top or underside'], ['1 2 3 4', 'Shoot while you hang on']]],
    ['Glider', [['Space', 'In the air: open or close it'], ['W S', 'Down and up'], ['A D', 'Turn'], ['Z', 'Pull yourself along']]],
    ['Parachute', [['E', 'In the air: open it or let go'], ['W S', 'Faster and slower'], ['A D', 'Turn']]],
  ] },
  { id: 'tennis', name: 'Tennis', parts: [
    ['On the court', [['E', 'Start a match. In a match, twice: leave'], ['Click', 'Swing. You run by yourself; early or late aims the ball'], ['Space', 'Swing too'], ['Right click', 'Lob'], ['Q', 'Slice'], ['V', 'Change the view']]],
    ['Serve', [['Click', 'Throw the ball up, then click again to hit it']]],
  ] },
  { id: 'skate', name: 'Skateboard', parts: [
    ['Riding', [['J', 'Get on or off, anywhere outside'], ['W', 'Push'], ['Shift', 'Push harder'], ['S', 'Brake'], ['A D', 'Turn. In the air: spin'], ['Space', 'Hold to bend your knees, let go to jump']]],
    ['Tricks in the air', [['Q', 'Kickflip'], ['E', 'Shove-it'], ['Q + E', '360 flip'], ['Hold_C', 'Grab the board']]],
    ['In the skate park', [['Space', 'Jump onto a rail or an edge to slide along it'], ['W', 'Up a ramp with speed: you fly over its edge and come back down'], ['Z', 'Leave the board and grapple']]],
  ] },
  { id: 'car', name: 'Driving', parts: [
    ['Driving', [['W', 'Go'], ['S', 'Brake, then reverse'], ['A D', 'Steer'], ['Space', 'Handbrake'], ['F', 'Get out or off'], ['R', 'Back to the car park']]],
    ['In the vehicle', [['V', 'Next view'], ['L', 'Headlights'], ['Z X', 'Turn signals'], ['G', 'Horn'], ['M', 'Map'], ['K', 'Next vehicle'], ['U', 'Ride with the other player']]],
    ['The helicopter', [['Space', 'Take off and up'], ['Q', 'Down'], ['W S', 'Forward and back'], ['A D', 'Turn'], ['F', 'Get out. In the air: jump']]],
    ['The car that drives itself', [['M', 'Pick where it takes you'], ['Space', 'Stop, and go on'], ['W A S D', 'Steer it yourself']]],
    ['Flying the Timewing', [['J', 'Take off or land'], ['Space', 'Up'], ['Q', 'Down']]],
    ['In a race', [['R', 'Back on the track'], ['E', 'Race menu']]],
  ] },
  { id: 'guns', name: 'Weapons', parts: [
    ['Choosing', [['1', 'Rifle'], ['2', 'Pistol'], ['3', 'Knife'], ['4', 'Sniper rifle'], ['Q', 'Set a claymore']]],
    ['Using', [['Left_click', 'Shoot or strike. With empty hands: punch'], ['Right_click', 'Hold to aim'], ['R', 'Reload']]],
    ['Sniper rifle', [['Wheel', 'While you aim: nearer or further'], ['Shift', 'While you aim: hold your breath']]],
  ] },
  { id: 'station', name: 'Last Stop', parts: [
    ['In the station', [['1 2 3 4', 'Weapons. After a wave: choose an upgrade'], ['B', 'Put your points away, so that nobody can take them'], ['E', 'Ammo and first aid. Hold it beside a player who is down'], ['G', 'Throw a flare: the dead run after it'], ['F', 'Flashlight'], ['T', 'Overdrive, once the bar is full'], ['Y', 'Roulette, for 1,500 points'], ['N', 'Microphone'], ['Tab', 'Everybody\'s points']]],
    ['Points', [['Chain', 'One after another without a pause: every point counts more'], ['Pot', 'What you win is at risk until you press B or the wave ends'], ['×2', 'The green ring moves around. Inside it everything counts double']]],
  ] },
  { id: 'more', name: 'More', parts: [
    ['Everywhere', [['Esc', 'Pause'], ['F4', 'Admin menu'], ['M', 'Map of the country'], ['F8', 'Console: /help, /emotemenu, /quit'], ['I', 'Sound off and on'], ['Y', 'Microphone on or off'], ['N', 'Day or night'], ['B', 'Back to the room'], ['H', 'Hide everything on screen'], ['O', 'Full screen'], ['F9', 'Realistic picture on or off'], ['5 6 7 8 9', 'Faces: happy, angry, sad, relaxed, surprised'], ['0', 'Normal face']]],
    ['Webcam, in the room', [['C', 'Calibrate'], ['P', 'Show the camera picture']]],
  ] },
];
