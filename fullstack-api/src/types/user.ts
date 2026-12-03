export interface User {
  id: number;
  name: string;
  email: string;
}
export type UpdateUserData = Omit<User, "id">;