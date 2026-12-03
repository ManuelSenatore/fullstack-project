export type UserLocals = {
  userId: number;
};
export type AuthLocals = {
  authUserId: number;
};

export type AppLocals = UserLocals & AuthLocals;
