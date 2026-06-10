import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { validate } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

const router = Router();

const upsertSchema = z.object({
  body: z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid address"),
    email: z.string().email().optional(),
  }),
});

// POST /api/users  — upsert on wallet connect
router.post("/", validate(upsertSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { address, email } = req.body;
    const user = await prisma.user.upsert({
      where: { address: address.toLowerCase() },
      create: { address: address.toLowerCase(), email },
      update: { email: email ?? undefined },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:address
router.get("/:address", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { address: req.params.address.toLowerCase() },
      include: { transfers: { take: 5, orderBy: { createdAt: "desc" } } },
    });
    if (!user) throw new AppError(404, "User not found");
    res.json(user);
  } catch (err) {
    next(err);
  }
});

export default router;
