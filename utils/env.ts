
export const getEnv = (key: string): string | undefined => {
  try {
    // @ts-expect-error - process might not be defined in browser
    if (typeof process !== 'undefined' && process && process.env) {
      // @ts-expect-error - process.env might not have the key
      return process.env[key];
    }
  } catch (e) {
    // Ignore errors in environments where process is restricted
  }
  return undefined;
};
