const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
require('dotenv').config();

const usePostgres = process.env.DB_DIALECT === 'postgres' || process.env.DATABASE_URL?.includes('postgres');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', '..', 'database', 'council.db'),
  logging: false,
});

module.exports = sequelize;