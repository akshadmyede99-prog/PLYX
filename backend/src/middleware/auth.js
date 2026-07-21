import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

/**
 * Authentication Protection Middleware
 * 
 * Intercepts requests to private routes, extracts the JWT token, verifies its signature,
 * and attaches the decoded user payload to the request object.
 */
export const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Extract token from HTTP-only Cookie
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } 
    // Fallback: Extract from Authorization Header (Bearer Token) for easier testing in Postman
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 2. Verify token existence
    if (!token) {
      return res.status(401).json({
        status: 'fail',
        message: 'You are not logged in. Please log in to gain access.'
      });
    }

    // 3. Verify token signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Check if user still exists in the database
    // This is a production best practice: if a user account is deleted or banned,
    // their active JWTs should immediately become invalid.
    const currentUser = await prisma.user.findUnique({
      where: { id: decoded.id }
    });

    if (!currentUser) {
      return res.status(401).json({
        status: 'fail',
        message: 'The user belonging to this token no longer exists.'
      });
    }

    // 5. Grant access: Attach user to the request object for down-route handlers
    req.user = {
      id: currentUser.id,
      email: currentUser.email,
      role: currentUser.role
    };

    next();

  } catch (error) {
    // Catch JTW specific errors (invalid token, expired token)
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid token. Please log in again.'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Your session has expired. Please log in again.'
      });
    }

    // Forward other unexpected server errors
    next(error);
  }
};

/**
 * Role Authorization Middleware
 * 
 * Restricts route access to specific roles (e.g. only ADMIN can delete a sport category).
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    // req.user is set by the 'protect' middleware which runs first
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'fail',
        message: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
};
