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
  const sessions = await prisma.aIChatSession.findMany({
    include: { user: { select: { email: true } } }
  });
  console.log('--- AI Chat Sessions ---');
  console.log(JSON.stringify(sessions, null, 2));

  const turns = await prisma.aIConversationTurn.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: { user: { select: { email: true } } }
  });
  console.log('--- AI Conversation Turns ---');
  console.log(JSON.stringify(turns, null, 2));
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
