import { PrismaClient } from "@prisma/client";

// One client per server process (dev hot reload would otherwise open new connections each time)
const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma || new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
