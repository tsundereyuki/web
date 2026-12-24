// The sound engine and every recipe the site plays. Sound effects import this
// lazily: the typing sounds carry ~140 KB of samples, which have no place in
// the first page load.
export { playSound, preloadSound } from "@/components/sounds/react-bits-sound";
export { default as nib } from "@/components/sounds/nib";
export { default as notch } from "@/components/sounds/notch";
export { default as swish } from "@/components/sounds/swish";
export { default as keycap } from "@/components/sounds/keycap";
export { default as enter } from "@/components/sounds/enter";
export { default as erase } from "@/components/sounds/erase";
