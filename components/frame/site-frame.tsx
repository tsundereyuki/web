import FrameVideoBackground from "./frame-video-background";
import SongAccent from "./song-accent";
import styles from "./main-frame.module.css";

/**
 * The rounded frame every portfolio page sits in. It's a fixed, decorative
 * layer drawn behind the pages (which render on top of it), so page slides
 * never move it. The bottom navigation sits in a notch cut into its bottom
 * edge; see .navigationGroup in portfolio-navbar.module.css.
 *
 * Its size and the spacing around it come from the --frame-* variables in
 * main-frame.module.css, which the navbar, the page wrapper and the home
 * profile also use.
 *
 * On pages without the frame (the docs) it's parked: hidden, with its video
 * paused, so on the way back the video goes on from the same picture.
 */
export default function SiteFrame({ parked }: { parked: boolean }) {
  return (
    <>
      <div
        className={styles.frame}
        data-main-frame={parked ? undefined : ""}
        hidden={parked}
        aria-hidden="true"
      >
        <FrameVideoBackground parked={parked} />
      </div>
      {/* Not in the frame, which would clip its strips at the screen's edges. */}
      {!parked && <SongAccent />}
    </>
  );
}
