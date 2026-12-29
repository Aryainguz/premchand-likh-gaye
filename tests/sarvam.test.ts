import { afterEach, expect, it, vi } from "vitest";
import { callSarvam, SarvamError } from "@/lib/sarvam/client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const ask = (signal?: AbortSignal, timeoutMs = 5_000) =>
  callSarvam<{ ok: boolean }>("/v2/chat/completions", {
    body: { ping: true },
    timeoutMs,
    signal,
  });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

/** A body that never finishes until the request is aborted. */
function hanging(signal?: AbortSignal | null, status = 200) {
  return new Response(
    new ReadableStream({
      start(controller) {
        const fail = () =>
          controller.error(
            signal?.reason ??
              new DOMException("The operation was aborted.", "AbortError"),
          );
        if (signal?.aborted) fail();
        else signal?.addEventListener("abort", fail, { once: true });
      },
    }),
    { status, headers: { "content-type": "application/json" } },
  );
}

it("asks again when a successful body breaks off on the network", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => {
    if (fetch.mock.calls.length === 1) {
      const answer = json({ ok: true });
      vi.spyOn(answer, "json").mockRejectedValue(new TypeError("terminated"));
      return answer;
    }
    return json({ ok: true });
  });
  vi.stubGlobal("fetch", fetch);

  expect(await ask()).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("asks again when a successful body is truncated JSON", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => {
    if (fetch.mock.calls.length === 1)
      return new Response('{"ok":', {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    return json({ ok: true });
  });
  vi.stubGlobal("fetch", fetch);

  expect(await ask()).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("says a truncated answer broke off mid-answer", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(
    async () =>
      new Response('{"ok":', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", fetch);

  await expect(ask()).rejects.toMatchObject({
    name: "SarvamError",
    status: 0,
    message: "/v2/chat/completions broke off mid-answer",
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("asks again when the wait runs out while reading a successful body", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    if (fetch.mock.calls.length === 1) return hanging(init.signal);
    return json({ ok: true });
  });
  vi.stubGlobal("fetch", fetch);

  expect(await ask(undefined, 40)).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("keeps a 503 and asks again when its error body cannot be read", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => {
    const answer = new Response("down", { status: 503 });
    vi.spyOn(answer, "text").mockRejectedValue(new TypeError("terminated"));
    return answer;
  });
  vi.stubGlobal("fetch", fetch);

  await expect(ask()).rejects.toMatchObject({
    name: "SarvamError",
    status: 503,
    message: "/v2/chat/completions said 503: (no readable body)",
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("keeps a 429 when its error body cannot be read", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => {
    const answer = new Response("slow down", { status: 429 });
    vi.spyOn(answer, "text").mockRejectedValue(new TypeError("terminated"));
    return answer;
  });
  vi.stubGlobal("fetch", fetch);

  const error = await ask().catch((cause: unknown) => cause);
  expect(error).toBeInstanceOf(SarvamError);
  expect(error).toMatchObject({ status: 429 });
});

it("does not ask again after a 401", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => new Response("no", { status: 401 }));
  vi.stubGlobal("fetch", fetch);

  await expect(ask()).rejects.toMatchObject({
    name: "SarvamError",
    status: 401,
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("does not ask again when the caller gives up", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const stop = new AbortController();
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    queueMicrotask(() => stop.abort());
    return hanging(init.signal);
  });
  vi.stubGlobal("fetch", fetch);

  await expect(ask(stop.signal)).rejects.toSatisfy(
    (cause: unknown) => stop.signal.aborted && !(cause instanceof SarvamError),
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("returns a whole answer on the first try", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async () => json({ ok: true }));
  vi.stubGlobal("fetch", fetch);

  expect(await ask()).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledTimes(1);
});
