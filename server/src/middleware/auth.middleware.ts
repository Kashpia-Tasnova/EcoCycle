import type { Request, Response, NextFunction } from "express";
import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";

interface AuthenticatedUser {
  id: string;
  sub: string;
  name?: string;
  email?: string;
  role?: string;
  phone?: string;
  image?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const createAuthMiddleware = () => {
  const baseURL = process.env.BETTER_AUTH_URL;

  if (!baseURL) {
    throw new Error(
      "BETTER_AUTH_URL is not defined in environment variables."
    );
  }

  const issuer = baseURL.replace(/\/+$/, "");

  const JWKS = createRemoteJWKSet(
    new URL("/api/auth/jwks", issuer)
  );

  const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authorization = req.headers.authorization;

      if (!authorization?.startsWith("Bearer ")) {
        res.status(401).json({
          success: false,
          message: "Authentication required. Please log in.",
        });
        return;
      }

      const token = authorization.slice(7).trim();

      if (!token) {
        res.status(401).json({
          success: false,
          message: "Authentication token is missing.",
        });
        return;
      }

      const { payload } = await jwtVerify(token, JWKS, {
        issuer,
        audience: issuer,
      });

      if (
        typeof payload.sub !== "string" ||
        !payload.sub ||
        typeof payload.id !== "string" ||
        payload.id !== payload.sub
      ) {
        res.status(401).json({
          success: false,
          message: "Invalid authentication token.",
        });
        return;
      }

      const role =
        typeof payload.role === "string"
          ? payload.role
          : undefined;

      // Check the current database status of Operators.
      // This prevents deactivated Operators from using old JWTs.
      if (role === "operator") {
        if (!ObjectId.isValid(payload.id)) {
          res.status(401).json({
            success: false,
            message: "Invalid authentication token.",
          });
          return;
        }

        const operator = await getDB()
          .collection("user")
          .findOne({
            _id: new ObjectId(payload.id),
            role: "operator",
          });

        if (!operator || operator.isActive === false) {
          res.status(403).json({
            success: false,
            message:
              "Your Operator account is inactive or unavailable. Please contact the Admin.",
          });
          return;
        }
      }

      req.user = {
        id: payload.id,
        sub: payload.sub,
        name:
          typeof payload.name === "string"
            ? payload.name
            : undefined,
        email:
          typeof payload.email === "string"
            ? payload.email
            : undefined,
        role,
        phone:
          typeof payload.phone === "string"
            ? payload.phone
            : undefined,
        image:
          typeof payload.image === "string"
            ? payload.image
            : null,
      };

      next();
    } catch {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }
  };

  const requireRole = (...allowedRoles: string[]) => {
    return (
      req: Request,
      res: Response,
      next: NextFunction
    ): void => {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      if (
        !req.user.role ||
        !allowedRoles.includes(req.user.role)
      ) {
        res.status(403).json({
          success: false,
          message:
            "You do not have permission to access this resource.",
        });
        return;
      }

      next();
    };
  };

  return {
    requireAuth,
    requireRole,
  };
};