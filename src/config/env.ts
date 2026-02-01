import Config from 'react-native-config';

export const ENV = {
  appEnv: Config.APP_ENV || 'development',
  apiBaseUrl: Config.API_BASE_URL || 'https://dev.api.example.com',
};

export default ENV;
