import { FONT_COOKIE, FONT_IDS, FONT_PUBLIC_PATH, MOTION_CHOICES, MOTION_COOKIE, THEME_COOKIE, THEME_IDS, fontPreloads } from "@markaz/design-tokens";

/**
 * Sprint 15 phase 3: the marketing pages are static, so the server cannot read the visitor's theme cookie. The page is rendered in the PLATFORM's default theme
 * and this tiny script, in <head> and blocking, runs before anything is painted: it reads the user's own choice (the cookie `mz-theme`, "<theme>.<mode>") and, when
 * there is one, sets data-theme (and the dark class for an explicit dark) on <html>. A visitor with no cookie keeps the platform default and sees no change at all.
 * It mirrors parseThemeCookie in @markaz/design-tokens: a cookie that is not on the whitelist, too long, or malformed is ignored.
 *
 * Light and dark belong to next-themes, whose own script (further down, in <body>) reads localStorage "theme" and would take the dark class off again when this
 * site has nothing stored. So an explicit light or dark in the cookie is handed to it there. "mz-seed" remembers that the stored value came from the cookie: while
 * the two agree the cookie keeps deciding, and once the visitor picks something else with the toggle on this site, that choice is left alone.
 */
export function themeBootScript(): string {
  return (
    "(function(){try{" +
    "var c=document.cookie.match(/(?:^|; )" + THEME_COOKIE + "=([^;]*)/);" +
    "var v=c&&c[1].length<41?decodeURIComponent(c[1]).split('.'):[];if(v.length>2)v=[];" +
    "var e=document.documentElement;" +
    "if(" + JSON.stringify(THEME_IDS) + ".indexOf(v[0])>-1)e.setAttribute('data-theme',v[0]);" +
    "var m=v[1]==='dark'||v[1]==='light'?v[1]:'';if(m==='dark')e.classList.add('dark');" +
    "var L=localStorage,s=L.getItem('theme'),k=L.getItem('mz-seed');" +
    "if(!s||s===k){if(m){L.setItem('theme',m);L.setItem('mz-seed',m)}else if(k){L.removeItem('theme');L.removeItem('mz-seed')}}" +
    "}catch(_){}})()"
  );
}

/**
 * Phase 5: the font pairing, the same way. A second small head script: it reads the visitor's own pairing (the cookie `mz-font`, mirroring parseFontCookie),
 * sets <html data-font> and preloads the two files the ACTIVE pairing draws the first screen with. Preloading here and not in the markup is what keeps a
 * visitor with their own pairing from also fetching the platform's.
 */
export function fontBootScript(): string {
  const end = "-normal.woff2";
  const files = Object.fromEntries(FONT_IDS.map((id) => [id, fontPreloads(id).map((url) => url.slice(FONT_PUBLIC_PATH.length, -end.length))]));
  return (
    "(function(){try{" +
    "var e=document.documentElement,c=document.cookie.match(/(?:^|; )" + FONT_COOKIE + "=([^;]*)/),f=" + JSON.stringify(files) + ";" +
    "if(c&&" + JSON.stringify(FONT_IDS) + ".indexOf(c[1])>-1)e.setAttribute('data-font',c[1]);" +
    "(f[e.getAttribute('data-font')]||[]).forEach(function(n){" +
    "var l=document.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='anonymous';" +
    "l.href='" + FONT_PUBLIC_PATH + "'+n+'" + end + "';document.head.appendChild(l)})" +
    "}catch(_){}})()"
  );
}

/** Phase 5: the visitor's own "Reduced" or "Full" (cookie `mz-motion`, mirroring parseMotionCookie). Without one, the device setting decides (motion.css). */
export function motionBootScript(): string {
  return (
    "(function(){try{" +
    "var c=document.cookie.match(/(?:^|; )" + MOTION_COOKIE + "=([^;]*)/);" +
    "if(c&&" + JSON.stringify(MOTION_CHOICES) + ".indexOf(c[1])>-1)document.documentElement.setAttribute('data-motion',c[1])" +
    "}catch(_){}})()"
  );
}
