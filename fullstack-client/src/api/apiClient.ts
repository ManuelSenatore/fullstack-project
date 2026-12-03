
import { store } from "../app/store";
import { refreshSession } from "../features/auth/authThunk";

// Promise condivisa tra tutte le chiamate apiFetch
let refreshPromise: Promise<string> | null = null;

const getNewAccessToken = (): Promise<string> => {
  // Se un refresh è già in corso, riutilizziamo la Promise
  if (refreshPromise) {
    return refreshPromise;
  }

  // Altrimenti avviamo un nuovo refresh
  refreshPromise = (async () => {
    try {
      const result = await store
        .dispatch(refreshSession())
        .unwrap();

      return result.accessToken;
    } finally {
      // Permette nuovi refresh dopo quello corrente
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const apiFetch = async (
  url: string,
  options: RequestInit = {},
): Promise<Response> => {
  // 1. Legge il token corrente da Redux
  const accessToken = store.getState().auth.accessToken;

  // 2. Prepara gli header
  const headers = new Headers(options.headers);

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  } else {
    headers.delete("Authorization");
  }

  // 3. Esegue la richiesta originale
  const response = await fetch(url, {
    ...options,
    headers,
  });

  // 4. Se la risposta non è 401, termina
  if (response.status !== 401) {
    return response;
  }

  // 5. Evita refresh ricorsivi sugli endpoint auth
  if (
    url.startsWith("/api/auth/login") ||
    url.startsWith("/api/auth/refresh") ||
    url.startsWith("/api/auth/logout") ||
    url.startsWith("/api/auth/register")
  ) {
    return response;
  }

  try {
    // 6. Verifica se Redux contiene già un token più recente
    const currentToken = store.getState().auth.accessToken;

    let newAccessToken: string;

    if (currentToken && currentToken !== accessToken) {
      // Un'altra richiesta ha già rinnovato il JWT
      newAccessToken = currentToken;
    } else {
      // Attende il refresh condiviso
      newAccessToken = await getNewAccessToken();
    }

    // 7. Prepara la richiesta da ripetere
    const retryHeaders = new Headers(options.headers);

    retryHeaders.set(
      "Authorization",
      `Bearer ${newAccessToken}`,
    );

    // 8. Ripete la richiesta una sola volta
    return await fetch(url, {
      ...options,
      headers: retryHeaders,
    });
  } catch {
    // Il refresh è fallito: restituisce il 401 originale
    return response;
  }
};
