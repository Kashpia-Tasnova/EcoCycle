
import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";

import type { createAuth } from "../config/auth.js";

type AuthInstance = ReturnType<typeof createAuth>;

type AuthSession = NonNullable<
  Awaited<ReturnType<AuthInstance["api"]["getSession"]>>
>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthSession["user"];
    }
  }
}

export const createAuthMiddleware = (auth: AuthInstance) => {
  const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session) {
        res.status(401).json({
          success: false,
          message: "Authentication required. Please log in.",
        });
        return;
      }

      req.user = session.user;

      next();
    } catch (error) {
      console.error("Authentication middleware error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to verify authentication.",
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

      const userRole = req.user.role;

      if (
        typeof userRole !== "string" ||
        !allowedRoles.includes(userRole)
      ) {
        res.status(403).json({
          success: false,
          message: "You do not have permission to access this resource.",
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
