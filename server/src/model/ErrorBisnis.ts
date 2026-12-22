export class ErrorBisnis extends Error {
  constructor(
    public readonly status: number,
    public readonly body: Record<string, unknown>,
  ) {
    super(String(body.error ?? 'Kesalahan proses bisnis'));
  }
}
