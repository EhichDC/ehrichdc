// Dünner fetch-Wrapper für die bestehende Laravel-API (Session-Auth, kein Token).
// CSRF: Laravel setzt bei jeder Antwort das Cookie XSRF-TOKEN; wir schicken es als X-XSRF-TOKEN zurück.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Bei 422 die Laravel-Fehler je Feld, z. B. `{ email: ['…'] }` */
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

function xsrfToken(): string | undefined {
  const m = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
  return m ? decodeURIComponent(m[1]!) : undefined;
}

function headers(extra?: HeadersInit): Headers {
  const h = new Headers(extra);
  h.set('Accept', 'application/json');
  h.set('X-Requested-With', 'XMLHttpRequest');
  const t = xsrfToken();
  if (t) h.set('X-XSRF-TOKEN', t);
  return h;
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 401 || res.status === 419) {
    window.dispatchEvent(new CustomEvent('edc:unauthenticated'));
    throw new ApiError(res.status, 'Bitte erneut anmelden.');
  }
  if (!res.ok) {
    const fields = res.status === 422 ? await res.json().then((b) => (b?.errors ?? b) as Record<string, string[]>).catch(() => undefined) : undefined;
    throw new ApiError(res.status, `Server antwortet mit ${res.status}.`, fields);
  }
  const type = res.headers.get('content-type') ?? '';
  return (type.includes('json') ? res.json() : res.text()) as Promise<T>;
}

export async function get<T>(url: string): Promise<T> {
  return handle<T>(await fetch(url, { credentials: 'same-origin', headers: headers() }));
}

/**
 * GET auf alte Aktions-Routen, die mit `redirect()->back()` antworten (z.B. Notiz löschen).
 * Der Redirect selbst ist der Erfolg; ihm zu folgen würde auf der SPA-URL landen.
 */
export async function action(url: string): Promise<void> {
  const res = await fetch(url, { credentials: 'same-origin', headers: headers(), redirect: 'manual' });
  if (res.type === 'opaqueredirect') return;
  await handle<unknown>(res);
}

export async function post<T>(url: string, body: unknown): Promise<T> {
  return handle<T>(
    await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    }),
  );
}

/**
 * Datei-Upload (multipart) auf Routen, die bei Erfolg mit `redirect()->back()` antworten.
 * Mit `Accept: application/json` liefert Laravel Validierungsfehler als 422 statt als Redirect.
 */
export async function upload(url: string, form: FormData): Promise<void> {
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: headers(), body: form, redirect: 'manual' });
  if (res.type === 'opaqueredirect') return;
  await handle<unknown>(res);
}

/** PATCH/PUT/DELETE für Laravel-Ressourcen-Routen. */
export async function send<T>(method: 'PATCH' | 'PUT' | 'DELETE', url: string, body?: unknown): Promise<T> {
  return handle<T>(
    await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: headers(body ? { 'Content-Type': 'application/json' } : undefined),
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
}

/** Stellt sicher, dass ein XSRF-Cookie existiert (z.B. vor dem Login). */
export async function ensureXsrf() {
  if (!xsrfToken()) await fetch('/login', { credentials: 'same-origin' });
}

/** Login über das bestehende Formular-Endpoint. Erfolg prüfen wir danach über /api/whoami. */
export async function login(email: string, password: string, remember: boolean) {
  await ensureXsrf();
  const form = new URLSearchParams({ email, password });
  if (remember) form.set('remember', 'on');
  await fetch('/login', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'manual',
    headers: headers({ 'Content-Type': 'application/x-www-form-urlencoded' }),
    body: form,
  });
}

export async function logout() {
  await fetch('/logout', { credentials: 'same-origin', redirect: 'manual' });
}

/** Laravel-Validierungsfehler (422) als Feld → erste Meldung. */
async function validationErrors(res: Response): Promise<Record<string, string> | null> {
  if (res.status !== 422) return null;
  const j = (await res.json().catch(() => ({}))) as { errors?: Record<string, string[]> };
  return Object.fromEntries(Object.entries(j.errors ?? {}).map(([k, v]) => [k, v[0] ?? '']));
}

/**
 * Link zum Zurücksetzen anfordern (`password/email`). Der Server antwortet in jedem Fall mit einem Redirect,
 * auch wenn es die Adresse nicht gibt; die Oberfläche verrät deshalb nicht, ob ein Konto existiert.
 */
export async function requestPasswordReset(email: string) {
  await ensureXsrf();
  const res = await fetch('/password/email', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'manual',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email }),
  });
  if (res.type === 'opaqueredirect' || res.ok) return { ok: true as const };
  const errors = await validationErrors(res);
  if (errors) return { ok: false as const, errors };
  throw new ApiError(res.status, `Server antwortet mit ${res.status}.`);
}

/** Neues Passwort setzen (`password/reset`). Bei Erfolg meldet Laravel den Nutzer gleich an. */
export async function resetPassword(v: { token: string; email: string; password: string; password_confirmation: string }) {
  await ensureXsrf();
  const res = await fetch('/password/reset', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'manual',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(v),
  });
  const errors = await validationErrors(res);
  if (errors) return { errors };
  return { errors: null };
}
