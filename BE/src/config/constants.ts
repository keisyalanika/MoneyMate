export const PORT = process.env.PORT || 5000;
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:3000';

const providedJwtSecret = process.env.JWT_SECRET?.trim();
if (!providedJwtSecret && NODE_ENV === 'production') {
  throw new Error(
    'JWT_SECRET wajib diisi di environment production. Set variabel ini di dashboard Vercel.'
  );
}

// Fallback hanya untuk development lokal; production wajib memakai JWT_SECRET.
export const JWT_SECRET = providedJwtSecret || 'dev-only_secret_change_me';
