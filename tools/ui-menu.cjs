// The top bar's theme and language menu (header-menu D5), for the browser checks: open the menu, press a theme or a
// language, close it again, as a listener would. The buttons keep their data-uitheme and data-lang attributes.
const openMenu = async page => {
  if (await page.isHidden('#ui-menu')) { await page.click('#open-menu'); await page.waitForSelector('#ui-menu:not([hidden])'); }
};
const closeMenu = async page => {
  if (await page.isVisible('#ui-menu')) { await page.click('#ui-menu-close'); await page.waitForSelector('#ui-menu', { state: 'hidden' }); }
};
const pick = async (page, sel) => { await openMenu(page); await page.click(`#ui-menu ${sel}`); await closeMenu(page); };
const pickUi = (page, ui) => pick(page, `[data-uitheme="${ui}"]`);
const pickLang = (page, lang) => pick(page, `[data-lang="${lang}"]`);

module.exports = { openMenu, closeMenu, pickUi, pickLang };
