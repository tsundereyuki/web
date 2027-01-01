import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  THAI_IDN_HOSTS,
} from "../site-settings";

/** Pages in English, or without the site's language setting. */
const NOT_THAI = /^\/(?:en|docs|newtab|nt|mdeditor|nf|_nf|r|redirect)(?:\/|$)/;

/**
 * Runs in <head>: preloads the Thai font (Noto Sans Thai) for visitors who will see
 * Thai, and nobody else. The language is only known in the browser, and picked
 * after hydration, so without this the font is found late, after the text has
 * already switched. The order is the one getSnapshot() uses in
 * site-settings-provider.tsx: the address, a Thai host, the saved choice, then
 * the browser's languages.
 */
export function thaiFontPreloadScript(fonts: readonly string[]): string {
  return `(()=>{try{
var p=location.pathname,l;
if(${NOT_THAI}.test(p))return;
if(/^\\/th(\\/|$)/.test(p))l="th";
if(!l){var m=decodeURIComponent(location.hash).toLowerCase().match(/^#(?:lang=)?(en|th)$/);l=m&&m[1]}
if(!l&&${JSON.stringify(THAI_IDN_HOSTS)}.includes(location.hostname.replace(/^www\\./,"")))l="th";
if(!l){try{var s=(JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)}))||{}).language;if(s==="en"||s==="th")l=s}catch(e){}}
if(!l)l=(navigator.languages||[navigator.language]).map(function(x){return x.toLowerCase().split("-")[0]}).find(function(x){return x==="en"||x==="th"})||${JSON.stringify(DEFAULT_SETTINGS.language)};
if(l!=="th")return;
${JSON.stringify(fonts)}.forEach(function(h){var k=document.createElement("link");k.rel="preload";k.as="font";k.type="font/woff2";k.crossOrigin="anonymous";k.href=h;document.head.appendChild(k)});
}catch(e){}})()`;
}
