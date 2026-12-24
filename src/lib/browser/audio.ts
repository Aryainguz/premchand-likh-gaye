export const RATE = 44_100;

let context: AudioContext | undefined;

/**
 * Browsers only let sound start from a tap, so this is called in the tap that
 * posts the letter, a few seconds before there is anything to play.
 */
export function wakeAudio() {
  context ??= new AudioContext({ sampleRate: RATE });
  if ("audioSession" in navigator) {
    // Without this an iPhone on silent plays the reel with no sound.
    (navigator.audioSession as { type: string }).type = "playback";
  }
  void context.resume();
  return context;
}

/** Decodes a recording to plain samples at `RATE`, in mono. */
export async function decode(bytes: ArrayBuffer) {
  const offline = new OfflineAudioContext(1, 1, RATE);
  const sound = await offline.decodeAudioData(bytes);
  return sound.getChannelData(0);
}

export const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0)).buffer;

export function toAudioBuffer(samples: Float32Array<ArrayBuffer>) {
  const buffer = new AudioBuffer({
    length: samples.length,
    numberOfChannels: 1,
    sampleRate: RATE,
  });
  buffer.copyToChannel(samples, 0);
  return buffer;
}
