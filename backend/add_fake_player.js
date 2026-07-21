import prisma from './src/config/db.js';
import { MatchStatus, ParticipationStatus } from '@prisma/client';

async function run() {
  console.log('Creating fake player...');
  // 1. Create a fake user
  let fakeUser = await prisma.user.findUnique({ where: { email: 'fake@example.com' } });
  if (!fakeUser) {
    fakeUser = await prisma.user.create({
      data: {
        email: 'fake@example.com',
        passwordHash: 'fake',
        role: 'USER',
        profile: {
          create: {
            name: 'Fake Player',
            bio: 'I am a test player!',
          }
        }
      }
    });
  }

  // 2. Find all OPEN matches
  const openMatches = await prisma.match.findMany({
    where: { status: MatchStatus.OPEN }
  });

  let addedCount = 0;
  for (const match of openMatches) {
    // Check if participation exists
    const existing = await prisma.participation.findFirst({
      where: { matchId: match.id, userId: fakeUser.id }
    });
    
    if (!existing && match.organizerId !== fakeUser.id) {
      await prisma.participation.create({
        data: {
          matchId: match.id,
          userId: fakeUser.id,
          status: ParticipationStatus.PENDING
        }
      });
      console.log(`Added fake player request to match: ${match.title}`);
      addedCount++;
    }
  }
  
  if (addedCount === 0) {
    console.log('No new requests were needed. Fake player is already pending/accepted in all your open matches.');
  }
}

run()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    console.log('Done!');
  });
