export async function readBoundedText(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) return { ok: true as const, value: "" };
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false as const, status: 413 as const };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { ok: true as const, value: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false as const, status: 400 as const };
  }
}

export async function readJson(request: Request, maxBytes: number) {
  const text = await readBoundedText(request, maxBytes);
  if (!text.ok) return text;
  try {
    return { ok: true as const, value: JSON.parse(text.value) as unknown };
  } catch {
    return { ok: false as const, status: 400 as const };
  }
}
