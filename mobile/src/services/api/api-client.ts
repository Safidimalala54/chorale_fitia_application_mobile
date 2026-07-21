import { environment } from '@/config/environment';
import { getAccessToken, refreshAccessToken } from '@/services/auth/auth-runtime';
import type { ProblemDetail } from '@/types/api';

export class ApiError extends Error {
  readonly status: number;
  readonly problem?: ProblemDetail;

  constructor(status: number, message: string, problem?: ProblemDetail) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

async function parseProblem(response: Response): Promise<ProblemDetail | undefined> {
  const contentType = response.headers.get('content-type');
  if (!contentType?.includes('application/problem+json') && !contentType?.includes('application/json')) {
    return undefined;
  }
  try {
    return (await response.json()) as ProblemDetail;
  } catch {
    return undefined;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: { authenticated?: boolean; retry401?: boolean } = {},
): Promise<T> {
  const authenticated = options.authenticated ?? true;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (authenticated && getAccessToken()) headers.set('Authorization', `Bearer ${getAccessToken()}`);

  let response: Response;
  try {
    response = await fetch(`${environment.apiUrl}${path}`, { ...init, headers });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Impossible de joindre le serveur. Vérifiez votre connexion.');
  }

  if (response.status === 401 && authenticated && (options.retry401 ?? true)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return apiRequest<T>(path, init, { authenticated, retry401: false });
  }

  if (!response.ok) {
    const problem = await parseProblem(response);
    throw new ApiError(response.status, problem?.detail || problem?.title || 'Le serveur a retourné une erreur.', problem);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>(path, { method: 'GET', signal });
}
