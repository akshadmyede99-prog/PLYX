import prisma from '../../config/db.js';

/**
 * Create a new Match
 * 
 * POST /api/matches
 */
export const createMatch = async (req, res, next) => {
  try {
    const {
      sportId,
      title,
      description,
      location,
      latitude,
      longitude,
      dateTime,
      maxPlayers,
      requiredSkillLevel,
      visibility
    } = req.body;

    // 1. Verify sport exists
    const sport = await prisma.sport.findUnique({
      where: { id: sportId }
    });

    if (!sport) {
      return res.status(404).json({
        status: 'fail',
        message: 'The selected sport category does not exist.'
      });
    }

    // 2. Create the match and automatically register the organizer as the first ACCEPTED participant
    const newMatch = await prisma.$transaction(async (tx) => {
      // Step A: Create Match record
      const match = await tx.match.create({
        data: {
          organizerId: req.user.id,
          sportId,
          title,
          description,
          location,
          latitude,
          longitude,
          dateTime: new Date(dateTime),
          maxPlayers,
          requiredSkillLevel,
          visibility: visibility || 'PUBLIC'
        },
        include: {
          sport: { select: { name: true, slug: true } },
          organizer: {
            select: {
              email: true,
              profile: { select: { name: true, avatarUrl: true } }
            }
          }
        }
      });

      // Step B: Atomically create Participation record for organizer
      await tx.participation.create({
        data: {
          matchId: match.id,
          userId: req.user.id,
          status: 'ACCEPTED'
        }
      });

      return match;
    });

    return res.status(201).json({
      status: 'success',
      message: 'Match created successfully.',
      data: { match: newMatch }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Update a Match
 * 
 * PUT /api/matches/:id
 */
export const updateMatch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      sportId,
      title,
      description,
      location,
      latitude,
      longitude,
      dateTime,
      maxPlayers,
      requiredSkillLevel,
      visibility
    } = req.body;

    // 1. Find match
    const match = await prisma.match.findUnique({
      where: { id }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    // 2. Restrict to organizer only
    if (match.organizerId !== req.user.id) {
      return res.status(403).json({
        status: 'fail',
        message: 'You are not authorized to update this match.'
      });
    }

    // 3. Verify sport category if it is being changed
    if (sportId && sportId !== match.sportId) {
      const sportExists = await prisma.sport.findUnique({ where: { id: sportId } });
      if (!sportExists) {
        return res.status(404).json({
          status: 'fail',
          message: 'The selected sport category does not exist.'
        });
      }
    }

    // 3.5 Verify maxPlayers is not reduced below currently accepted participants
    if (maxPlayers && maxPlayers < match.maxPlayers) {
      const acceptedCount = await prisma.participation.count({
        where: {
          matchId: id,
          status: 'ACCEPTED'
        }
      });
      if (maxPlayers < acceptedCount) {
        return res.status(400).json({
          status: 'fail',
          message: `Cannot reduce maxPlayers to ${maxPlayers}. There are already ${acceptedCount} accepted participants.`
        });
      }
    }

    // 4. Perform update
    const updatedMatch = await prisma.match.update({
      where: { id },
      data: {
        sportId,
        title,
        description,
        location,
        latitude,
        longitude,
        dateTime: dateTime ? new Date(dateTime) : undefined,
        maxPlayers,
        requiredSkillLevel,
        visibility
      },
      include: {
        sport: { select: { name: true, slug: true } }
      }
    });

    // Notify all accepted participants (excluding the organizer)
    const participants = await prisma.participation.findMany({
      where: {
        matchId: id,
        status: 'ACCEPTED',
        userId: { not: req.user.id }
      }
    });

    if (participants.length > 0) {
      const notificationsData = participants.map((p) => ({
        userId: p.userId,
        type: 'MATCH_UPDATED',
        title: 'Match Details Updated',
        message: `The organizer has updated the details for '${updatedMatch.title}'.`,
        matchId: updatedMatch.id
      }));

      await prisma.notification.createMany({
        data: notificationsData
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Match updated successfully.',
      data: { match: updatedMatch }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Delete a Match
 * 
 * DELETE /api/matches/:id
 */
export const deleteMatch = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Find match
    const match = await prisma.match.findUnique({
      where: { id }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    // 2. Restrict to organizer only
    if (match.organizerId !== req.user.id) {
      return res.status(403).json({
        status: 'fail',
        message: 'You are not authorized to delete this match.'
      });
    }

    // Notify all accepted participants (excluding the organizer)
    const participants = await prisma.participation.findMany({
      where: {
        matchId: id,
        status: 'ACCEPTED',
        userId: { not: req.user.id }
      }
    });

    if (participants.length > 0) {
      const notificationsData = participants.map((p) => ({
        userId: p.userId,
        type: 'MATCH_CANCELLED',
        title: 'Match Cancelled',
        message: `The organizer has cancelled/deleted the match '${match.title}'.`,
        matchId: null // Do not link foreign key so it survives cascading match deletion
      }));

      await prisma.notification.createMany({
        data: notificationsData
      });
    }

    // 3. Delete match (Cascading deletes clear participations/messages/ratings automatically)
    await prisma.match.delete({
      where: { id }
    });

    return res.status(200).json({
      status: 'success',
      message: 'Match has been deleted successfully.'
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Complete Match
 * 
 * PUT /api/matches/:id/complete
 * Mark an OPEN match as COMPLETED. Only the organizer can do this.
 */
export const completeMatch = async (req, res, next) => {
  try {
    const { id } = req.params;

    const match = await prisma.match.findUnique({
      where: { id }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    if (match.organizerId !== req.user.id) {
      return res.status(403).json({
        status: 'fail',
        message: 'Only the match organizer can mark it as completed.'
      });
    }

    if (match.status === 'COMPLETED') {
      return res.status(400).json({
        status: 'fail',
        message: 'Match is already completed.'
      });
    }

    const updatedMatch = await prisma.match.update({
      where: { id },
      data: { status: 'COMPLETED' }
    });

    return res.status(200).json({
      status: 'success',
      message: 'Match successfully marked as COMPLETED.',
      data: { match: updatedMatch }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get Single Match Detail
 * 
 * GET /api/matches/:id
 */
export const getMatchById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        sport: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            email: true,
            profile: { select: { name: true, avatarUrl: true } }
          }
        },
        participations: {
          include: {
            user: {
              select: {
                id: true,
                profile: { select: { name: true, avatarUrl: true } }
              }
            }
          },
          orderBy: { joinedAt: 'asc' }
        }
      }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: { match }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Search and List Upcoming Matches
 * 
 * GET /api/matches
 */
export const getUpcomingMatches = async (req, res, next) => {
  try {
    const { sportId, requiredSkillLevel, location, date, page, limit } = req.query;

    // Default upcoming constraint: match has to be scheduled in the future and visible publicly
    const queryConditions = {
      dateTime: { gt: new Date() },
      visibility: 'PUBLIC',
      status: 'UPCOMING'
    };

    // Filter by Sport category
    if (sportId) {
      queryConditions.sportId = sportId;
    }

    // Filter by skill requirements
    if (requiredSkillLevel) {
      queryConditions.requiredSkillLevel = requiredSkillLevel;
    }

    // Substring filter by location description (case-insensitive)
    if (location) {
      queryConditions.location = {
        contains: location,
        mode: 'insensitive'
      };
    }

    // Filter by Date (scheduled on a specific calendar day)
    if (date) {
      const searchDateStart = new Date(date);
      searchDateStart.setUTCHours(0, 0, 0, 0);

      const searchDateEnd = new Date(date);
      searchDateEnd.setUTCHours(23, 59, 59, 999);

      // Merge future check with start of target date
      const futureCheck = new Date();
      const actualStart = searchDateStart > futureCheck ? searchDateStart : futureCheck;

      queryConditions.dateTime = {
        gte: actualStart,
        lte: searchDateEnd
      };
    }

    // Pagination Parameters
    const currentPage = parseInt(page) || 1;
    const currentLimit = Math.min(parseInt(limit) || 10, 50); // Hard-cap limit at 50 per page
    const skipCount = (currentPage - 1) * currentLimit;

    // Fetch matches count and records in parallel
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

    return res.status(200).json({
      status: 'success',
      data: {
        pagination: {
          totalMatches,
          totalPages,
          currentPage,
          limit: currentLimit
        },
        matches
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Request to Join a Match
 * 
 * POST /api/matches/:id/join
 */
export const joinMatch = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;

    // 1. Fetch match
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    // 2. Prevent joining cancelled or completed matches
    if (match.status === 'CANCELLED' || match.status === 'COMPLETED') {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot join a match that is cancelled or completed.'
      });
    }

    // 3. Prevent joining matches that have already passed/started
    if (new Date(match.dateTime) < new Date()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot join a match that has already started or passed.'
      });
    }

    // 4. Prevent organizer from joining their own match
    if (match.organizerId === req.user.id) {
      return res.status(400).json({
        status: 'fail',
        message: 'You are the organizer of this match and are already joined.'
      });
    }

    // 5. Prevent double registration
    const existingParticipation = await prisma.participation.findUnique({
      where: {
        matchId_userId: {
          matchId,
          userId: req.user.id
        }
      }
    });

    if (existingParticipation) {
      if (existingParticipation.status === 'PENDING') {
        return res.status(400).json({
          status: 'fail',
          message: 'You have already requested to join this match. Your request is pending.'
        });
      }
      if (existingParticipation.status === 'ACCEPTED') {
        return res.status(400).json({
          status: 'fail',
          message: 'You are already an accepted player in this match.'
        });
      }
      if (existingParticipation.status === 'REJECTED') {
        return res.status(400).json({
          status: 'fail',
          message: 'Your request to join this match was previously rejected by the organizer.'
        });
      }
    }

    // 6. Prevent joining if match is already full (accepted players >= maxPlayers)
    const acceptedCount = await prisma.participation.count({
      where: {
        matchId,
        status: 'ACCEPTED'
      }
    });

    if (acceptedCount >= match.maxPlayers) {
      return res.status(400).json({
        status: 'fail',
        message: 'This match is already full.'
      });
    }

    // 7. Insert join request as PENDING
    const participation = await prisma.participation.create({
      data: {
        matchId,
        userId: req.user.id,
        status: 'PENDING'
      },
      include: {
        match: {
          select: { title: true, dateTime: true }
        }
      }
    });

    // Fetch requester profile name
    const userProfile = await prisma.profile.findFirst({
      where: { userId: req.user.id }
    });
    const requesterName = userProfile?.name || 'A player';

    // Create Notification for Organizer
    await prisma.notification.create({
      data: {
        userId: match.organizerId,
        type: 'JOIN_REQUEST',
        title: 'New Join Request',
        message: `${requesterName} has requested to join your match '${match.title}'.`,
        matchId: match.id
      }
    });

    return res.status(201).json({
      status: 'success',
      message: 'Join request sent successfully.',
      data: { participation }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Leave a Match
 * 
 * POST /api/matches/:id/leave
 */
export const leaveMatch = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;

    // 1. Fetch match
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    // 2. Prevent leaving after match starts
    if (new Date(match.dateTime) < new Date()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Cannot leave a match after it has started.'
      });
    }

    // 3. Prevent organizer from leaving
    if (match.organizerId === req.user.id) {
      return res.status(400).json({
        status: 'fail',
        message: 'As the organizer, you cannot leave the match. You must delete or cancel it instead.'
      });
    }

    // 4. Verify participation exists
    const participation = await prisma.participation.findUnique({
      where: {
        matchId_userId: {
          matchId,
          userId: req.user.id
        }
      }
    });

    if (!participation) {
      return res.status(404).json({
        status: 'fail',
        message: 'You are not registered for this match.'
      });
    }

    // 5. Delete participation
    await prisma.participation.delete({
      where: {
        id: participation.id
      }
    });

    return res.status(200).json({
      status: 'success',
      message: 'You have left the match successfully.'
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Accept or Reject a Join Request (Organizer Only)
 * 
 * PUT /api/matches/:id/requests/:userId
 */
export const respondToJoinRequest = async (req, res, next) => {
  try {
    const { id: matchId, userId } = req.params;
    const { status } = req.body; // ACCEPTED or REJECTED

    // 1. Find match
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    // 2. Restrict to organizer
    if (match.organizerId !== req.user.id) {
      return res.status(403).json({
        status: 'fail',
        message: 'Only the match organizer can respond to join requests.'
      });
    }

    // 3. Find the participation request
    const participation = await prisma.participation.findUnique({
      where: {
        matchId_userId: {
          matchId,
          userId
        }
      }
    });

    if (!participation) {
      return res.status(404).json({
        status: 'fail',
        message: 'Join request not found.'
      });
    }

    // 4. Prevent re-processing identical states
    if (participation.status === status) {
      return res.status(400).json({
        status: 'fail',
        message: `This request is already set to ${status}.`
      });
    }

    // 5. If accepting, check player capacity
    if (status === 'ACCEPTED') {
      const acceptedCount = await prisma.participation.count({
        where: {
          matchId,
          status: 'ACCEPTED'
        }
      });

      if (acceptedCount >= match.maxPlayers) {
        return res.status(400).json({
          status: 'fail',
          message: 'Cannot accept request. The match is already full.'
        });
      }
    }

    // 6. Update request status
    const updatedRequest = await prisma.participation.update({
      where: {
        id: participation.id
      },
      data: {
        status
      },
      include: {
        user: {
          select: {
            email: true,
            profile: { select: { name: true } }
          }
        }
      }
    });

    // Create Notification for the player requesting to join
    const notifType = status === 'ACCEPTED' ? 'REQUEST_ACCEPTED' : 'REQUEST_REJECTED';
    const notifTitle = status === 'ACCEPTED' ? 'Join Request Approved' : 'Join Request Declined';
    const notifMessage = status === 'ACCEPTED'
      ? `Your request to join '${match.title}' has been accepted by the organizer.`
      : `Your request to join '${match.title}' was declined by the organizer.`;

    await prisma.notification.create({
      data: {
        userId,
        type: notifType,
        title: notifTitle,
        message: notifMessage,
        matchId: match.id
      }
    });

    return res.status(200).json({
      status: 'success',
      message: `Join request has been successfully ${status.toLowerCase()}ed.`,
      data: { request: updatedRequest }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get Messages for a Match
 * 
 * GET /api/matches/:id/messages
 */
export const getMatchMessages = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Check if user is organizer or ACCEPTED participant
    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        participations: {
          where: {
            userId: req.user.id,
            status: 'ACCEPTED'
          }
        }
      }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    const isOrganizer = match.organizerId === req.user.id;
    const isParticipant = match.participations.length > 0;

    if (!isOrganizer && !isParticipant) {
      return res.status(403).json({
        status: 'fail',
        message: 'You must be an accepted participant or the organizer to view the chat.'
      });
    }

    const pageParam = parseInt(req.query.page) || 1;
    const limitParam = Math.min(parseInt(req.query.limit) || 50, 100);
    const skipParam = (pageParam - 1) * limitParam;

    // 2. Fetch messages ordered by createdAt asc
    const messages = await prisma.message.findMany({
      where: { matchId: id },
      orderBy: { createdAt: 'desc' },
      skip: skipParam,
      take: limitParam,
      include: {
        sender: {
          select: {
            id: true,
            profile: {
              select: {
                name: true,
                avatarUrl: true
              }
            }
          }
        }
      }
    });

    return res.status(200).json({
      status: 'success',
      data: { 
        pagination: {
          currentPage: pageParam,
          limit: limitParam
        },
        messages: messages.reverse() // Send chronologically to frontend
      }
    });

  } catch (error) {
    next(error);
  }
};
