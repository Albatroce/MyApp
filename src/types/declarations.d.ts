/**
 * Type declarations for third-party modules without types
 */

// react-native-config types
declare module 'react-native-config' {
  export interface NativeConfig {
    APP_ENV?: string;
    API_BASE_URL?: string;
    [key: string]: string | undefined;
  }
  const Config: NativeConfig;
  export default Config;
}
