@echo off
cd "C:\Users\Tyro\Desktop\council-applications-permits-management System"
set NODE_ENV=development
set DATABASE_URL=sqlite://./database/council.db
set JWT_SECRET=council-app-jwt-secret-key-2026
set JWT_EXPIRE=7d
set BCRYPT_SALT_ROUNDS=10
node backend/server.js