import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authService } from '../services/auth.js';
import { authMiddleware } from '../middleware/auth.js';
import { asyncHandler, ValidationError } from '../middleware/error-handler.js';

export const authRoutes = Router();

// Validation middleware
const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 }).withMessage('Password is required'),
];

const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').optional().isLength({ min: 1, max: 50 }),
  body('lastName').optional().isLength({ min: 1, max: 50 }),
];

const changePasswordValidation = [
  body('currentPassword').isLength({ min: 1 }).withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
];

const resetPasswordRequestValidation = [
  body('email').isEmail().normalizeEmail(),
];

const resetPasswordValidation = [
  body('token').isLength({ min: 1 }).withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const refreshTokenValidation = [
  body('refreshToken').isLength({ min: 1 }).withMessage('Refresh token is required'),
];

// Helper function to check validation results
function checkValidationResult(req: Request) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(`Validation failed: ${errors.array().map(e => e.msg).join(', ')}`);
  }
}

// POST /api/auth/register
authRoutes.post('/register', registerValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { email, password, firstName, lastName } = req.body;
  
  const user = await authService.register({
    email,
    password,
    firstName,
    lastName,
  });

  res.status(201).json({
    message: 'User registered successfully',
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
  });
}));

// POST /api/auth/login
authRoutes.post('/login', loginValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { email, password } = req.body;
  
  const { user, tokens } = await authService.login({ email, password });

  res.json({
    message: 'Login successful',
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      settings: user.settings,
    },
    tokens,
  });
}));

// POST /api/auth/refresh
authRoutes.post('/refresh', refreshTokenValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { refreshToken } = req.body;
  
  const tokens = await authService.refreshAccessToken(refreshToken);

  res.json({
    message: 'Token refreshed successfully',
    tokens,
  });
}));

// POST /api/auth/logout
authRoutes.post('/logout', authMiddleware, asyncHandler(async (req: Request, res: Response) => {
  if (req.sessionId) {
    await authService.logout(req.sessionId);
  }

  res.json({
    message: 'Logout successful',
  });
}));

// POST /api/auth/logout-all
authRoutes.post('/logout-all', authMiddleware, asyncHandler(async (req: Request, res: Response) => {
  await authService.logoutAllSessions(req.user.id);

  res.json({
    message: 'All sessions logged out successfully',
  });
}));

// POST /api/auth/change-password
authRoutes.post('/change-password', authMiddleware, changePasswordValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { currentPassword, newPassword } = req.body;
  
  await authService.changePassword(req.user.id, currentPassword, newPassword);

  res.json({
    message: 'Password changed successfully',
  });
}));

// POST /api/auth/verify-email
authRoutes.post('/verify-email', asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.body;
  
  if (!token) {
    throw new ValidationError('Verification token is required');
  }

  await authService.verifyEmail(token);

  res.json({
    message: 'Email verified successfully',
  });
}));

// POST /api/auth/request-password-reset
authRoutes.post('/request-password-reset', resetPasswordRequestValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { email } = req.body;
  
  await authService.requestPasswordReset(email);

  res.json({
    message: 'If the email exists, a password reset link has been sent',
  });
}));

// POST /api/auth/reset-password
authRoutes.post('/reset-password', resetPasswordValidation, asyncHandler(async (req: Request, res: Response) => {
  checkValidationResult(req);

  const { token, password } = req.body;
  
  await authService.resetPassword(token, password);

  res.json({
    message: 'Password reset successfully',
  });
}));

// GET /api/auth/me
authRoutes.get('/me', authMiddleware, asyncHandler(async (req: Request, res: Response) => {
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role,
      isEmailVerified: req.user.isEmailVerified,
      settings: req.user.settings,
      createdAt: req.user.createdAt,
      updatedAt: req.user.updatedAt,
    },
  });
}));

// GET /api/auth/health
authRoutes.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'OK',
    service: 'auth',
    timestamp: new Date().toISOString(),
  });
});