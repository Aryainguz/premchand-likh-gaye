import { loudnessAt, measureVoice } from "@/lib/reel/voice";
import { RATE, toAudioBuffer, wakeAudio } from "./audio";

/** A voice that is being heard right now. */
export interface Speech {
  /** How loud it is at this moment, from 0 to 1, for a mouth to follow. */
  level: () => number;
  stop: () => void;
}

export function speakAloud(
  samples: Float32Array<ArrayBuffer>,
  onEnd: () => void,
): Speech {
  const audio = wakeAudio();
  const voice = measureVoice(samples, RATE);
  const source = audio.createBufferSource();
  source.buffer = toAudioBuffer(samples);
  source.connect(audio.destination);
  source.onended = onEnd;
  const start = audio.currentTime;
  source.start(start);
  return {
    level: () => loudnessAt(voice, audio.currentTime - start),
    stop() {
      source.onended = null;
      source.stop();
      source.disconnect();
    },
  };
}
