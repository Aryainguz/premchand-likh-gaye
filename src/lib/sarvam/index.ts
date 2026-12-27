import "server-only";
import { callSarvam, SarvamError } from "./client";

export { SarvamError } from "./client";

/** Saaras: speech in any language it knows, back as text in that language. */
export async function transcribe(audio: Blob, signal?: AbortSignal) {
  // Browsers say "audio/webm;codecs=opus"; Saaras only accepts the part before the ";".
  const [type] = audio.type.split(";");
  const file = new Blob([audio], { type });
  const body = new FormData();
  body.set("file", file, type.endsWith("mp4") ? "day.m4a" : "day.webm");
  body.set("model", "saaras:v4");
  body.set("mode", "transcribe");
  body.set("language_code", "unknown");
  const { transcript } = await callSarvam<{ transcript: string }>(
    "/speech-to-text",
    { body, signal, timeoutMs: 15_000 },
  );
  return transcript.trim();
}

/** A question for Prism: yes or no, or one of several described options. */
export type Question =
  | { type: "noul"; instructions: string }
  | {
      type: "choice";
      instructions: string;
      criteria: Readonly<Record<string, string>>;
    };

/** A yes/no question comes back as one probability, a choice as one per option. */
export type Answer<Q extends Question> = Q extends {
  criteria: infer Options extends object;
}
  ? Record<keyof Options & string, number>
  : number;

type RawAnswer = { noul: number } | { probabilities: Record<string, number> };

/**
 * Prism: many questions about one input, answered together as probabilities.
 * It writes no text, so an answer can never be something that was not on the list.
 */
export async function decide<Q extends Record<string, Question>>(
  state: string,
  questions: Q,
  signal?: AbortSignal,
) {
  const { answers } = await callSarvam<{ answers: Record<string, RawAnswer> }>(
    "/v2/systemone",
    {
      signal,
      timeoutMs: 10_000,
      body: { model: "sarvam-prism", state, questions },
    },
  );
  return Object.fromEntries(
    Object.entries(answers).map(([id, answer]) => [
      id,
      "noul" in answer ? answer.noul : answer.probabilities,
    ]),
  ) as { [K in keyof Q]: Answer<Q[K]> };
}

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Sarvam 105B, in its conversational form: short, spoken Hindi, very quickly. */
export async function chat(
  messages: Message[],
  max_tokens: number,
  signal?: AbortSignal,
) {
  const { choices } = await callSarvam<{
    choices: { message: { content: string | null } }[];
  }>("/v2/chat/completions", {
    signal,
    timeoutMs: 10_000,
    body: {
      model: "sarvam-105b-conversations",
      messages,
      temperature: 0.6,
      max_tokens,
    },
  });
  return choices[0]?.message.content ?? "";
}

/** One instruction and one letter to 105B. */
export const write = (system: string, user: string, signal?: AbortSignal) =>
  chat(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    200,
    signal,
  );

export interface Voice {
  speaker: string;
  pace: number;
}

/** Bulbul: one line of Hindi, back as a base64 MP3. */
export async function speak(text: string, voice: Voice, signal?: AbortSignal) {
  const { audios } = await callSarvam<{ audios: string[] }>("/text-to-speech", {
    signal,
    timeoutMs: 20_000,
    body: {
      model: "bulbul:v4-flash",
      language_code: "hi-IN",
      text,
      speaker: voice.speaker,
      pace: voice.pace,
      speech_sample_rate: 24_000,
      output_audio_codec: "mp3",
    },
  });
  if (!audios?.[0]) throw new SarvamError(502, "Bulbul sent no audio");
  return audios[0];
}

/** EmbeddingGemma: the meaning of each text as 768 numbers. Alike means close together. */
export async function embed(texts: string[], signal?: AbortSignal) {
  const { data } = await callSarvam<{ data: { embedding: number[] }[] }>(
    "/v2/embeddings",
    {
      signal,
      timeoutMs: 10_000,
      body: { model: "embeddinggemma-2", input: texts },
    },
  );
  return data.map(({ embedding }) => embedding);
}
