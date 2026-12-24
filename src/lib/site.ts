const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

export const SITE_URL = host ? `https://${host}` : "http://localhost:3000";
export const REPO_URL = "https://github.com/Aryainguz/premchand-likh-gaye";
