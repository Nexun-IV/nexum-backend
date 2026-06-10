import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getContract } from "../lib/contract";
import { validate } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

const router = Router();

// GET /api/agents
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const agents = await prisma.agent.findMany({
      where: { active: true },
      orderBy: { totalSettledUsdc: "desc" },
    });
    res.json(agents);
  } catch (err) {
    next(err);
  }
});

// GET /api/agents/:address
router.get("/:address", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = await prisma.agent.findUnique({
      where: { address: req.params.address.toLowerCase() },
      include: { transfers: { take: 10, orderBy: { createdAt: "desc" } } },
    });
    if (!agent) throw new AppError(404, "Agent not found");
    res.json(agent);
  } catch (err) {
    next(err);
  }
});

// GET /api/agents/:address/transfers
router.get("/:address/transfers", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = await prisma.agent.findUnique({
      where: { address: req.params.address.toLowerCase() },
    });
    if (!agent) throw new AppError(404, "Agent not found");

    const transfers = await prisma.transfer.findMany({
      where: { agentId: agent.id },
      orderBy: { createdAt: "desc" },
    });
    res.json(transfers);
  } catch (err) {
    next(err);
  }
});

// GET /api/agents/on-chain/active  — reads active agents from contract
router.get("/on-chain/active", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const contract = getContract();
    const addresses: string[] = await contract.getActiveAgents();
    const agents = await Promise.all(
      addresses.map((addr) => contract.getAgent(addr).then((a: any) => ({ address: addr, ...a })))
    );
    res.json(agents);
  } catch (err) {
    next(err);
  }
});

export default router;
