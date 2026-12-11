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
  return <div className={styles.frame} data-main-frame aria-hidden="true" />;
}
