import { NextFunction, Request, Response } from "express";
import { sessionFromToken } from "../lib/session";
import { prisma } from "../lib/prisma";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
      role?: "USER" | "ADMIN";
      workspaceId?: string;
      memberRole?: string;
    }
  }
}

export async function authGuard(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Missing bearer token" });
  // Checks the token, that the account still exists and that the session wasn't
  // ended; the role is read from the database, never trusted from the token.
  const user = await sessionFromToken(header.slice(7));
  if (!user) return res.status(401).json({ error: "Invalid or expired token" });
  req.userId = user.id;
  req.role = user.role;
  next();
}

export function adminGuard(req: Request, res: Response, next: NextFunction) {
  if (req.role !== "ADMIN") return res.status(403).json({ error: "Admin access required" });
  next();
}

// Resolves the active workspace from the x-workspace-id header and checks membership.
export async function workspaceGuard(req: Request, res: Response, next: NextFunction) {
  const wsId = (req.headers["x-workspace-id"] as string) || (req.body?.workspaceId as string);
  if (!wsId) return res.status(400).json({ error: "Missing x-workspace-id header" });
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: wsId, userId: req.userId! } },
  });
  if (!member) return res.status(403).json({ error: "Not a member of this workspace" });
  req.workspaceId = wsId;
  req.memberRole = member.memberRole;
  next();
}

// Publishing rights: OWNER and EDITOR may publish; VIEWER cannot.
export function canPublish(req: Request, res: Response, next: NextFunction) {
  if (req.memberRole === "VIEWER") return res.status(403).json({ error: "Viewers cannot publish" });
  next();
}
