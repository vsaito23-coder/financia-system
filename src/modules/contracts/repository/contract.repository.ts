import { prisma } from "@/shared/db/prisma";

export function listContractsForTenant(tenantId: string) {
  return prisma.contract.findMany({
    where: { tenantId },
    include: {
      customer: true,
      receivable: { include: { installments: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export function getContractById(contractId: string) {
  return prisma.contract.findUnique({
    where: { id: contractId },
    include: {
      customer: true,
      chartOfAccount: true,
      receivable: {
        include: {
          installments: { orderBy: { number: "asc" }, include: { receipts: true } },
        },
      },
    },
  });
}
