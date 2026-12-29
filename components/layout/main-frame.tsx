import FrameVideoBackground from "./frame-video-background";
import LoadingProgress from "./loading-progress";
import SongAccent from "./song-accent";
import SongProgress from "./song-progress";
import UnitChibis from "./unit-chibis";
import WinterSnow from "./winter-snow";
import CreditsDialog from "./credits-dialog";
import styles from "./main-frame.module.css";

/**
 * The rounded frame every portfolio page sits in. It's a fixed, decorative
 * layer drawn behind the pages (which render on top of it), so page slides
 * never move it. The bottom navigation sits in a notch cut into its bottom
 * edge; see .navigationGroup in portfolio-navbar.module.css.
 *
 * Its size and the spacing around it come from the --frame-* variables below,
 * which the navbar, the page wrapper and the home profile also use.
 */
export default function MainFrame() {
  return (
    <>
      <div className={styles.frame} data-main-frame aria-hidden="true">
        <FrameVideoBackground />
        <SongAccent />
        <SongProgress />
      </div>
      {/* In front of the pages: the outer border with the loading bar in it,
          and the snow lying on it. */}
      <div className={styles.border} aria-hidden="true">
        <LoadingProgress />
        <WinterSnow />
      </div>
      <UnitChibis />
      {/* In the gap under the frame: the GitHub name at its bottom-left
          corner, the credits at its bottom-right. */}
      <a
        className={`${styles.frameLink} ${styles.copyright}`}
        href="https://github.com/tsundereyuki"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className={styles.name}>tsundereyuki</span>
      </a>
      <CreditsDialog />
    </>
  );
}
