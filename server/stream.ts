import { open, type FileHandle } from "node:fs/promises";

/**
 * Streams a file without opening it until the first byte is wanted, and closes it on the last byte,
 * on an error, or when the reader goes away. A response that is never read therefore costs nothing:
 * otherwise a client could hang up mid-download, or send HEAD requests, and use up file handles.
 */
export function streamFile(path: string): ReadableStream<Uint8Array> {
  let file: FileHandle | undefined;
  let done = false;
  const close = async () => {
    done = true;
    const f = file;
    file = undefined;
    await f?.close();
  };
  return new ReadableStream<Uint8Array>(
    {
      async pull(out) {
        try {
          if (!file) {
            const opened = await open(path);
            if (done) return void (await opened.close());
            file = opened;
          }
          const buf = Buffer.allocUnsafeSlow(64 * 1024);
          const { bytesRead } = await file.read(buf, 0, buf.length, null);
          if (done) return;
          if (bytesRead) out.enqueue(buf.subarray(0, bytesRead));
          else {
            await close();
            out.close();
          }
        } catch (e) {
          if (done) return;
          await close();
          throw e;
        }
      },
      cancel: close,
    },
    { highWaterMark: 0 },
  );
}
