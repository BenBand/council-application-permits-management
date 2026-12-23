const { DataTypes } = require('sequelize');
const sequelize = require('./index');

const ClerkChecklist = sequelize.define('ClerkChecklist', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  applicationId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  nrcAttached: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  titleDeedAttached: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  sitePlanAttached: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  pacraAttached: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  applicantDetailsVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  documentsComplete: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  clerkNotes: {
    type: DataTypes.TEXT,
  },
  clerkId: {
    type: DataTypes.UUID,
  },
  reviewedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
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
  tableName: 'clerk_checklists',
});

module.exports = ClerkChecklist;
