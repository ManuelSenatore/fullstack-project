import type { User } from "../types/user.js";

const initialUsers: User[] = [
  { id: 1, name: "Mario Rossi", email: "mario@example.com" },
  { id: 2, name: "Luca Bianchi", email: "luca@example.com" },
  { id: 3, name: "Giulia Verdi", email: "giulia@example.com" },
];

export const users: User[] = initialUsers.map((user) => ({ ...user }));

export const resetUsers = (): void => {
  // Scrivi qui la logica per ripristinare l’array
  users.length = 0; // Svuota l'array esistente
  initialUsers.forEach((user) => users.push({ ...user })); // Copia gli utenti iniziali
};