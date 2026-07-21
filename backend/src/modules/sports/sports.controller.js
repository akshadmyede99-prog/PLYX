import prisma from '../../config/db.js';

/**
 * Get All Master Sports
 * 
 * GET /api/sports
 */
export const getAllSports = async (req, res, next) => {
  try {
    const sports = await prisma.sport.findMany({
      orderBy: { name: 'asc' }
    });

    return res.status(200).json({
      status: 'success',
      data: { sports }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get Currently Authenticated User's Selected Sports
 * 
 * GET /api/sports/me
 */
export const getMySports = async (req, res, next) => {
  try {
    const userSports = await prisma.userSport.findMany({
      where: { userId: req.user.id },
      include: {
        sport: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: {
        sport: { name: 'asc' }
      }
    });

    return res.status(200).json({
      status: 'success',
      data: { 
        // Format response to be flat and clean
        sports: userSports.map(us => ({
          id: us.id,
          sportId: us.sport.id,
          name: us.sport.name,
          slug: us.sport.slug,
          skillLevel: us.skillLevel
        }))
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Add Sports Selections (POST)
 * 
 * POST /api/sports/me
 * 
 * Appends new sport selections. Throws an error if any of the selections
 * are duplicates within the payload or already exist in the user's list.
 */
export const addSports = async (req, res, next) => {
  try {
    const { selections } = req.body;

    // 1. Check for duplicate sportIds in the incoming payload itself
    const sportIds = selections.map(s => s.sportId);
    const uniqueSportIds = new Set(sportIds);
    if (uniqueSportIds.size !== sportIds.length) {
      return res.status(400).json({
        status: 'fail',
        message: 'Duplicate sports in the selection payload are not allowed.'
      });
    }

    // 2. Verify all sportId entries exist in the master Sport table
    const existingSports = await prisma.sport.findMany({
      where: { id: { in: sportIds } }
    });

    if (existingSports.length !== sportIds.length) {
      return res.status(400).json({
        status: 'fail',
        message: 'One or more selected sports do not exist in the master catalog.'
      });
    }

    // 3. Prevent duplicate sport selections against the database
    const existingUserSports = await prisma.userSport.findMany({
      where: {
        userId: req.user.id,
        sportId: { in: sportIds }
      }
    });

    if (existingUserSports.length > 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'You have already added one or more of these sports. Use the PUT endpoint to update them.'
      });
    }

    // 4. Perform transaction to insert all selections atomically
    const createdUserSports = await prisma.$transaction(async (tx) => {
      await tx.userSport.createMany({
        data: selections.map(selection => ({
          userId: req.user.id,
          sportId: selection.sportId,
          skillLevel: selection.skillLevel
        }))
      });

      const records = await tx.userSport.findMany({
        where: {
          userId: req.user.id,
          sportId: { in: sportIds }
        },
        include: {
          sport: {
            select: { name: true, slug: true }
          }
        }
      });

      return records.map(record => ({
        id: record.id,
        sportId: record.sportId,
        name: record.sport.name,
        slug: record.sport.slug,
        skillLevel: record.skillLevel
      }));
    });

    return res.status(201).json({
      status: 'success',
      message: 'Sports added successfully.',
      data: { sports: createdUserSports }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Sync/Update All Sports Selections (PUT)
 * 
 * PUT /api/sports/me
 * 
 * Overwrites the entire sport selection catalog for the user. Removes unselected sports
 * and inserts/updates current ones atomically.
 */
export const syncSports = async (req, res, next) => {
  try {
    const { selections } = req.body;

    // 1. Check for duplicates in payload
    const sportIds = selections.map(s => s.sportId);
    const uniqueSportIds = new Set(sportIds);
    if (uniqueSportIds.size !== sportIds.length) {
      return res.status(400).json({
        status: 'fail',
        message: 'Duplicate sports in the selection payload are not allowed.'
      });
    }

    // 2. Verify all sportId entries exist in the master Sport table
    const existingSports = await prisma.sport.findMany({
      where: { id: { in: sportIds } }
    });

    if (existingSports.length !== sportIds.length) {
      return res.status(400).json({
        status: 'fail',
        message: 'One or more selected sports do not exist in the master catalog.'
      });
    }

    // 3. Atomically overwrite user selections
    const syncedUserSports = await prisma.$transaction(async (tx) => {
      // Step A: Clear all current selections
      await tx.userSport.deleteMany({
        where: { userId: req.user.id }
      });

      // Step B: Write new selections
      await tx.userSport.createMany({
        data: selections.map(selection => ({
          userId: req.user.id,
          sportId: selection.sportId,
          skillLevel: selection.skillLevel
        }))
      });

      const records = await tx.userSport.findMany({
        where: {
          userId: req.user.id,
          sportId: { in: sportIds }
        },
        include: {
          sport: {
            select: { name: true, slug: true }
          }
        }
      });

      return records.map(record => ({
        id: record.id,
        sportId: record.sportId,
        name: record.sport.name,
        slug: record.sport.slug,
        skillLevel: record.skillLevel
      }));
    });

    return res.status(200).json({
      status: 'success',
      message: 'Sports selection catalog synced successfully.',
      data: { sports: syncedUserSports }
    });

  } catch (error) {
    next(error);
  }
};
