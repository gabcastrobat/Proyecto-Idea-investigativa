/** Pequeño helper para llamar a la API desde el navegador con errores legibles. */
export async function api<T>(url: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiClientError(res.status, (data as { error?: string }).error ?? "Algo falló. Intenta de nuevo.");
  return data as T;
}

export class ApiClientError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
