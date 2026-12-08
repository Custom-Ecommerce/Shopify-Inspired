import { THEME_COOKIE, THEME_IDS } from "@markaz/design-tokens";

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
