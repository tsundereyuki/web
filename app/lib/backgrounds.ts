/**
 * The site's still backgrounds, in public/bg (WebP). Shown in the frame when
 * no music video is playing (frame-video-background.tsx). Add a file there
 * and its number here to include it.
 */
export const BACKGROUNDS = Array.from(
  { length: 14 },
  (_, i) => `/bg/${i + 1}.webp`,
);

/** A random background, never `previous` when there's another to pick. */
export function randomBackground(previous = "", random = Math.random) {
  const choices = BACKGROUNDS.filter((src) => src !== previous);
  const pool = choices.length ? choices : BACKGROUNDS;
  return pool[Math.floor(random() * pool.length)];
}

/** Each background's sizes (public/bg/sm, bg/md and bg), for <img srcset>. */
export const BACKGROUND_WIDTHS = [
  ["/bg/sm/", 900],
  ["/bg/md/", 1280],
  ["/bg/", 1920],
] as const;

/** On a slow link only the smallest copy is offered, whatever the screen. */
export function backgroundSrcSet(src: string, slow = false): string {
  return (slow ? BACKGROUND_WIDTHS.slice(0, 1) : BACKGROUND_WIDTHS)
    .map(([folder, width]) => `${src.replace("/bg/", folder)} ${width}w`)
    .join(", ");
}

/** Pages without the frame (route-shell.tsx), which never show a still. */
const NO_FRAME =
  /^\/(?:(?:[a-z]{2}\/)?docs|newtab|nt|mdeditor|nf|_nf|r|redirect)(?:\/|$)/;

/**
 * Runs in <head> before the page renders: picks the visit's still and starts
 * downloading it right away (the copy for this screen, at high priority), so
 * it doesn't wait for React to hydrate. It also paints it through the frame's
 * --first-still (main-frame.module.css) until the <img> takes over. The pick waits on
 * window.__firstBackground for StillBackground to use.
 */
export const backgroundPreloadScript = `(()=>{try{
if(${NO_FRAME}.test(location.pathname))return;
var b=${JSON.stringify(BACKGROUNDS)},s=b[Math.floor(Math.random()*b.length)];
window.__firstBackground=s;
var w=${JSON.stringify(BACKGROUND_WIDTHS)},c=navigator.connection||{};
// As onSlowConnection() in network.ts.
if(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType))w=w.slice(0,1);
var l=document.createElement("link");l.rel="preload";l.as="image";
l.setAttribute("imagesrcset",w.map(function(x){return s.replace("/bg/",x[0])+" "+x[1]+"w"}).join(", "));
l.setAttribute("imagesizes","100vw");l.setAttribute("fetchpriority","high");
document.head.appendChild(l);
var need=innerWidth*(devicePixelRatio||1),f=w[w.length-1][0];
for(var i=0;i<w.length;i++)if(w[i][1]>=need){f=w[i][0];break}
document.documentElement.style.setProperty("--first-still","url("+s.replace("/bg/",f)+")")}catch(e){}})()`;

/** The still the <head> script picked and preloaded for this visit. */
export function takeFirstBackground(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const first = (window as Window & { __firstBackground?: string })
    .__firstBackground;
  return first && BACKGROUNDS.includes(first) ? first : undefined;
}
