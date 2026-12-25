const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

export const SITE_URL = host ? `https://${host}` : "http://localhost:3000";
export const REPO_URL = "https://github.com/Aryainguz/premchand-likh-gaye";

export const SITE_NAME = "Premchand already wrote it";
export const SITE_NAME_HINDI = "प्रेमचंद पहले ही लिख गए";
export const AUTHOR = {
  name: "Aryainguz",
  url: "https://github.com/Aryainguz",
  x: "@inguzdev",
};
