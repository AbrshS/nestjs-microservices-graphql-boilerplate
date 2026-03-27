export const AUTH_CONSTANTS = {
  JWT: {
    DEFAULT_SECRET: 'po9i8uytr432wsdfgbvcxz6efhg304y89wefvhioaw34567u10qowiskjdhfg6ythjdk',
    DEFAULT_REFRESH_SECRET: '6tyfhdnmsl2-wpldmfng5irkd03eoifjnh85urfjfhgfdjtyur76utfvbgfn48ruhf',
    DEFAULT_EXPIRES_IN: '1h',
    DEFAULT_REFRESH_EXPIRES_IN: '7d',
  },

  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    SALT_ROUNDS: 12,
  },

  USER: {
    NAME_MIN_LENGTH: 2,
    NAME_MAX_LENGTH: 50,
    PHONE_MAX_LENGTH: 20,
    DEPARTMENT_MAX_LENGTH: 100,
    POSITION_MAX_LENGTH: 100,
  },

  RATE_LIMIT: {
    AUTH_WINDOW_MS: 15 * 60 * 1000,
    AUTH_MAX_REQUESTS: 5,
    GENERAL_WINDOW_MS: 15 * 60 * 1000,
    GENERAL_MAX_REQUESTS: 100,
  },

  SESSION: {
    MAX_CONCURRENT_SESSIONS: 3,
    CLEANUP_INTERVAL_MS: 60 * 60 * 1000,
  },

  TWO_FA: {
    SECRET_LENGTH: 32,
    TOKEN_WINDOW: 1,
    BACKUP_CODES_COUNT: 10,
    BACKUP_CODE_LENGTH: 8,
  },

  CACHE_KEYS: {
    BLACKLISTED_TOKEN: 'blacklist:token:',
    USER_SESSION: 'session:user:',
    RATE_LIMIT: 'rate_limit:',
    TWO_FA_SECRET: '2fa:secret:',
    BACKUP_CODES: '2fa:backup:',
  },
} as const;

export const { JWT, PASSWORD, USER, RATE_LIMIT, SESSION, TWO_FA, CACHE_KEYS } = AUTH_CONSTANTS;

export { ERRORS, SUCCESS } from '@app/shared/constants';