// The «Suona questo» block of a tab with an object of its own (play-source D3). The tab renders the slot where its
// Play was; src/main.js sets html(tab) (the button while the object does not sound from the bar, else its name and
// state in the bar) and refreshes the slot when that changes.
export const playHere = { html: () => '' };
export const phSlot = tab => `<div class="play-here" data-ph="${tab}">${playHere.html(tab)}</div>`;
