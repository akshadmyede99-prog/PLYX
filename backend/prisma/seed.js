import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const PREDEFINED_SPORTS = [
  { name: 'Football', slug: 'football' },
  { name: 'Cricket', slug: 'cricket' },
  { name: 'Basketball', slug: 'basketball' },
  { name: 'Badminton', slug: 'badminton' },
  { name: 'Volleyball', slug: 'volleyball' },
  { name: 'Tennis', slug: 'tennis' },
  { name: 'Table Tennis', slug: 'table-tennis' },
  { name: 'Chess', slug: 'chess' }
];

async function main() {
  console.log('Seeding predefined sports into the master table...');

  for (const sport of PREDEFINED_SPORTS) {
    const upserted = await prisma.sport.upsert({
      where: { slug: sport.slug },
      update: {},
      create: {
        name: sport.name,
        slug: sport.slug
      }
    });
    console.log(`Upserted sport: ${upserted.name} (${upserted.slug})`);
  }

  console.log('Master sports catalog seeded successfully.');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
