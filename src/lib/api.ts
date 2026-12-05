// Browser-side helpers for the site's own API (see src/app/api).

export async function loadContent<T>(key: 'projects' | 'blog'): Promise<T | null> {
  try {
    const res = await fetch(`/api/content/${key}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const { value } = (await res.json()) as { value: T | null };
    return value;
  } catch {
    return null;
  }
}

/** Returns an error message, or null on success. */
export async function saveContent(key: 'projects' | 'blog', value: unknown): Promise<string | null> {
  try {
    const res = await fetch(`/api/content/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (res.ok) return null;
    if (res.status === 401) return 'Your session expired. Please sign in again.';
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? `Save failed (${res.status})`;
  } catch {
    return 'Network error. Please try again.';
  }
}

/** Uploads an image (File, Blob or data: URL) to KV and returns its public URL. */
export async function uploadImage(file: Blob | string, folder: string): Promise<string> {
  const blob = typeof file === 'string' ? await (await fetch(file)).blob() : file;
  const form = new FormData();
  form.append('file', blob);
  form.append('folder', folder.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'misc');
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !body.url) throw new Error(body.error ?? `Upload failed (${res.status})`);
  return body.url;
}

export async function checkSession(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/session', { cache: 'no-store' });
    return res.ok && ((await res.json()) as { authenticated: boolean }).authenticated;
  } catch {
    return false;
  }
}

export async function login(password: string): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? 'Sign in failed';
  } catch {
    return 'Network error. Please try again.';
  }
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
}
