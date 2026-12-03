import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { loginUser, refreshSession } from "./authThunk";
import { initializeSession } from "./sessionThunk";

export type User = {
  id: number;
  name: string;
  email: string;
};

type AuthState = {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  error: string | null;
  checkingSession: boolean;
  sessionError: string | null;
};

const initialState: AuthState = {
  user: null,
  accessToken: null,
  loading: false,
  error: null,
  checkingSession: true,
  sessionError: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    loginSuccess: (
      state,
      action: PayloadAction<{
        user: User;
        accessToken: string;
      }>,
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.error = null;
      state.checkingSession = false;
    },

    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.loading = false;
      state.error = null;
      state.checkingSession = false;
      state.sessionError = null;
    },
  },

  extraReducers: (builder) => {
    // LOGIN
    builder.addCase(loginUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });

    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.error = null;
      state.checkingSession = false;
    });

    builder.addCase(loginUser.rejected, (state, action) => {
      state.loading = false;
      state.user = null;
      state.accessToken = null;
      state.error =
        action.payload ?? action.error.message ?? "Errore durante il login";
      state.checkingSession = false;
    });

    // REFRESH TOKEN
    builder.addCase(refreshSession.fulfilled, (state, action) => {
      state.accessToken = action.payload.accessToken;
      state.error = null;
    });

    builder.addCase(refreshSession.rejected, (state, action) => {
      if (action.payload?.status === 401) {
        state.user = null;
        state.accessToken = null;
      }

      state.error =
        action.payload?.message ??
        action.error.message ??
        "Errore durante il refresh della sessione";
    });

    // INIZIALIZZAZIONE SESSIONE

    builder.addCase(initializeSession.pending, (state) => {
      state.checkingSession = true;
      state.sessionError = null;
    });

    builder.addCase(initializeSession.fulfilled, (state, action) => {
      state.checkingSession = false;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.sessionError = null;
    });

    builder.addCase(initializeSession.rejected, (state, action) => {
      state.checkingSession = false;

      if (action.payload?.status === 401) {
        state.user = null;
        state.accessToken = null;
        state.sessionError = null;
        return;
      }

      state.sessionError =
        action.payload?.message ??
        action.error.message ??
        "Impossibile verificare la sessione";
    });
  },
});

export const { loginSuccess, logout } = authSlice.actions;

export default authSlice.reducer;
