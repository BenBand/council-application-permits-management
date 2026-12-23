const { DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const sequelize = require('./index');

const Applicant = sequelize.define('Applicant', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  applicantType: {
    type: DataTypes.ENUM('individual', 'agent'),
    allowNull: false,
    defaultValue: 'individual',
  },
  fullName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nrcOrPassportNumber: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  phoneNumber: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(255),
    unique: true,
    allowNull: false,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('applicant', 'clerk', 'planner', 'director'),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
  },
}, {
  tableName: 'applicants',
  freezeTableName: true,
  timestamps: false,
});

Applicant.prototype.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = Applicant;
