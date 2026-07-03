try {
  require('dotenv/config');
} catch (e) {
  // dotenv/config might not be installed in production, which is fine since env vars are set by Azure
}

module.exports = {
  schema: './prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
};
