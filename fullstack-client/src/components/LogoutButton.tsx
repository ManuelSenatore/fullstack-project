
import { useState } from "react";
import { useAppDispatch } from "../app/hooks";
import { logout } from "../features/auth/authSlice";
import { logoutUser } from "../features/auth/authThunk";

export default function LogoutButton() {
  const dispatch = useAppDispatch();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    setLoading(true);
    setError(null);

    try {
      // 1. Revoca la sessione nel backend
      await dispatch(logoutUser()).unwrap();

      // 2. Pulisce Redux dopo il logout riuscito
      dispatch(logout());
    } catch {
      // In caso di errore manteniamo la sessione locale
      // per consentire all'utente di riprovare
      setError("Logout non riuscito. Riprova.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? "Disconnessione..." : "Logout"}
      </button>

      {error && <p role="alert">{error}</p>}
    </div>
  );
}
