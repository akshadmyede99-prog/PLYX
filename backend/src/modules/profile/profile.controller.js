import prisma from '../../config/db.js';

/**
 * Get Current User Profile
 * 
 * GET /api/profiles/me
 */
export const getMyProfile = async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: {
            email: true,
            role: true,
            createdAt: true
          }
        }
      }
    });

    if (!profile) {
      return res.status(404).json({
        status: 'fail',
        message: 'Profile not found.'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: { profile }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get Public User Profile by User ID
 * 
 * GET /api/profiles/:userId
 */
export const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: {
        name: true,
        avatarUrl: true,
        bio: true,
        location: true,
        // Geolocation is shared publicly to find nearby players
        latitude: true,
        longitude: true,
        updatedAt: true
      }
    });

    if (!profile) {
      return res.status(404).json({
        status: 'fail',
        message: 'Profile not found.'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: { profile }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Update Current User Profile
 * 
 * PUT /api/profiles/me
 */
export const updateMyProfile = async (req, res, next) => {
  try {
    // req.body has been validated and sanitized by updateProfileSchema middleware
    const { name, avatarUrl, bio, location, latitude, longitude } = req.body;

    const updatedProfile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        name,
        avatarUrl,
        bio,
        location,
        latitude,
        longitude
      },
      include: {
        user: {
          select: {
            email: true,
            role: true
          }
        }
      }
    });

    return res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully.',
      data: { profile: updatedProfile }
    });

  } catch (error) {
    next(error);
  }
};
