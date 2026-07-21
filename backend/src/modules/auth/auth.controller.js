import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/db.js';

/**
 * Helper: Generate JWT and Send Cookie Response
 * 
 * Cryptographically signs a token containing user metadata and sets it in an HTTP-only cookie.
 */
const sendTokenResponse = (user, statusCode, res) => {
  // Sign JWT with payload (id and role)
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  // Configure cookie options for production-grade security
  const cookieOptions = {
    httpOnly: true, // Prevents XSS scripts from reading the cookie
    secure: process.env.NODE_ENV === 'production', // Only transmit cookie over HTTPS in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // Allow cross-site cookies for distinct frontend/backend domains
    maxAge: 24 * 60 * 60 * 1000 // Match token lifespan (24 hours in milliseconds)
  };

  // Set the cookie in response headers
  res.cookie('token', token, cookieOptions);

  return res.status(statusCode).json({
    status: 'success',
    message: statusCode === 201 ? 'Account created successfully' : 'Logged in successfully',
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile
      }
    }
  });
};

/**
 * Controller: Handles business logic for Authentication
 */

/**
 * Register User & Profile
 * 
 * POST /api/auth/register
 * 
 * 1. Checks if the user email already exists.
 * 2. Hashes the password securely with bcryptjs.
 * 3. Creates both the User and Profile records inside a database transaction.
 * 4. Returns the created user metadata.
 */
export const register = async (req, res, next) => {
  try {
    const { email: rawEmail, password, name } = req.body;
    const email = rawEmail.toLowerCase();

    // 1. Check if email is already taken
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      // 409 Conflict is the most accurate HTTP code for duplicate resources
      return res.status(409).json({
        status: 'fail',
        message: 'A user with this email address already exists.'
      });
    }

    // 2. Hash password securely
    // 12 rounds is the industry-standard balance of hashing difficulty vs server speed
    const passwordHash = await bcrypt.hash(password, 12);

    // 3. Create User and Profile (Atomic execution)
    // Nested writes in Prisma are inherently atomic, preventing orphaned records without needing a $transaction wrapper.
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        // Nested write: Prisma automatically creates the Profile and sets up the User-Profile relation.
        profile: {
          create: {
            name
          }
        }
      },
      // Projection: Only select fields we want to expose to the client. Avoid selecting passwordHash!
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        profile: {
          select: {
            name: true,
            avatarUrl: true,
            bio: true,
            location: true
          }
        }
      }
    });

    // 4. Return token response (auto-login after registration)
    return sendTokenResponse(newUser, 201, res);

  } catch (error) {
    // Forward any unexpected errors to the global error handler middleware
    next(error);
  }
};

/**
 * Login User
 * 
 * POST /api/auth/login
 * 
 * 1. Normalizes email to lowercase.
 * 2. Fetches the user by email (including their profile).
 * 3. Verifies the password using bcryptjs.compare().
 * 4. Responds with success (ready for JWT signing in the next step).
 */
export const login = async (req, res, next) => {
  try {
    const { email: rawEmail, password } = req.body;
    const email = rawEmail.toLowerCase();

    // 1. Fetch user by email
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: {
          select: {
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    // 2. If user doesn't exist, fail
    // Security: Use a generic error message to prevent username enumeration attacks.
    if (!user) {
      // Dummy compare to mitigate timing attacks (simulate password verification delay)
      await bcrypt.compare(password, '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW');
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid email or password.'
      });
    }

    // 3. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid email or password.'
      });
    }

    // 4. Return token response with HTTP-only cookie
    return sendTokenResponse(user, 200, res);

  } catch (error) {
    next(error);
  }
};

/**
 * Get Current User Profile (Protected)
 * 
 * GET /api/auth/me
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        profile: {
          select: {
            name: true,
            avatarUrl: true,
            bio: true,
            location: true,
            latitude: true,
            longitude: true
          }
        }
      }
    });

    return res.status(200).json({
      status: 'success',
      data: { user }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Logout User (Clears HTTP-only Cookie)
 * 
 * POST /api/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    // Clear the 'token' cookie. We pass the exact same settings used to set the cookie
    // to ensure the browser deletes it properly.
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
    });

    return res.status(200).json({
      status: 'success',
      message: 'Logged out successfully.'
    });

  } catch (error) {
    next(error);
  }
};
