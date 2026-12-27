/** Job key of a video in BirdVision, as in _build_video_job_id: SHA-256(file : conf : stride). */
const hex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function fileDigest(bytes: BufferSource): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", bytes));
}

export async function jobKey(digest: string, conf: number, stride: number): Promise<string> {
  const text = `${digest}:${conf.toFixed(4)}:${stride}`;
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
