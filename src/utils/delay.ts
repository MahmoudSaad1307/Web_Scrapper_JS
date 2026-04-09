export async function jitterDelay(baseMs: number, jitterMs = 300): Promise<void> {
  const value = Math.max(0, Math.floor(baseMs + Math.random() * jitterMs));
  await new Promise((resolve) => {
    setTimeout(resolve, value);
  });
}
