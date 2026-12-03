import { createAsyncThunk } from "@reduxjs/toolkit";
import type { User } from "./authSlice";

type LoginCredentials = {
  email: string;
  password: string;
};

type LoginResponse = {
  user: User;
  accessToken: string;
};

type RefreshError = {
  status: number | null;
  message: string;
};

export const loginUser = createAsyncThunk<
  LoginResponse,
  LoginCredentials,
  { rejectValue: string }
>("auth/loginUser", async (credentials, { rejectWithValue }) => {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      if (response.status === 401) {
        return rejectWithValue("Email o password non corretti");
      }

      return rejectWithValue("Errore durante il login. Riprova più tardi.");
    }

    const data: LoginResponse = await response.json();

    return data;
  } catch (error) {
    return rejectWithValue("Impossibile comunicare con il server.");
  }
});

export const refreshSession = createAsyncThunk<
  { accessToken: string },
  void,
  { rejectValue: RefreshError }
>("auth/refreshSession", async (_, { rejectWithValue }) => {
  try {
    const response = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });

    if (response.status === 401) {
      return rejectWithValue({
        status: response.status,
        message: "Sessione scaduta. Effettua nuovamente il login.",
      });
    }

    if (!response.ok) {
      return rejectWithValue({
        status: response.status,
        message: "Errore del server durante il refresh.",
      });
    }

    const data: { accessToken: string } = await response.json();

    return data;
  } catch (error) {
    return rejectWithValue({
      status: null,
      message: "Impossibile comunicare con il server.",
    });
  }
});

export const logoutUser = createAsyncThunk<void, void, { rejectValue: string }>(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        return rejectWithValue("Impossibile completare il logout.");
      }

      // Il backend restituisce 204 No Content
      // Non dobbiamo leggere response.json()
      return;
    } catch {
      return rejectWithValue("Impossibile comunicare con il server.");
    }
  },
);
