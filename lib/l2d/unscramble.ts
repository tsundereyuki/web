import { SCRAMBLED, scrambler } from "./scramble";

/** Progress is told about this often, or every chunk would be a message. */
const REPORT_BYTES = 256 * 1024;

/**
 * Downloads the file at `url` from its scrambled address, unscrambling it as it
 * arrives. `onBytes` gets the bytes since it was last called.
 */
export async function unscrambled(
  url: string,
  onBytes?: (bytes: number) => void,
) {
  const response = await fetch(url + SCRAMBLED);
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  const unscramble = scrambler(url.slice(url.lastIndexOf("/") + 1));
  let unreported = 0;
  const plain = response.body!.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, out) {
        unreported += chunk.length;
        if (unreported >= REPORT_BYTES) {
          onBytes?.(unreported);
          unreported = 0;
        }
        out.enqueue(unscramble(chunk));
      },
    }),
  );
  return new Response(plain);
}
