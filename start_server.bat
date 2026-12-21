set NODE_ENV=development
set DATABASE_URL=postgresql://neondb_owner:npg_Nd5HA3PEUBVn@ep-withered-hill-bemjhq07-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
set JWT_SECRET=council-app-jwt-secret-key-2026
set JWT_EXPIRE=7d
set BCRYPT_SALT_ROUNDS=10
set PORT=5000
node backend/server.js