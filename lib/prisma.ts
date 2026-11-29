import { Prisma, PrismaClient } from '@prisma/client';
import { formatDateOnlyFromUtc } from '@/lib/time';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function isStalePrismaClient(client: PrismaClient | undefined): boolean {
  if (!client) return false;
  return typeof (client as { holiday?: unknown }).holiday === 'undefined';
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

const existingClient = globalForPrisma.prisma;

export const prisma =
  existingClient && !isStalePrismaClient(existingClient)
    ? existingClient
    : createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export interface HolidayRow {
  id: string;
  date: Date;
  name: string;
}

type HolidayQueryable = Pick<PrismaClient, '$queryRaw'> & {
  holiday?: PrismaClient['holiday'];
};

/**
 * Fetches holidays ordered by date ascending, falling back to raw SQL if an
 * active dev worker still holds a pre-migration @prisma/client cache.
 */
export async function findHolidays(
  options?: {
    startDate?: Date;
    endDate?: Date;
  },
  tx?: Prisma.TransactionClient
): Promise<HolidayRow[]> {
  const client = (tx ?? prisma) as unknown as HolidayQueryable;
  const holidayDelegate = client.holiday;

  if (holidayDelegate && typeof holidayDelegate.findMany === 'function') {
    const where: Prisma.HolidayWhereInput | undefined =
      options?.startDate || options?.endDate
        ? {
            date: {
              ...(options.startDate ? { gte: options.startDate } : {}),
              ...(options.endDate ? { lte: options.endDate } : {}),
            },
          }
        : undefined;

    return holidayDelegate.findMany({
      where,
      select: {
        id: true,
        date: true,
        name: true,
      },
      orderBy: {
        date: 'asc',
      },
    });
  }

  const conditions: Prisma.Sql[] = [];
  if (options?.startDate) {
    const startStr = formatDateOnlyFromUtc(options.startDate);
    conditions.push(Prisma.sql`"date" >= ${startStr}::date`);
  }
  if (options?.endDate) {
    const endStr = formatDateOnlyFromUtc(options.endDate);
    conditions.push(Prisma.sql`"date" <= ${endStr}::date`);
  }

  const whereSql =
    conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
      : Prisma.empty;

  const rows = await client.$queryRaw<
    Array<{ id: string; date: Date | string; name: string }>
  >(Prisma.sql`
    SELECT "id", "date", "name"
    FROM "Holiday"
    ${whereSql}
    ORDER BY "date" ASC
  `);

  return rows.map((row) => ({
    id: row.id,
    date: row.date instanceof Date ? row.date : new Date(row.date),
    name: row.name,
  }));
}
