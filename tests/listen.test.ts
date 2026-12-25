import { afterEach, expect, it, vi } from "vitest";
import { transcribe } from "@/lib/sarvam";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["audio/webm;codecs=opus", "audio/webm", "day.webm"],
  ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "day.m4a"],
  ["audio/mp4", "audio/mp4", "day.m4a"],
])("sends a browser's %s to Saaras as %s", async (recorded, type, name) => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ transcript: " आज सैलरी आई। " }),
  );
  vi.stubGlobal("fetch", fetch);

  expect(await transcribe(new Blob(["…"], { type: recorded }))).toBe(
    "आज सैलरी आई।",
  );
  const file = (fetch.mock.calls[0][1].body as FormData).get("file") as File;
  expect(file.type).toBe(type);
  expect(file.name).toBe(name);
});
