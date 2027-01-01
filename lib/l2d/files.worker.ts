import type { FileReply, FileRequest } from "./files";
import { unscrambled } from "./unscramble";

// Typed for a page, whose postMessage takes an origin.
const reply = (message: FileReply, transfer: Transferable[] = []) =>
  postMessage(message, { transfer });

addEventListener("message", async (event: MessageEvent<FileRequest>) => {
  const { url, image } = event.data;
  try {
    const response = await unscrambled(url, (bytes) => reply({ url, bytes }));
    const file = image
      ? await createImageBitmap(await response.blob())
      : await response.arrayBuffer();
    reply({ url, file }, [file]);
  } catch (error) {
    reply({ url, error: String(error) });
  }
});
