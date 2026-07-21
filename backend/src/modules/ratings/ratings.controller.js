import prisma from '../../config/db.js';

/**
 * Create a new Rating
 * 
 * POST /api/ratings
 */
export const createRating = async (req, res, next) => {
  try {
    const { matchId, revieweeId, skillScore, sportsmanshipScore, comment } = req.body;
    const reviewerId = req.user.id;

    // 1. Prevent self-rating
    if (reviewerId === revieweeId) {
      return res.status(400).json({
        status: 'fail',
        message: 'You cannot rate yourself.'
      });
    }

    // 2. Fetch the match and verify its status and participants
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        participations: {
          where: { status: 'ACCEPTED' }
        }
      }
    });

    if (!match) {
      return res.status(404).json({
        status: 'fail',
        message: 'Match not found.'
      });
    }

    if (match.status !== 'COMPLETED') {
      return res.status(400).json({
        status: 'fail',
        message: 'You can only rate players after the match has been marked as COMPLETED.'
      });
    }

    // 3. Verify that both reviewer and reviewee were part of the match
    const isReviewerValid = match.organizerId === reviewerId || match.participations.some(p => p.userId === reviewerId);
    const isRevieweeValid = match.organizerId === revieweeId || match.participations.some(p => p.userId === revieweeId);

    if (!isReviewerValid) {
      return res.status(403).json({
        status: 'fail',
        message: 'You cannot rate players for a match you did not participate in.'
      });
    }

    if (!isRevieweeValid) {
      return res.status(400).json({
        status: 'fail',
        message: 'The player you are trying to rate did not participate in this match.'
      });
    }

    // 4. Prevent duplicate ratings (reviewer rating the same reviewee for the same match)
    const existingRating = await prisma.rating.findUnique({
      where: {
        matchId_reviewerId_revieweeId: {
          matchId,
          reviewerId,
          revieweeId
        }
      }
    });

    if (existingRating) {
      return res.status(400).json({
        status: 'fail',
        message: 'You have already rated this player for this match.'
      });
    }

    // 5. Create the rating
    const newRating = await prisma.rating.create({
      data: {
        matchId,
        reviewerId,
        revieweeId,
        skillScore,
        sportsmanshipScore,
        comment: comment || null
      },
      include: {
        reviewer: {
          select: {
            id: true,
            profile: { select: { name: true, avatarUrl: true } }
          }
        }
      }
    });

    return res.status(201).json({
      status: 'success',
      data: { rating: newRating }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get Ratings for a User
 * 
 * GET /api/ratings/user/:userId
 */
export const getUserRatings = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page, limit } = req.query;

    const currentPage = parseInt(page) || 1;
    const currentLimit = Math.min(parseInt(limit) || 10, 50);
    const skipCount = (currentPage - 1) * currentLimit;

    const [aggregations, ratings] = await Promise.all([
      prisma.rating.aggregate({
        where: { revieweeId: userId },
        _avg: { skillScore: true, sportsmanshipScore: true },
        _count: { id: true }
      }),
      prisma.rating.findMany({
        where: { revieweeId: userId },
        orderBy: { createdAt: 'desc' },
        skip: skipCount,
        take: currentLimit,
        include: {
          reviewer: {
            select: {
              id: true,
              profile: { select: { name: true, avatarUrl: true } }
            }
          },
          match: {
            select: {
              title: true,
              sport: { select: { name: true } }
            }
          }
        }
      })
    ]);

    const totalReviews = aggregations._count.id;
    const averageSkillScore = aggregations._avg.skillScore ? aggregations._avg.skillScore.toFixed(1) : 0;
    const averageSportsmanshipScore = aggregations._avg.sportsmanshipScore ? aggregations._avg.sportsmanshipScore.toFixed(1) : 0;
    const totalPages = Math.ceil(totalReviews / currentLimit);

    return res.status(200).json({
      status: 'success',
      data: {
        stats: {
          totalReviews,
          averageSkillScore: parseFloat(averageSkillScore),
          averageSportsmanshipScore: parseFloat(averageSportsmanshipScore)
        },
        pagination: {
          totalReviews,
          totalPages,
          currentPage,
          limit: currentLimit
        },
        ratings
      }
    });

  } catch (error) {
    next(error);
  }
};
