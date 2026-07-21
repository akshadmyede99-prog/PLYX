import prisma from './src/config/db.js';

async function seedFakeDataForAllUsers() {
  try {
    const users = await prisma.user.findMany();
    
    if (users.length === 0) {
      console.log('No users in DB.');
      return;
    }

    // Create a fake user to be the requester for everyone
    const fakeEmail = `fakeuser_${Date.now()}@test.com`;
    const fakeUser = await prisma.user.create({
      data: {
        email: fakeEmail,
        passwordHash: 'fakepasswordhash',
        profile: {
          create: {
            name: 'John Doe (Fake Player)',
            bio: 'I am a test bot.',
            location: 'Bot City'
          }
        }
      }
    });

    const sport = await prisma.sport.findFirst();

    for (const user of users) {
      // Get a match they hosted
      let match = await prisma.match.findFirst({
        where: { organizerId: user.id }
      });

      if (!match) {
        match = await prisma.match.create({
          data: {
            organizerId: user.id,
            sportId: sport.id,
            title: `Dummy Test Match for ${user.email}`,
            description: 'A test match for notifications.',
            location: 'Test Arena',
            latitude: 0,
            longitude: 0,
            dateTime: new Date(Date.now() + 86400000), // Tomorrow
            maxPlayers: 10,
            requiredSkillLevel: 'BEGINNER',
            visibility: 'PUBLIC',
            status: 'UPCOMING'
          }
        });
        await prisma.participation.create({
          data: {
            matchId: match.id,
            userId: user.id,
            status: 'ACCEPTED'
          }
        });
      }

      // Check if participation already exists to prevent unique constraint error
      const existingReq = await prisma.participation.findFirst({
        where: { matchId: match.id, userId: fakeUser.id }
      });
      
      if (!existingReq) {
        // Create a pending join request from the fake user
        await prisma.participation.create({
          data: {
            matchId: match.id,
            userId: fakeUser.id,
            status: 'PENDING'
          }
        });
      }

      // Create some fake notifications
      await prisma.notification.createMany({
        data: [
          {
            userId: user.id,
            type: 'JOIN_REQUEST',
            title: 'New Join Request!',
            message: 'John Doe (Fake Player) wants to join your match.',
            matchId: match.id,
            isRead: false
          },
          {
            userId: user.id,
            type: 'REQUEST_ACCEPTED',
            title: 'Welcome to PLYX!',
            message: 'Thanks for testing out the platform. Your profile is looking great!',
            isRead: true
          },
          {
            userId: user.id,
            type: 'MATCH_UPDATED',
            title: 'Match Details Changed',
            message: 'The organizer changed the time for "Weekend Soccer".',
            matchId: match.id,
            isRead: false
          }
        ]
      });
    }

    console.log('Fake notifications injected successfully for all users!');
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedFakeDataForAllUsers();
