import { unscrambled } from "./unscramble";

/** `imageSize`: for an image, the most pixels it may be wide and high. */
export type FileRequest = { url: string; imageSize?: number };
export type FileReply = {
  url: string;
  bytes?: number;
  file?: ArrayBuffer | ImageBitmap;
  error?: string;
};

/** Downloads and unscrambles a file, and decodes it if it's an image. */
export async function getFile(
  { url, imageSize }: FileRequest,
  onBytes?: (bytes: number) => void,
): Promise<ArrayBuffer | ImageBitmap> {
  const response = await unscrambled(url, onBytes);
  if (!imageSize) return response.arrayBuffer();
  const image = await createImageBitmap(await response.blob());
  if (image.width <= imageSize) return image;
  const smaller = await createImageBitmap(image, {
    resizeWidth: imageSize,
    resizeHeight: imageSize,
    resizeQuality: "high",
  });
  image.close();
  return smaller;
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
      image: (url: string, imageSize: number) =>
        getFile({ url, imageSize }) as Promise<ImageBitmap>,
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
    image: (url: string, imageSize: number) =>
      get<ImageBitmap>({ url, imageSize }),
    /** Also stops the downloads still running. */
    close: () => worker.terminate(),
  };
}
