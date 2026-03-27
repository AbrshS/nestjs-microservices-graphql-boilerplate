export const ERRORS = {
  // Authentication & Authorization
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Forbidden - Insufficient permissions',
  INVALID_CREDENTIALS: 'Invalid credentials',
  INVALID_TOKEN: 'Invalid token',
  TOKEN_EXPIRED: 'Token has expired',
  ACCOUNT_SUSPENDED: 'Account is suspended',
  ACCOUNT_INACTIVE: 'Account is inactive',
  
  // User Errors
  USER_NOT_FOUND: 'User not found',
  EMAIL_ALREADY_EXISTS: 'User with this email already exists',
  INVALID_VERIFICATION_TOKEN: 'Invalid verification token',
  CURRENT_PASSWORD_INCORRECT: 'Current password is incorrect',
  
  // Company/Tenant Errors
  COMPANY_NOT_FOUND: 'Company not found',
  COMPANY_ALREADY_EXISTS: 'Company with this name or slug already exists',
  COMPANY_SUSPENDED: 'Company is suspended. Access denied.',
  COMPANY_INACTIVE: 'Company is inactive. Access denied.',
  NO_COMPANY_CONTEXT: 'No company context found',
  COMPANY_ACCESS_DENIED: 'Company access denied',
  INVALID_COMPANY_STATUS: 'Invalid company status',
  CROSS_COMPANY_ACCESS_DENIED: 'Cross-company access denied',
  
  // Validation Errors
  INVALID_INPUT: 'Invalid input data',
  REQUIRED_FIELD_MISSING: 'Required field is missing',
  INVALID_DATE_FORMAT: 'Invalid date format',
  INVALID_EMAIL_FORMAT: 'Invalid email format',
  
  // Rate Limiting
  TOO_MANY_REQUESTS: 'Too many requests, please try again later',
  
  // 2FA Errors
  INVALID_2FA_CODE: 'Invalid 2FA code',
  TWO_FA_REQUIRED: '2FA verification required',
} as const;
