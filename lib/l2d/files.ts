import { unscrambled } from "./unscramble";

export type FileRequest = { url: string; image?: boolean };
export type FileReply = {
  url: string;
  bytes?: number;
  file?: ArrayBuffer | ImageBitmap;
  error?: string;
};

/** Downloads and unscrambles a file, and decodes it if it's an image. */
export async function getFile(
  { url, image }: FileRequest,
  onBytes?: (bytes: number) => void,
): Promise<ArrayBuffer | ImageBitmap> {
  const response = await unscrambled(url, onBytes);
  return image
    ? createImageBitmap(await response.blob())
    : response.arrayBuffer();
}

/**
 * Gets the model's files in a worker, so 26 MB of them don't hold up the page.
 * Where the model is drawn in a worker already, that one does it itself.
 */
export function openFiles() {
  if (typeof document === "undefined")
    return {
      bytes: (url: string, onBytes: (bytes: number) => void) =>
        getFile({ url }, onBytes) as Promise<ArrayBuffer>,
      image: (url: string) =>
        getFile({ url, image: true }) as Promise<ImageBitmap>,
      close: () => {},
    };
  const worker = new Worker(new URL("./files.worker.ts", import.meta.url));
  const waiting = new Map<
    string,
    {
      resolve: (file: never) => void;
      reject: (error: Error) => void;
      onBytes?: (bytes: number) => void;
    }
  >();
  worker.onmessage = ({ data }: MessageEvent<FileReply>) => {
    const request = waiting.get(data.url);
    if (!request) return;
    if (data.bytes) return request.onBytes?.(data.bytes);
    waiting.delete(data.url);
    if (data.file) request.resolve(data.file as never);
    else request.reject(new Error(data.error));
  };
  worker.onerror = (event) => {
    for (const { reject } of waiting.values())
      reject(new Error(event.message || "The Live2D file worker failed."));
    waiting.clear();
  };
  const get = <File>(request: FileRequest, onBytes?: (bytes: number) => void) =>
    new Promise<File>((resolve, reject) => {
      waiting.set(request.url, { resolve, reject, onBytes });
      worker.postMessage(request);
    });

  return {
    bytes: (url: string, onBytes: (bytes: number) => void) =>
      get<ArrayBuffer>({ url }, onBytes),
    image: (url: string) => get<ImageBitmap>({ url, image: true }),
    /** Also stops the downloads still running. */
    close: () => worker.terminate(),
  };
}
