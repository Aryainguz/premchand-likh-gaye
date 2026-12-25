import { setSoundFor } from "./audio";

/** What the phone can record in, best first. Saaras reads both. */
const FORMATS = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

export const LONGEST_RECORDING = 28;

export interface Recording {
  /** How loud the visitor is right now, 0 to 1. */
  level: () => number;
  stop: () => Promise<Blob>;
  cancel: () => void;
}

/** Blocked by the visitor, by the app the page was opened in, or just not working. */
export type MicrophoneProblem = "denied" | "inApp" | "unavailable";

/** The browsers inside other apps, which mostly keep the microphone to themselves. */
const IN_APP = /Instagram|FBAN|FBAV|Twitter|LinkedInApp|Snapchat|; wv\)/;

export function whyNoMicrophone(
  error: unknown,
  browser = navigator.userAgent,
): MicrophoneProblem {
  if (IN_APP.test(browser)) return "inApp";
  const name = error instanceof Error ? error.name : "";
  return name === "NotAllowedError" ? "denied" : "unavailable";
}

/** Starts recording. Throws if there is no microphone, or no permission to use it. */
export async function record(): Promise<Recording> {
  setSoundFor("play-and-record");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  try {
    return tape(stream);
  } catch (error) {
    for (const track of stream.getTracks()) track.stop();
    throw error;
  }
}

function tape(stream: MediaStream): Recording {
  const mimeType = FORMATS.find((type) => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(stream, {
    mimeType,
    audioBitsPerSecond: 48_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = ({ data }) => chunks.push(data);
  recorder.start();

  const context = new AudioContext();
  void context.resume();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  const release = () => {
    for (const track of stream.getTracks()) track.stop();
    void context.close();
  };

  return {
    level() {
      analyser.getFloatTimeDomainData(samples);
      let power = 0;
      for (const sample of samples) power += sample * sample;
      return Math.min(1, Math.sqrt(power / samples.length) * 7);
    },
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType }));
        };
        recorder.stop();
      }),
    cancel() {
      recorder.onstop = null;
      recorder.stop();
      release();
    },
  };
}
