
import { store } from "../../app/store";
import { initializeSession } from "./sessionThunk";

let initializationPromise: Promise<void> | null = null;

export const ensureSessionInitialized = (): Promise<void> => {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    try {
      await store.dispatch(initializeSession());
    } finally {
      initializationPromise = null;
    }
  })();

  return initializationPromise;
};
