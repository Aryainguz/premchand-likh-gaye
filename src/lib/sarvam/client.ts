import "server-only";

const BASE_URL = "https://api.sarvam.ai";
const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);

/** A failed Sarvam call. `status` is 0 when no answer came back at all. */
export class SarvamError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SarvamError";
  }

  /** Worth trying again: a rate limit, a server hiccup or a lost connection. */
  get temporary() {
    return this.status === 0 || RETRY_STATUS.has(this.status);
  }
}

interface CallOptions {
  body: FormData | object;
  /** Per attempt. */
  timeoutMs: number;
  signal?: AbortSignal;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function attempt<T>(path: string, options: CallOptions): Promise<T> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new SarvamError(401, "SARVAM_API_KEY is not set");

  const { body, timeoutMs, signal } = options;
  const isForm = body instanceof FormData;
  const timeout = AbortSignal.timeout(timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        ...(isForm ? {} : { "content-type": "application/json" }),
      },
      body: isForm ? body : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new SarvamError(0, `No answer from ${path}`);
  }

  if (!response.ok) {
    let detail = "";
    try {
      detail = (await response.text()).slice(0, 300);
    } catch (cause) {
      if (signal?.aborted) throw cause;
    }
    throw new SarvamError(
      response.status,
      `${path} said ${response.status}: ${detail || "(no readable body)"}`,
    );
  }
  try {
    return (await response.json()) as T;
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new SarvamError(0, `${path} broke off mid-answer`);
  }
}

/** One POST to Sarvam, tried a second time if the first failure looks temporary. */
export async function callSarvam<T>(
  path: string,
  options: CallOptions,
): Promise<T> {
  try {
    return await attempt<T>(path, options);
  } catch (error) {
    if (!(error instanceof SarvamError) || !error.temporary) throw error;
    await wait(400 + Math.random() * 400);
    return attempt<T>(path, options);
  }
}
