export type FileRequest = { url: string; image: boolean };
export type FileReply = {
  url: string;
  bytes?: number;
  file?: ArrayBuffer | ImageBitmap;
  error?: string;
};

/**
 * Downloads, unscrambles and decodes the model's files in a worker, so 26 MB of
 * them don't hold up the page.
 */
export function openFiles() {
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
  const get = <File>(
    url: string,
    image: boolean,
    onBytes?: (bytes: number) => void,
  ) =>
    new Promise<File>((resolve, reject) => {
      waiting.set(url, { resolve, reject, onBytes });
      worker.postMessage({ url, image } satisfies FileRequest);
    });

  return {
    bytes: (url: string, onBytes: (bytes: number) => void) =>
      get<ArrayBuffer>(url, false, onBytes),
    image: (url: string) => get<ImageBitmap>(url, true),
    /** Also stops the downloads still running. */
    close: () => worker.terminate(),
  };
}
