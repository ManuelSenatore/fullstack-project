
import { createAsyncThunk } from "@reduxjs/toolkit";
import type { User } from "./authSlice";
import { refreshSession } from "./authThunk";
import type { AppDispatch } from "../../app/store";

type SessionData = {
  accessToken: string;
  user: User;
};

type SessionError = {
  status: number | null;
  message: string;
};

const isSessionError = (error: unknown): error is SessionError => {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    "message" in error &&
    (typeof error.status === "number" || error.status === null) &&
    typeof error.message === "string"
  );
};

export const initializeSession = createAsyncThunk<
  SessionData,
  void,
  {
    dispatch: AppDispatch;
    rejectValue: SessionError;
  }
>(
  "auth/initializeSession",
  async (_, { dispatch, rejectWithValue }) => {
    // 1. Recupera un nuovo access token tramite il cookie
    let accessToken: string;

    try {
      const result = await dispatch(refreshSession()).unwrap();
      accessToken = result.accessToken;
    } catch (error) {
      // Manteniamo lo status restituito da refreshSession
      if (isSessionError(error)) {
        return rejectWithValue(error);
      }

      return rejectWithValue({
        status: null,
        message: "Impossibile verificare la sessione.",
      });
    }

    // 2. Recupera i dati dell'utente autenticato
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
      });

      // 3. Gestisce eventuali errori HTTP
      if (!response.ok) {
        return rejectWithValue({
          status: response.status,
          message:
            response.status === 401
              ? "Sessione non valida. Effettua nuovamente il login."
              : "Errore durante il recupero del profilo.",
        });
      }

      // 4. Legge i dati dell'utente
      const user: User = await response.json();

      // 5. Restituisce utente e access token
      return {
        user,
        accessToken,
      };
    } catch {
      return rejectWithValue({
        status: null,
        message: "Impossibile comunicare con il server.",
      });
    }
  }
);
