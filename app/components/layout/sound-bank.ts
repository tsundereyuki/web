// The sound engine and the sounds for clicks and page changes. Sound effects
// import this lazily, so it stays out of the first page load.
export { playSound, preloadSound } from "@/components/sounds/react-bits-sound";
export { default as nib } from "@/components/sounds/nib";
export { default as notch } from "@/components/sounds/notch";
export { default as swish } from "@/components/sounds/swish";
