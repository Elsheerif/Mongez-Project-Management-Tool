const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const dotenv = require('dotenv');

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const messages = await prisma.telegramMessage.findMany({
    orderBy: { createdAt: 'desc' },
    take: 15
  });
  console.log('--- Recent Messages ---');
  for (const m of messages) {
    console.log(`[${m.createdAt.toISOString()}] ${m.direction} to ${m.chatId}: "${m.content}"`);
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
