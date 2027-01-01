/** Added to the address of a file that is served scrambled. */
export const SCRAMBLED = ".bin";

/**
 * Scrambles a file, or unscrambles a scrambled one: the two are the same. Call
 * the result with each chunk in order; it changes them in place.
 *
 * It keeps the model from being saved as is from its address or the browser's
 * network list. It isn't encryption: the page has to be able to undo it, so
 * anyone who reads this code can too. (Web Crypto would be no safer, and is
 * missing over plain HTTP, such as the dev server on a phone.)
 */
export function scrambler(path: string) {
  // FNV-1a, so every file gets its own pattern.
  let state = 0x811c9dc5;
  for (let i = 0; i < path.length; i++)
    state = Math.imul(state ^ path.charCodeAt(i), 0x01000193);
  state ||= 1;
  let used = 4;
  let word = 0;

  return (chunk: Uint8Array<ArrayBuffer>) => {
    for (let i = 0; i < chunk.length; i++) {
      if (used === 4) {
        // xorshift32
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        word = Math.imul(state, 0x9e3779b1);
        used = 0;
      }
      chunk[i] ^= word >>> (used++ * 8);
    }
    return chunk;
  };
}
