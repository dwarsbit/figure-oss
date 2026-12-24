import type { ComputerPlace } from "./diagram";

/** The parts of the File System Access API we use. Only Chrome, Edge and their like have it. */
interface PickerType {
  description: string;
  accept: Record<string, string[]>;
}
declare global {
  interface Window {
    showOpenFilePicker?: (options: {
      multiple?: boolean;
      types?: PickerType[];
    }) => Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?: (options: {
      suggestedName?: string;
      types?: PickerType[];
    }) => Promise<FileSystemFileHandle>;
  }
  interface FileSystemHandle {
    queryPermission?: (options: { mode: "readwrite" }) => Promise<PermissionState>;
    requestPermission?: (options: { mode: "readwrite" }) => Promise<PermissionState>;
  }
  interface DataTransferItem {
    getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
  }
}

/** A file someone picked or dropped, and how to write to it again when the browser allows that. */
export interface Picked {
  file: File;
  handle?: FileSystemFileHandle;
}

/** The person closed the browser's window without picking a file. */
const isCancelled = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

/** Asks for files to open; none when the person changes their mind. */
export async function pickFiles(
  accept: Record<string, string[]>,
  about: string,
): Promise<Picked[]> {
  if (window.showOpenFilePicker) {
    try {
      const handles = await window.showOpenFilePicker({
        multiple: true,
        types: [{ description: about, accept }],
      });
      return await Promise.all(
        handles.map(async (handle) => ({ file: await handle.getFile(), handle })),
      );
    } catch (error) {
      if (isCancelled(error)) return [];
      throw error;
    }
  }
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = Object.values(accept).flat().join(",");
    input.addEventListener("change", () =>
      resolve([...(input.files ?? [])].map((file) => ({ file }))),
    );
    input.addEventListener("cancel", () => resolve([]));
    input.click();
  });
}

/** The files of a drop. Call it in the event itself: the browser forgets them after. */
export async function droppedFiles(transfer: DataTransfer): Promise<Picked[]> {
  const items = [...transfer.items]
    .filter((item) => item.kind === "file")
    .map((item) => ({
      file: item.getAsFile(),
      handle: item.getAsFileSystemHandle?.(),
    }));
  const picked = await Promise.all(
    items.map(async ({ file, handle }): Promise<Picked | null> => {
      const own = await handle?.catch(() => null);
      if (own?.kind === "directory" || !file) return null;
      return own ? { file, handle: own as FileSystemFileHandle } : { file };
    }),
  );
  return picked.filter((each) => each !== null);
}

/** Whether saving can write to a file again, instead of downloading a new one each time. */
export const canWriteFiles = () => window.showSaveFilePicker !== undefined;

/** Asks where to save a new file; null when the person changes their mind. */
export async function pickPlace(
  suggestedName: string,
  about: string,
): Promise<FileSystemFileHandle | null> {
  try {
    return await window.showSaveFilePicker!({
      suggestedName,
      types: [{ description: about, accept: { "image/svg+xml": [".svg"] } }],
    });
  } catch (error) {
    if (isCancelled(error)) return null;
    throw error;
  }
}

/** Whether we may write to a file. The browser asks the person again after the page was closed. */
export async function mayWrite(handle: FileSystemFileHandle): Promise<boolean> {
  const mode = { mode: "readwrite" } as const;
  if ((await handle.queryPermission?.(mode)) === "granted") return true;
  return (await handle.requestPermission?.(mode)) === "granted";
}

/** Whether another program changed or removed the file since we read or wrote it. */
export async function changedOutside({
  handle,
  seen,
}: ComputerPlace): Promise<boolean> {
  if (!handle || seen === undefined) return false;
  try {
    return (await handle.getFile()).lastModified !== seen;
  } catch {
    // Gone: writing makes it again, and replaces nothing.
    return false;
  }
}

/** Writes the file, and gives the time it was changed. */
export async function writeTo(
  handle: FileSystemFileHandle,
  content: string,
): Promise<number> {
  const stream = await handle.createWritable();
  try {
    await stream.write(content);
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
  await stream.close();
  return (await handle.getFile()).lastModified;
}

/** Offers a file as a download. */
export function download(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari reads the file after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
