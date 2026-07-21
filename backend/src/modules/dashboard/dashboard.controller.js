import prisma from '../../config/db.js';

/**
 * Discovery Endpoint: Retrieve upcoming public matches with search, filters, pagination, and spots count
 * 
 * GET /api/dashboard/upcoming
 */
export const getDiscoveryMatches = async (req, res, next) => {
  try {
    const { sportId, requiredSkillLevel, location, date, title, page, limit } = req.query;

    const queryConditions = {
      dateTime: { gt: new Date() },
      visibility: 'PUBLIC',
      status: 'UPCOMING'
    };

    // Substring match for title (case-insensitive)
    if (title) {
      queryConditions.title = {
        contains: title,
        mode: 'insensitive'
      };
    }

    // Filter by Sport
    if (sportId) {
      queryConditions.sportId = sportId;
    }

    // Filter by Skill Level
    if (requiredSkillLevel) {
      queryConditions.requiredSkillLevel = requiredSkillLevel;
    }

    // Filter by Location description (case-insensitive)
    if (location) {
      queryConditions.location = {
        contains: location,
        mode: 'insensitive'
      };
    }

    // Filter by specific Date
    if (date) {
      const searchDateStart = new Date(date);
      searchDateStart.setUTCHours(0, 0, 0, 0);

      const searchDateEnd = new Date(date);
      searchDateEnd.setUTCHours(23, 59, 59, 999);

      const futureCheck = new Date();
      const actualStart = searchDateStart > futureCheck ? searchDateStart : futureCheck;

      queryConditions.dateTime = {
        gte: actualStart,
        lte: searchDateEnd
      };
    }

    // Pagination
    const currentPage = parseInt(page) || 1;
    const currentLimit = Math.min(parseInt(limit) || 10, 50);
    const skipCount = (currentPage - 1) * currentLimit;

    // Fetch in parallel
    const [totalMatches, matches] = await Promise.all([
      prisma.match.count({ where: queryConditions }),
      prisma.match.findMany({
        where: queryConditions,
        skip: skipCount,
        take: currentLimit,
        orderBy: { dateTime: 'asc' },
        include: {
          sport: { select: { name: true, slug: true } },
          organizer: {
            select: {
              id: true,
              profile: { select: { name: true, avatarUrl: true } }
            }
          },
          participations: {
            where: { status: 'ACCEPTED' },
            select: {
              user: {
                select: {
                  id: true,
                  profile: { select: { name: true, avatarUrl: true } }
                }
              }
            }
          }
        }
      })
    ]);

    const totalPages = Math.ceil(totalMatches / currentLimit);

    // Format matches to calculate available spots and clean payload
    const formattedMatches = matches.map(match => {
      const acceptedCount = match.participations.length;
      return {
        id: match.id,
        title: match.title,
        description: match.description,
        location: match.location,
        latitude: match.latitude,
        longitude: match.longitude,
        dateTime: match.dateTime,
        maxPlayers: match.maxPlayers,
        requiredSkillLevel: match.requiredSkillLevel,
        status: match.status,
        createdAt: match.createdAt,
        sport: match.sport,
        organizer: match.organizer,
        acceptedPlayersCount: acceptedCount,
        availableSpots: Math.max(0, match.maxPlayers - acceptedCount),
        players: match.participations.map(p => ({
          id: p.user.id,
          name: p.user.profile.name,
          avatarUrl: p.user.profile.avatarUrl
        }))
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        pagination: {
          totalMatches,
          totalPages,
          currentPage,
          limit: currentLimit
        },
        matches: formattedMatches
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get matches created by the authenticated user
 * 
 * GET /api/dashboard/created
 */
export const getCreatedMatches = async (req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      where: { organizerId: req.user.id },
      orderBy: { dateTime: 'desc' },
      include: {
        sport: { select: { name: true, slug: true } },
        participations: {
          select: {
            status: true
          }
        }
      }
    });

    // Format to compute accepted and pending requests count
    const formattedMatches = matches.map(m => {
      const acceptedCount = m.participations.filter(p => p.status === 'ACCEPTED').length;
      const pendingCount = m.participations.filter(p => p.status === 'PENDING').length;

      return {
        id: m.id,
        title: m.title,
        location: m.location,
        dateTime: m.dateTime,
        maxPlayers: m.maxPlayers,
        requiredSkillLevel: m.requiredSkillLevel,
        status: m.status,
        sport: m.sport,
        acceptedCount,
        availableSpots: Math.max(0, m.maxPlayers - acceptedCount),
        pendingRequestsCount: pendingCount
      };
    });

    return res.status(200).json({
      status: 'success',
      data: { matches: formattedMatches }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get matches joined by the authenticated user
 * 
 * GET /api/dashboard/joined
 */
export const getJoinedMatches = async (req, res, next) => {
  try {
    // Find participations where user is accepted and user is NOT the organizer
    const joinedParticipations = await prisma.participation.findMany({
      where: {
        userId: req.user.id,
        status: 'ACCEPTED',
        match: {
          organizerId: { not: req.user.id }
        }
      },
      include: {
        match: {
          include: {
            sport: { select: { name: true, slug: true } },
            organizer: {
              select: {
                id: true,
                profile: { select: { name: true, avatarUrl: true } }
              }
            },
            participations: {
              where: { status: 'ACCEPTED' }
            }
          }
        }
      },
      orderBy: {
        match: { dateTime: 'asc' }
      }
    });

    const formattedMatches = joinedParticipations.map(p => {
      const match = p.match;
      const acceptedCount = match.participations.length;

      return {
        id: match.id,
        title: match.title,
        location: match.location,
        dateTime: match.dateTime,
        maxPlayers: match.maxPlayers,
        requiredSkillLevel: match.requiredSkillLevel,
        status: match.status,
        sport: match.sport,
        organizer: match.organizer,
        acceptedCount,
        availableSpots: Math.max(0, match.maxPlayers - acceptedCount)
      };
    });

    return res.status(200).json({
      status: 'success',
      data: { matches: formattedMatches }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get all pending join requests for matches organized by the user
 * 
 * GET /api/dashboard/requests
 */
export const getPendingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.participation.findMany({
      where: {
        status: 'PENDING',
        match: {
          organizerId: req.user.id
        }
      },
      include: {
        match: {
          select: {
            id: true,
            title: true,
            dateTime: true,
            maxPlayers: true
          }
        },
        user: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                name: true,
                avatarUrl: true
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'asc' }
    });

    // Format response to be flat and descriptive
    const formattedRequests = requests.map(r => ({
      id: r.id,
      match: r.match,
      player: {
        id: r.user.id,
        email: r.user.email,
        name: r.user.profile.name,
        avatarUrl: r.user.profile.avatarUrl
      },
      requestedAt: r.joinedAt
    }));

    return res.status(200).json({
      status: 'success',
      data: { requests: formattedRequests }
    });

  } catch (error) {
    next(error);
  }
};
