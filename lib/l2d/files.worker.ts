import { getFile, type FileReply, type FileRequest } from "./files";

// Typed for a page, whose postMessage takes an origin.
const reply = (message: FileReply, transfer: Transferable[] = []) =>
  postMessage(message, { transfer });

addEventListener("message", async (event: MessageEvent<FileRequest>) => {
  const { url } = event.data;
  try {
    const file = await getFile(event.data, (bytes) => reply({ url, bytes }));
    reply({ url, file }, [file]);
  } catch (error) {
    reply({ url, error: String(error) });
  }
});
