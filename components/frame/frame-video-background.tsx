"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { spotifyStream } from "@/lib/status/status-stream";
import { normalizeSpotify } from "@/lib/lyrics/spotify";
import {
  preloadBackgroundSelection,
  resolveBackgroundVideo,
} from "@/lib/theme/background-video";
import {
  backgroundSrcSet,
  randomBackground,
  takeFirstBackground,
} from "@/lib/theme/backgrounds";
import { onSlowConnection } from "@/lib/network";
import styles from "./main-frame.module.css";

/** How long after the page's load event before any background work starts. */
const START_DELAY_MS = 100;
/** While no video shows for the song, look again this often, up to this many times. */
const RECHECK_MS = 15_000;
const MAX_RECHECKS = 40;
const SEP = "\u0000";

// The track key ("title\0artist\0backgroundsVersion", or "" when nothing is
// playing), cached per stream snapshot so re-renders happen only when the
// track changes or the API's once-a-minute check finds new background files.
let lastData: unknown;
let lastKey = "";
function trackKey(): string {
  const { data } = spotifyStream.getSnapshot();
  // Nothing received yet, e.g. just back from the docs: still the same song.
  if (data && data !== lastData) {
    lastData = data;
    const view = normalizeSpotify(data);
    const version =
      data && typeof data === "object" && "backgroundsVersion" in data
        ? String(data.backgroundsVersion)
        : "";
    lastKey =
      view?.isPlaying && view.title.trim() && view.artist.trim()
        ? `${view.title}${SEP}${view.artist}${SEP}${version}`
        : "";
  }
  return lastKey;
}
const noop = () => () => {};
const empty = () => "";

/**
 * The now-playing music video behind the frame's content. Only the background
 * selection (/v3/usebg) is fetched at once; the rest waits until 0.1s after load; until a video is actually playing, the frame's own
 * gradient stays as it is.
 */
export default function FrameVideoBackground({
  parked = false,
}: {
  /** Hidden for now: hold the video where it is, and look nothing up. */
  parked?: boolean;
}) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    // On Data Saver or a slow link the music video, the page's largest
    // download, is skipped and the still background stays.
    if (onSlowConnection()) return;
    // The background selection (MV type, intro offset) first, right away, so
    // it's ready when the song is known.
    preloadBackgroundSelection();
    let timer: number | undefined;
    const arm = () => {
      timer = window.setTimeout(() => setStarted(true), START_DELAY_MS);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      window.clearTimeout(timer);
    };
  }, []);

  // Reuses the existing Spotify socket; only subscribed after the delay.
  const key = useSyncExternalStore(
    started && !parked ? spotifyStream.subscribe : noop,
    started ? trackKey : empty,
    empty,
  );

  // The resolved video for a track; ignored once that track is no longer
  // playing, so a stopped or changed track never shows the old video.
  const [resolved, setResolved] = useState({ track: "", src: "", offset: 0 });
  const [failed, setFailed] = useState("");
  // Bumped to look for the video again, e.g. once the API has downloaded it.
  const [recheck, setRecheck] = useState(0);
  // Coming back to the tab gives a video that failed meanwhile another try.
  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) setFailed("");
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  const track = key.slice(0, key.lastIndexOf(SEP));

  useEffect(() => {
    if (!key) return;
    void recheck;
    const [title, artist] = key.split(SEP);
    const track = `${title}${SEP}${artist}`;
    const controller = new AbortController();
    resolveBackgroundVideo(title, artist, controller.signal).then(
      (next) => {
        if (controller.signal.aborted) return;
        // Same URL keeps the current element and download untouched.
        const src = next?.src ?? "";
        const offset = next?.offset ?? 0;
        setResolved((current) =>
          current.src === src &&
          current.track === track &&
          current.offset === offset
            ? current
            : { track, src, offset },
        );
      },
      () => {
        if (!controller.signal.aborted)
          setResolved({ track, src: "", offset: 0 });
      },
    );
    return () => controller.abort();
  }, [key, recheck]);

  // A failed video is tried again once the API reports changed files.
  const resolvedSrc =
    key && resolved.track === track && resolved.src
      ? `${resolved.src}#t=${resolved.offset}`
      : "";
  const target =
    resolvedSrc && failed !== `${resolvedSrc}${SEP}${key}` ? resolvedSrc : "";

  // No video for this song yet (not downloaded, or it failed): keep checking,
  // so it appears once the download finishes, without reloading the page.
  const missing = Boolean(key) && !target;
  const rechecks = useRef({ key: "", count: 0 });
  useEffect(() => {
    if (!missing || parked) return;
    if (rechecks.current.key !== key) rechecks.current = { key, count: 0 };
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (++rechecks.current.count > MAX_RECHECKS)
        return window.clearInterval(timer);
      setFailed("");
      setRecheck((value) => value + 1);
    }, RECHECK_MS);
    return () => window.clearInterval(timer);
  }, [missing, parked, key]);

  // The video on screen and the one fading out after it, so changes cross-fade.
  const [shown, setShown] = useState("");
  const [leaving, setLeaving] = useState("");
  // While the next song's video is still being looked up, keep the current
  // one, so a song change goes straight from video to video instead of
  // flashing the still background in between.
  const resolving = Boolean(key) && resolved.track !== track;
  if (target !== shown && !resolving) {
    setLeaving(shown);
    setShown(target);
  }

  // Which video is actually playing on screen, if any.
  const [playing, setPlaying] = useState("");
  // The old video keeps the still hidden while the new one starts.
  const videoOn =
    Boolean(shown) &&
    (playing === shown || (Boolean(leaving) && playing === leaving));

  return (
    <>
      <StillBackground videoOn={videoOn} />
      {leaving && leaving !== shown && (
        <MusicVideo
          key={leaving}
          src={leaving}
          leaving
          parked={parked}
          onGone={() => setLeaving("")}
          onFail={() => setLeaving("")}
        />
      )}
      {shown && (
        <MusicVideo
          key={shown}
          src={shown}
          parked={parked}
          onPlaying={() => setPlaying(shown)}
          onStopped={() =>
            setPlaying((current) => (current === shown ? "" : current))
          }
          onFail={() => setFailed(`${shown}${SEP}${key}`)}
        />
      )}
    </>
  );
}

/**
 * A random still from public/bg behind the frame's content while no music
 * video is playing: picked on each visit or reload, and again each time a
 * video stops. Picked after hydration, so server and client HTML agree.
 */
function StillBackground({ videoOn }: { videoOn: boolean }) {
  const [src, setSrc] = useState("");
  const [loaded, setLoaded] = useState("");
  // Decided once, so a changing connection doesn't swap the image.
  const [slow] = useState(onSlowConnection);
  const wasOn = useRef(false);
  useEffect(() => {
    // First run (the visit), or a video just stopped: a new random still.
    if (!src || (wasOn.current && !videoOn))
      // The visit's first still is the one the <head> script preloaded.
      setSrc((!src && takeFirstBackground()) || randomBackground(src));
    wasOn.current = videoOn;
  }, [videoOn, src]);
  useEffect(() => {
    // The <img> (or a video) now covers the frame: drop the early CSS copy.
    if ((src && loaded === src) || videoOn)
      document.documentElement.style.removeProperty("--first-still");
  }, [src, loaded, videoOn]);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a decorative full-bleed layer, already WebP
    <img
      key={src}
      src={src}
      // The browser picks the copy for the screen's width and pixel density:
      // public/bg/sm (900px, phones), bg/md (1280px, tablets and small
      // laptops) or the full 1920px one; on a slow link, always the 900px one.
      srcSet={backgroundSrcSet(src, slow)}
      sizes="100vw"
      // The visit's first still is already preloaded by the <head> script.
      alt=""
      aria-hidden="true"
      decoding="async"
      className={styles.still}
      data-visible={(loaded === src && !videoOn) || undefined}
      onLoad={() => setLoaded(src)}
    />
  );
}

/** How often a showing video is checked for having stalled. */
const WATCH_MS = 2000;
/** Errors this soon after the page comes back are from being in the background: reload instead. */
const RETURN_GRACE_MS = 5000;
/** Reloads tried for one video before it counts as failed. */
const MAX_REVIVES = 3;

/** "url#t=3" → the URL and the 3s intro offset. */
function splitOffset(id: string): [string, number] {
  const at = id.lastIndexOf("#t=");
  return [id.slice(0, at), Number(id.slice(at + 3)) || 0];
}

// Where each video was when the frame went away (the docs have no frame), so
// it picks up from there on the way back instead of starting over. Kept in the
// tab's session storage, which also survives a full page load.
const POSITION_KEY = "frame-video-position";
type Position = { src: string; time: number; duration: number; at: number };

function savePosition(src: string, video: HTMLVideoElement) {
  const { currentTime: time, duration } = video;
  if (!(time > 0) || !Number.isFinite(duration)) return;
  try {
    const position: Position = { src, time, duration, at: Date.now() };
    sessionStorage.setItem(POSITION_KEY, JSON.stringify(position));
  } catch {}
}

/**
 * Where `src` would be now had it kept playing since it was saved, looping
 * back to `offset` at its end; `offset` when nothing was saved for it.
 */
function resumeAt(src: string, offset: number) {
  let saved: Position | null = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(POSITION_KEY) ?? "null");
  } catch {}
  if (saved?.src !== src) return offset;
  const length = saved.duration - offset;
  if (!(length > 0)) return offset;
  const time = saved.time + Math.max(0, Date.now() - saved.at) / 1000;
  return offset + ((((time - offset) % length) + length) % length);
}

function MusicVideo({
  src,
  leaving = false,
  parked,
  onFail,
  onGone,
  onPlaying,
  onStopped,
}: {
  src: string;
  leaving?: boolean;
  parked: boolean;
  onFail: () => void;
  onGone?: () => void;
  onPlaying?: () => void;
  onStopped?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const fail = useRef(onFail);
  const gone = useRef(onGone);
  const stopped = useRef(onStopped);
  const errorHandler = useRef(() => fail.current());
  const held = useRef(false);
  useEffect(() => {
    // Browsers pause or interrupt media in hidden tabs; that is not a failure.
    fail.current = () => {
      if (!document.hidden) onFail();
    };
    gone.current = onGone;
    stopped.current = onStopped;
  });
  // Never shown: nothing to fade out.
  useEffect(() => {
    if (leaving && !visible) gone.current?.();
  }, [leaving, visible]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // A decorative layer: it must autoplay silently or not show at all, never
    // with a play button. iOS Safari only autoplays a video that is muted and
    // inline, and React sets `muted` only as a property (never the attribute),
    // so set both, as property and attribute, before any play().
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.controls = false;
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("disablepictureinpicture", "");
    video.setAttribute("disableremoteplayback", "");
    video.setAttribute("x-webkit-airplay", "deny");
    video.removeAttribute("controls");
    // Set here, not as a prop, so a cleanup + re-run (Strict Mode) restores it.
    // The #t= media fragment starts playback after the intro.
    const [url, offset] = splitOffset(src);
    const start = resumeAt(src, offset);
    video.src = start ? `${url}#t=${start.toFixed(2)}` : url;
    video.loop = !offset;
    // The fragment is only a hint some browsers ignore (or drop on a server
    // without range support): seek there explicitly once the length is known.
    const skipIntro = () => {
      if (start > 0 && video.currentTime < start - 0.5)
        video.currentTime = start;
    };
    if (start > 0) {
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) skipIntro();
      else video.addEventListener("loadedmetadata", skipIntro, { once: true });
    }
    // A paused or emptied video is hidden again (iOS Safari draws its own
    // play button over a paused one, e.g. after a blocked play() or a reload),
    // until 'playing' shows it once more. A leaving video just fades out.
    const hide = () => {
      if (held.current || leaving || (video.ended && offset)) return;
      setVisible(false);
      stopped.current?.();
    };
    video.addEventListener("pause", hide);
    video.addEventListener("emptied", hide);
    // Loop back to the offset, not to the intro.
    const replay = () => {
      video.currentTime = offset;
      video.play().catch(() => {
        if (!leaving) {
          setVisible(false);
          stopped.current?.();
        }
      });
    };
    if (offset) video.addEventListener("ended", replay);

    // Phones (iOS Safari above all) pause the video in a background tab or app,
    // and may drop its download or decoder; coming back, it can sit frozen or
    // fire an error. Bring it back from where it was instead of giving up.
    let revives = 0;
    // Not on first load: a video that fails then (missing, 404) fails at once
    // instead of being reloaded as if the page had just come back.
    let returnedAt = -Infinity;
    // Some browsers (iOS in Low Power Mode) block even a muted autoplay until
    // the visitor interacts; the video stays hidden until then and is tried
    // again on the first tap, click or key press.
    const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
    const waitForGesture = () => {
      for (const type of GESTURES)
        document.addEventListener(type, onGesture, { passive: true });
    };
    const stopWaiting = () => {
      for (const type of GESTURES)
        document.removeEventListener(type, onGesture);
    };
    function onGesture() {
      stopWaiting();
      if (video && video.paused && video.getAttribute("src")) play();
    }
    const play = () => {
      if (held.current) return;
      video.muted = true;
      video.play().then(stopWaiting, (error: unknown) => {
        if ((error as Error)?.name === "AbortError") return;
        waitForGesture();
      });
    };
    const reload = () => {
      if (!video.getAttribute("src") || revives >= MAX_REVIVES) return false;
      revives++;
      const at = video.currentTime;
      video.addEventListener(
        "loadedmetadata",
        () => {
          if (at > 0 && Number.isFinite(at)) video.currentTime = at;
        },
        { once: true },
      );
      video.load();
      play();
      return true;
    };
    const broken = () =>
      Boolean(video.error) ||
      video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
    const resume = () => {
      if (held.current || document.hidden || !video.getAttribute("src")) return;
      returnedAt = performance.now();
      if (broken()) reload();
      else if (video.paused) play();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", resume);
    // A playing video whose time stops moving while nothing is downloading (a
    // dropped connection) is reloaded; one still downloading is left to finish.
    let lastTime = -1;
    let stuckFor = 0;
    const watch = window.setInterval(() => {
      if (held.current || document.hidden || !video.getAttribute("src")) return;
      if (video.paused) return play();
      const moving = video.currentTime !== lastTime;
      lastTime = video.currentTime;
      stuckFor = moving ? 0 : stuckFor + WATCH_MS;
      if (
        stuckFor >= 2 * WATCH_MS &&
        video.networkState !== HTMLMediaElement.NETWORK_LOADING
      ) {
        stuckFor = 0;
        reload();
      }
    }, WATCH_MS);
    // Playing again resets the reload budget.
    const recovered = () => {
      revives = 0;
    };
    video.addEventListener("playing", recovered);
    errorHandler.current = () => {
      // In the background, or just back from it: reload rather than fail.
      if (document.hidden) return;
      if (performance.now() - returnedAt < RETURN_GRACE_MS && reload()) return;
      fail.current();
    };
    video.play().then(stopWaiting, (error: unknown) => {
      if (!video.isConnected || (error as Error)?.name === "AbortError") return;
      if ((error as Error)?.name === "NotAllowedError") waitForGesture();
      else fail.current();
    });
    return () => {
      video.removeEventListener("ended", replay);
      video.removeEventListener("loadedmetadata", skipIntro);
      video.removeEventListener("playing", recovered);
      video.removeEventListener("pause", hide);
      video.removeEventListener("emptied", hide);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
      stopWaiting();
      window.clearInterval(watch);
      errorHandler.current = () => fail.current();
      if (!leaving) savePosition(src, video);
      // Release the network connection and decoder.
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [src, leaving]);
  // Held where it is while parked. After the effect above, which starts it.
  useEffect(() => {
    const wasHeld = held.current;
    held.current = parked;
    if (parked) ref.current?.pause();
    // Blocked or interrupted: the watch above tries again.
    else if (wasHeld) ref.current?.play().catch(() => {});
  }, [parked]);
  return (
    <video
      ref={ref}
      className={styles.video}
      data-visible={(visible && !leaving) || undefined}
      autoPlay
      muted
      playsInline
      controls={false}
      controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
      disablePictureInPicture
      disableRemotePlayback
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      // Shown only once frames are really moving, never on canplay/loadeddata,
      // so a video the browser won't start never appears (nor its play button).
      onPlaying={(event) => {
        if (event.currentTarget.paused) return;
        setVisible(true);
        onPlaying?.();
      }}
      onError={() => errorHandler.current()}
      onTransitionEnd={() => {
        if (leaving) gone.current?.();
      }}
    />
  );
}
