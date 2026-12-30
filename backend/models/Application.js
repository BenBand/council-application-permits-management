const { DataTypes } = require('sequelize');
const sequelize = require('./index');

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
  permitType: {
    type: DataTypes.ENUM('Building Permit', 'Trading Licence', 'Land Allocation'),
    allowNull: false,
  },
  category: {
    type: DataTypes.STRING,
  },
  plotNumber: {
    type: DataTypes.STRING,
  },
  ward: {
    type: DataTypes.STRING,
  },
  township: {
    type: DataTypes.STRING,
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
  status: {
    type: DataTypes.ENUM('submitted', 'clerk_review', 'planning_review', 'under_review', 'site_inspection', 'committee', 'director_decision', 'approved', 'rejected'),
    defaultValue: 'submitted',
  },
  stage: {
    type: DataTypes.ENUM('clerk_review', 'planning_review', 'site_inspection', 'committee', 'director_decision', 'completed'),
    defaultValue: 'clerk_review',
  },
  isPaid: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  paymentStatus: {
    type: DataTypes.ENUM('paid', 'not_paid'),
    defaultValue: 'paid',
  },
  createdBy: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  clerkId: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  plannerId: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  directorId: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  siteId: {
    type: DataTypes.UUID,
    references: { model: 'sites', key: 'id' },
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  freezeTableName: true,
  tableName: 'applications',
  timestamps: false,
});

module.exports = Application;