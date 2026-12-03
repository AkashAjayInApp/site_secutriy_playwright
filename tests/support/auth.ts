import path from 'node:path';

/** Where auth.setup.ts saves the logged-in session (git-ignored). */
export const AUTH_FILE = path.join(__dirname, '../../playwright/.auth/user.json');

export const hasCredentials = !!process.env.TEST_USER_EMAIL && !!process.env.TEST_USER_PASSWORD;
