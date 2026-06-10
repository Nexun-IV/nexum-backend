import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getContract, getProvider } from "../lib/contract";
import { validate } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

const router = Router();

const quoteSchema = z.object({
  query: z.object({
    amount: z.string().regex(/^\d+$/, "Must be a positive integer (USDC in micro-units)"),
  }),
});

const listSchema = z.object({
  query: z.object({
    status: z.enum(["PENDING", "CLAIMED", "COMPLETED", "REFUNDED", "DISPUTED"]).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

// GET /api/transfers/quote?amount=100000000  (6 decimals)
router.get("/quote", validate(quoteSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const contract = getContract();
    const [fee, net] = await contract.quoteFee(BigInt(req.query.amount as string));
    res.json({ grossAmount: req.query.amount, fee: fee.toString(), netAmount: net.toString() });
  } catch (err) {
    next(err);
  }
});

// GET /api/transfers
router.get("/", validate(listSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt((req.query.page as string) || "1");
    const limit = parseInt((req.query.limit as string) || "20");
    const { status } = req.query as { status?: any };

    const [transfers, total] = await prisma.$transaction([
      prisma.transfer.findMany({
        where: status ? { status } : {},
        include: { sender: true, agent: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.transfer.count({ where: status ? { status } : {} }),
    ]);

    res.json({ transfers, total, page, limit });
  } catch (err) {
    next(err);
  }
});

// GET /api/transfers/:id
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isOnChainId = /^\d+$/.test(req.params.id);
    const transfer = await prisma.transfer.findUnique({
      where: isOnChainId
        ? { onChainId: parseInt(req.params.id) }
        : { id: req.params.id },
      include: { sender: true, agent: true },
    });
    if (!transfer) throw new AppError(404, "Transfer not found");
    res.json(transfer);
  } catch (err) {
    next(err);
  }
});

// GET /api/transfers/by-sender/:address
router.get("/by-sender/:address", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { address: req.params.address.toLowerCase() },
    });
    if (!user) return res.json([]);

    const transfers = await prisma.transfer.findMany({
      where: { senderId: user.id },
      orderBy: { createdAt: "desc" },
    });
    res.json(transfers);
  } catch (err) {
    next(err);
  }
});

export default router;
