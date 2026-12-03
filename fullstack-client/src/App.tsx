
import { useEffect } from "react";

import { useAppSelector } from "./app/hooks";
import { ensureSessionInitialized } from "./features/auth/sessionManager";

import LoginPage from "./pages/LoginPage";
import LogoutButton from "./components/LogoutButton";

function App() {
  const { user, checkingSession, sessionError } =
    useAppSelector((state) => state.auth);

  useEffect(() => {
    void ensureSessionInitialized();
  }, []);

  if (checkingSession) {
    return <p>Verifica sessione in corso...</p>;
  }

  if (!user && sessionError) {
    return (
      <main>
        <h2>Impossibile verificare la sessione</h2>

        <p role="alert">{sessionError}</p>

        <button
          onClick={() => void ensureSessionInitialized()}
        >
          Riprova
        </button>
      </main>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <main>
      <h1>Benvenuto, {user.name}!</h1>
      <p>Email: {user.email}</p>

      <p>Sei autenticato con Redux Toolkit.</p>

      <LogoutButton />
    </main>
  );
}

export default App;
