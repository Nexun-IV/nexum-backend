import { ethers } from "ethers";
import { getContract, getProvider } from "../lib/contract";
import { prisma } from "../lib/prisma";

export async function startContractListener() {
  const provider = getProvider();
  const contract = getContract(provider);

  console.log("Contract listener started");

  contract.on(
    "TransferCreated",
    async (transferId: bigint, sender: string, grossAmount: bigint, targetCurrency: string, event: ethers.EventLog) => {
      try {
        const onChainId = Number(transferId);
        const onChain = await contract.getTransfer(transferId);

        // Upsert sender user
        await prisma.user.upsert({
          where: { address: sender.toLowerCase() },
          create: { address: sender.toLowerCase() },
          update: {},
        });

        const user = await prisma.user.findUniqueOrThrow({
          where: { address: sender.toLowerCase() },
        });

        await prisma.transfer.upsert({
          where: { onChainId },
          create: {
            onChainId,
            senderId: user.id,
            grossAmount: onChain.grossAmount.toString(),
            netAmount: onChain.netAmount.toString(),
            fee: onChain.fee.toString(),
            targetCurrency,
            recipientDetails: onChain.recipientDetails,
            status: "PENDING",
            txHash: event.transactionHash,
          },
          update: { txHash: event.transactionHash },
        });

        console.log(`Transfer #${onChainId} created`);
      } catch (err) {
        console.error("TransferCreated handler error:", err);
      }
    }
  );

  contract.on("TransferClaimed", async (transferId: bigint, agentAddr: string) => {
    const onChainId = Number(transferId);
    const agent = await prisma.agent.findUnique({ where: { address: agentAddr.toLowerCase() } });
    await prisma.transfer.updateMany({
      where: { onChainId },
      data: { status: "CLAIMED", agentId: agent?.id },
    });
    console.log(`Transfer #${onChainId} claimed by ${agentAddr}`);
  });

  contract.on("TransferCompleted", async (transferId: bigint, _agent: string, _net: bigint, event: ethers.EventLog) => {
    const onChainId = Number(transferId);
    await prisma.transfer.updateMany({
      where: { onChainId },
      data: { status: "COMPLETED", completionTxHash: event.transactionHash },
    });
    console.log(`Transfer #${onChainId} completed`);
  });

  contract.on("TransferRefunded", async (transferId: bigint) => {
    await prisma.transfer.updateMany({
      where: { onChainId: Number(transferId) },
      data: { status: "REFUNDED" },
    });
  });

  contract.on("TransferDisputed", async (transferId: bigint) => {
    await prisma.transfer.updateMany({
      where: { onChainId: Number(transferId) },
      data: { status: "DISPUTED" },
    });
  });

  provider.on("error", (err) => {
    console.error("Provider error:", err);
  });
}
