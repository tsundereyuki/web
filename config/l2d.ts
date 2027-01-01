/**
 * How the Live2D model on Home and /l2d looks: true is on, false is off.
 * /l2d's "Save to config" button rewrites the values here.
 *
 * Only one of each set marked "one of" can be on; if more are true, the last wins.
 */
export const L2D_OPTIONS = {
  // Face
  blush: false,
  angry: false,
  gloomy: false,
  tears: false,
  blood: false,
  tongue: false,
  "no-piercing": true,
  "no-drool": false,
  "no-eye-mole": true,
  "no-mouth-mole": true,

  // Eyes
  // one of (eyes):
  stars: false,
  hearts: false,
  // any:
  "round-pupils": true,
  "no-highlights": false,
  glasses: true,
  eyepatch: false,

  // Hands
  // one of (hands):
  shh: false,
  cheek: false,
  // any:
  "right-cheek": false,
  // one of (hands):
  mic: false,
  tarot: false,
  "tarot-reverse": true,
  "cotton-swab": false,
  "cotton-swab-plain": false,
  dagger: false,

  // Hair
  "black-hair": true,
  // one of (bangs):
  "short-bangs": false,
  "long-bangs": false,
  // one of (sideburns):
  "short-sideburns": false,
  "long-sideburns": false,
  "no-sideburns": true,
  // one of (back-hair):
  "short-back-hair": false,
  "long-back-hair": false,

  // Head
  "no-horns": true,
  "no-horn-veil": false,
  "no-ears": false,
  "no-rose": false,
  "no-left-veil": false,
  "no-right-headwear": false,

  // Outfit
  // one of (skirt):
  "short-skirt": false,
  "shorter-skirt": true,
  "longer-skirt": false,
  // any:
  "no-back-skirt": false,
  "no-sleeves": false,
  "no-sleeve-ruffles": false,
  "no-chest-veil": false,
  "no-chest-strap": false,

  // Pose
  lean: false,
  // one of (legs):
  "legs-apart": false,
  "legs-together": false,
  // any:
  breath: false,
  flash: false,
  "flying-head": false,
};

/**
 * How big the model is on Home, and where. Phones have their own values, as the
 * bio leaves her less room there.
 *
 * size: 1 is the usual size, 1.5 half as big again.
 * offset: from her usual place, in percent of her own width (x) and height (y),
 * so it looks the same on every screen. Positive x is right, positive y is down.
 * Moved up, she shows where the picture of her ends.
 */
export const L2D_PLACEMENT = {
  desktop: { size: 1.32, offset: { x: 5, y: 9 } },
  phone: { size: 1.25, offset: { x: 0, y: 14.5 } },
};
