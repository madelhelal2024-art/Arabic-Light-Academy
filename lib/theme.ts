// Light and dark themes. The visitor's choice is kept in this browser
// ("ala-theme"); without one, the device's setting decides. This script runs
// in <head> before anything is drawn, so a dark page never flashes white.
export const THEME_BOOT =
  "(function(){try{var t=localStorage.getItem('ala-theme');" +
  "if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';" +
  "document.documentElement.setAttribute('data-theme',t)}catch(e){}})()";
