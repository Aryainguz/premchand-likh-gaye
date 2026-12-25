import { afterEach, describe, expect, it, vi } from "vitest";
import { record, whyNoMicrophone } from "@/lib/browser/microphone";

const named = (name: string) => Object.assign(new Error(name), { name });

afterEach(() => vi.unstubAllGlobals());

describe("record", () => {
  it("takes an iPhone out of playback mode before asking for the microphone", async () => {
    const audioSession = { type: "playback" };
    const asked = vi.fn(async () => {
      throw named(audioSession.type);
    });
    vi.stubGlobal("navigator", {
      audioSession,
      mediaDevices: { getUserMedia: asked },
    });
    await expect(record()).rejects.toThrow("play-and-record");
  });
});

describe("whyNoMicrophone", () => {
  const phone = "Mozilla/5.0 (Linux; Android 16) Chrome/150.0 Mobile";

  it.each([
    ["NotAllowedError", phone, "denied"],
    ["InvalidStateError", phone, "unavailable"],
    ["NotFoundError", phone, "unavailable"],
    ["NotAllowedError", `${phone} Instagram 400.0`, "inApp"],
  ])("%s in %s is %s", (name, browser, reason) => {
    expect(whyNoMicrophone(named(name), browser)).toBe(reason);
  });
});
