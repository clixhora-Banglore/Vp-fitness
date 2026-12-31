export interface ServerlessRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  on?: (event: string, listener: (chunk: Buffer) => void) => void;
}

export interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (data: Record<string, unknown>) => void;
  setHeader: (name: string, value: string) => void;
}

export function getHeader(req: ServerlessRequest, name: string): string {
  const headers = req.headers ?? {};
  const value = headers[name.toLowerCase()] ?? headers[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function parseJsonBody<T = Record<string, unknown>>(body: unknown): T {
  if (!body) return {} as T;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as T;
    } catch {
      return {} as T;
    }
  }
  return body as T;
}

export function getRawBodyString(req: ServerlessRequest): string {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  return JSON.stringify(req.body ?? {});
}

