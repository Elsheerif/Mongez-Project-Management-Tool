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
  const contacts = await prisma.telegramContact.findMany({
    include: { user: { select: { email: true, name: true } } }
  });
  console.log('--- Telegram Contacts ---');
  console.log(JSON.stringify(contacts, null, 2));
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
