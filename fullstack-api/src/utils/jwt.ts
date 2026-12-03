
import jwt from "jsonwebtoken";

export const generateAccessToken = (userId: number): string => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined");
  }

  return jwt.sign(
    { sub: String(userId) },
    jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: "15m",
    }
  );
};

