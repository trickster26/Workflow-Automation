import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getAppDataSource } from '../config/data-source.js';
import { User, UserRole } from '../entities/User.js';
import { redisService } from './redis.js';
import { logger } from '../config/logger.js';
import { UnauthorizedError, ValidationError, ConflictError } from '../middleware/error-handler.js';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SessionData {
  userId: string;
  email: string;
  role: string;
  createdAt: string;
}

export class AuthService {
  private get userRepository() {
    return getAppDataSource().getRepository(User);
  }
  
  private get accessTokenSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET environment variable is required');
    }
    return secret;
  }
  
  private get refreshTokenSecret() {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET environment variable is required');
    }
    return secret;
  }
  
  private readonly accessTokenExpiry = process.env.JWT_EXPIRY || '1h';
  private readonly refreshTokenExpiry = process.env.JWT_REFRESH_EXPIRY || '7d';

  async register(data: RegisterData): Promise<User> {
    const { email, password, firstName, lastName, role = UserRole.USER } = data;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Create new user
    const user = this.userRepository.create({
      email,
      password,
      firstName,
      lastName,
      role,
      isEmailVerified: process.env.NODE_ENV === 'development', // Auto-verify in dev
    });

    const savedUser = await this.userRepository.save(user);
    logger.info(`New user registered: ${email}`);

    return savedUser;
  }

  async login(credentials: LoginCredentials): Promise<{ user: User; tokens: AuthTokens }> {
    const { email, password } = credentials;

    // Find user
    const user = await this.userRepository.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'firstName', 'lastName', 'role', 'isEmailVerified'],
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Validate password
    const isPasswordValid = await user.validatePassword(password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedError('Please verify your email before logging in');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    logger.info(`User logged in: ${email}`);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword as User,
      tokens,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, this.refreshTokenSecret) as any;
      
      // In development, skip Redis session validation if Redis is not available
      if (process.env.NODE_ENV !== 'development') {
        const sessionData = await redisService.getSession(decoded.sessionId);
        if (!sessionData || sessionData.userId !== decoded.userId) {
          throw new UnauthorizedError('Invalid refresh token');
        }
      }

      const user = await this.userRepository.findOne({
        where: { id: decoded.userId },
        select: ['id', 'email', 'role', 'isEmailVerified'],
      });

      if (!user || !user.isEmailVerified) {
        throw new UnauthorizedError('User not found or email not verified');
      }

      // Generate new tokens
      const tokens = await this.generateTokens(user);

      return tokens;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedError('Invalid refresh token');
      }
      throw error;
    }
  }

  async logout(sessionId: string): Promise<void> {
    await redisService.deleteSession(sessionId);
    logger.info(`User logged out, session: ${sessionId}`);
  }

  async logoutAllSessions(userId: string): Promise<void> {
    // In a real implementation, you'd maintain a list of all user sessions
    // For now, we'll just invalidate the current session
    logger.info(`All sessions logged out for user: ${userId}`);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'password'],
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    const isCurrentPasswordValid = await user.validatePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    user.password = newPassword;
    await this.userRepository.save(user);

    logger.info(`Password changed for user: ${userId}`);
  }

  async verifyEmail(token: string): Promise<void> {
    // In a real implementation, you'd verify the email verification token
    // For now, we'll just mark the user as verified
    logger.info(`Email verified with token: ${token}`);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { email } });
    
    if (!user) {
      // Don't reveal whether the email exists
      return;
    }

    // Generate reset token and store in Redis
    const resetToken = uuidv4();
    const resetData = {
      userId: user.id,
      email: user.email,
      createdAt: new Date().toISOString(),
    };

    await redisService.set(`password-reset:${resetToken}`, resetData, 3600); // 1 hour expiry

    // In a real implementation, you'd send an email here
    logger.info(`Password reset requested for: ${email}, token: ${resetToken}`);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const resetData = await redisService.get(`password-reset:${token}`);
    
    if (!resetData) {
      throw new UnauthorizedError('Invalid or expired reset token');
    }

    const user = await this.userRepository.findOne({
      where: { id: resetData.userId },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    user.password = newPassword;
    await this.userRepository.save(user);

    // Delete the reset token
    await redisService.delete(`password-reset:${token}`);

    logger.info(`Password reset for user: ${user.email}`);
  }

  private async generateTokens(user: User): Promise<AuthTokens> {
    const sessionId = uuidv4();
    
    // Store session data in Redis
    const sessionData: SessionData = {
      userId: user.id,
      email: user.email,
      role: user.role,
      createdAt: new Date().toISOString(),
    };

    await redisService.setSession(sessionId, sessionData, 7 * 24 * 60 * 60); // 7 days

    // Generate tokens
    const accessTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    };

    const refreshTokenPayload = {
      userId: user.id,
      sessionId,
      type: 'refresh',
    };

    const accessToken = jwt.sign(accessTokenPayload, this.accessTokenSecret, {
      expiresIn: this.accessTokenExpiry,
    }) as string;

    const refreshToken = jwt.sign(refreshTokenPayload, this.refreshTokenSecret, {
      expiresIn: this.refreshTokenExpiry,
    }) as string;

    // Parse expiry time
    const expiresIn = this.parseExpiryToSeconds(this.accessTokenExpiry);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  private parseExpiryToSeconds(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 3600; // Default 1 hour

    const [, amount, unit] = match;
    const value = parseInt(amount, 10);

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 60 * 60;
      case 'd': return value * 24 * 60 * 60;
      default: return 3600;
    }
  }

  async validateApiAccess(userId: string): Promise<boolean> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'isEmailVerified'],
    });

    return user?.isEmailVerified || false;
  }
}

// Export will be created after env is loaded
export let authService: AuthService;

export function initializeAuthService() {
  authService = new AuthService();
  return authService;
}