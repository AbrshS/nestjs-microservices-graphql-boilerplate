import appConfig from './app.config';
import databaseConfig from './database.config';
import jwtConfig, { jwtRefreshConfig } from './jwt.config';
import redisConfig from './redis.config';
import emailConfig from './email.config';

export default [appConfig, databaseConfig, jwtConfig, jwtRefreshConfig, redisConfig, emailConfig];