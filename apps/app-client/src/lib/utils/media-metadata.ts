export type MediaMetadata = {
  width?: number;
  height?: number;
  durationSec?: number;
};

const PROBE_TIMEOUT_MS = 10_000;

const asSeconds = (value: number): number | undefined =>
  Number.isFinite(value) && value > 0 ? Math.round(value) : undefined;

export function readMediaMetadata(file: File): Promise<MediaMetadata> {
  if (file.type.startsWith("image/")) return probeImage(file);
  if (file.type.startsWith("video/")) return probeVideo(file);
  if (file.type.startsWith("audio/")) return probeAudio(file);
  return Promise.resolve({});
}

function probe<T extends HTMLElement>(
  file: File,
  element: T,
  readyEvent: string,
  read: (element: T) => MediaMetadata,
): Promise<MediaMetadata> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    let settled = false;

    const finish = (result: MediaMetadata) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };

    const timer = setTimeout(() => finish({}), PROBE_TIMEOUT_MS);

    element.addEventListener(readyEvent, () => finish(read(element)), {
      once: true,
    });
    element.addEventListener("error", () => finish({}), { once: true });

    element.setAttribute("src", url);
  });
}

const probeImage = (file: File) =>
  probe(file, new Image(), "load", (image) => ({
    width: image.naturalWidth,
    height: image.naturalHeight,
  }));

function probeVideo(file: File) {
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  return probe(file, video, "loadedmetadata", (element) => ({
    width: element.videoWidth || undefined,
    height: element.videoHeight || undefined,
    durationSec: asSeconds(element.duration),
  }));
}

function probeAudio(file: File) {
  const audio = document.createElement("audio");
  audio.preload = "metadata";
  return probe(file, audio, "loadedmetadata", (element) => ({
    durationSec: asSeconds(element.duration),
  }));
}
