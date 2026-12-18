set NODE_ENV=development
set DATABASE_URL=sqlite://./database/council.db
set JWT_SECRET=council-app-jwt-secret-key-2026
set JWT_EXPIRE=7d
set BCRYPT_SALT_ROUNDS=10
set PORT=5000
node backend/server.js