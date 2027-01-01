import Live2dMascot from "./live2d-mascot";
import FrameLine from "./frame-line";
import LoadingProgress from "./loading-progress";
import UnitChibis from "./unit-chibis";
import WinterSnow from "./winter-snow";
import CreditsDialog from "./credits-dialog";
import styles from "./main-frame.module.css";

/**
 * What sits on the frame (site-frame.tsx): its border and accent line, the snow, the
 * characters and the links under it.
 */
export default function MainFrame() {
  return (
    <>
      <Live2dMascot />
      {/* In front of the pages: the outer border with the loading bar in it,
          and the snow lying on it. */}
      <div className={styles.border} aria-hidden="true">
        <LoadingProgress />
        <WinterSnow />
      </div>
      <FrameLine />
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
