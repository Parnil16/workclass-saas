import { env } from "../config/env";
import { sign, verify, type SignOptions } from "jsonwebtoken";

export type AccessTokenPayload = {
  sub: string; // user id
};

export function signAccessToken(payload: AccessTokenPayload) {
  return sign(payload, env.JWT_ACCESS_SECRET, {
    // jsonwebtoken's types are picky about the exact template literal shape.
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string) {
  return verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

