export const THEME_STORAGE_KEY = 'theme'

/**
 * Runs before first paint, to avoid a flash of the wrong theme. localStorage
 * throws when cookies are blocked, in which case the system theme applies.
 */
export const THEME_SCRIPT = `(function () {
  var theme = null;
  try { theme = localStorage.getItem('${THEME_STORAGE_KEY}'); } catch (error) {}
  if (theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark');
  }
})();`
