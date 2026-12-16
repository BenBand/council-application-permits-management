const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Application = sequelize.define('Application', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  referenceNumber: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  locationWard: {
    type: DataTypes.STRING,
  },
  locationTownship: {
    type: DataTypes.STRING,
  },
  locationStandNumber: {
    type: DataTypes.STRING,
  },
  locationGPS: {
    type: DataTypes.GEOMETRY('POINT', 4326),
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  size: {
    type: DataTypes.STRING,
  },
  purpose: {
    type: DataTypes.STRING,
  },
  startDate: {
    type: DataTypes.DATE,
  },
  periodRequested: {
    type: DataTypes.STRING,
  },
  status: {
    type: DataTypes.ENUM('submitted', 'under_review', 'inspection', 'decision_pending', 'approved', 'approved_with_conditions', 'rejected', 'expired'),
    defaultValue: 'submitted',
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = Application;