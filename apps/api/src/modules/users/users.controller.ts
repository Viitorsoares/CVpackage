import type { Request, Response } from "express";
import { getClerkId } from "../../middlewares/auth.js";
import { getOrCreateCurrentUser } from "./users.service.js";

export async function getMe(req: Request, res: Response) {
  const user = await getOrCreateCurrentUser(getClerkId(req));

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      imageUrl: user.imageUrl,
      createdAt: user.createdAt,
    },
  });
}
