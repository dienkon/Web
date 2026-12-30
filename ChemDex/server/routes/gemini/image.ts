export function validJpeg(data: unknown): data is string {
  return typeof data === 'string' && data.length <= 3000000 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data);
}
