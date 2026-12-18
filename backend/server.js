const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Database - use same path as models/index.js
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', 'database', 'council.db'),
  logging: false,
});

// ===== Models =====
const User = require('./models/User');
const Applicant = require('./models/Applicant');
const Application = require('./models/Application');
const Document = require('./models/Document');
const Site = require('./models/Site');
const Permit = require('./models/Permit');
const Inspection = require('./models/Inspection');
const CaseNote = require('./models/CaseNote');
const FeeSchedule = require('./models/FeeSchedule');
const Payment = require('./models/Payment');
const Stage = require('./models/Stage');
const Committee = require('./models/Committee');
const AuditLog = require('./models/AuditLog');

// ===== Associations =====

User.hasMany(Application, { foreignKey: 'createdBy' });
Application.belongsTo(User, { foreignKey: 'createdBy' });

Applicant.hasMany(Application, { foreignKey: 'applicantId' });
Application.belongsTo(Applicant, { foreignKey: 'applicantId' });

Application.hasMany(Document, { foreignKey: 'relatedId', onDelete: 'CASCADE' });
Document.belongsTo(Application, { foreignKey: 'relatedId' });

Application.hasMany(Stage, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
Stage.belongsTo(Application, { foreignKey: 'applicationId' });

Application.hasMany(Payment, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
Payment.belongsTo(Application, { foreignKey: 'applicationId' });

Site.hasMany(Application, { foreignKey: 'siteId' });
Application.belongsTo(Site, { foreignKey: 'siteId' });

Site.hasMany(Permit, { foreignKey: 'siteId', onDelete: 'CASCADE' });
Permit.belongsTo(Site, { foreignKey: 'siteId' });

Application.hasMany(Permit, { foreignKey: 'applicationId' });
Permit.belongsTo(Application, { foreignKey: 'applicationId' });

Permit.hasMany(Payment, { foreignKey: 'permitId', onDelete: 'CASCADE' });
Payment.belongsTo(Permit, { foreignKey: 'permitId' });

Site.hasMany(Inspection, { foreignKey: 'siteId', onDelete: 'CASCADE' });
Inspection.belongsTo(Site, { foreignKey: 'siteId' });

Inspection.belongsTo(User, { foreignKey: 'inspectorId', as: 'inspector' });
User.hasMany(Inspection, { foreignKey: 'inspectorId', as: 'inspections' });

Application.hasMany(CaseNote, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
CaseNote.belongsTo(Application, { foreignKey: 'applicationId' });

Committee.hasMany(Application, { foreignKey: 'committeeId' });
Application.belongsTo(Committee, { foreignKey: 'committeeId' });

AuditLog.belongsTo(User, { foreignKey: 'userId' });

// ===== Auth middleware =====

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden. Insufficient permissions.' });
    }
    next();
  };
};

// ===== Routes =====

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Council Applications Permits Management System API' });
});

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const user = await User.create({ name, email, password: hashedPassword, role });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Users
app.get('/api/users/profile', authenticateToken, (req, res) => {
  res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role });
});

// Protected routes - Applications
app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { category, type, applicantId, siteId, ...rest } = req.body;
    const application = await Application.create({
      ...rest,
      category,
      type,
      applicantId,
      ...(siteId && { siteId }),
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/applications', authenticateToken, async (req, res) => {
  try {
    const applications = await Application.findAll({
      include: [{ model: Applicant, as: 'applicant' }],
    });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Documents
app.post('/api/documents', authenticateToken, async (req, res) => {
  try {
    const document = await Document.create(req.body);
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Stages
app.post('/api/stages', authenticateToken, async (req, res) => {
  try {
    const stage = await Stage.create(req.body);
    res.status(201).json(stage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Permits (officers and admins only)
app.post('/api/permits', authenticateToken, authorizeRoles('director', 'planner'), async (req, res) => {
  try {
    const permit = await Permit.create(req.body);
    res.status(201).json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/permits/:id/status', authenticateToken, authorizeRoles('director', 'planner'), async (req, res) => {
  try {
    const permit = await Permit.update(
      { status: req.body.status },
      { where: { id: req.params.id } }
    );
    res.json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Inspections
app.post('/api/inspections', authenticateToken, async (req, res) => {
  try {
    const inspection = await Inspection.create({ ...req.body, inspectorId: req.user.id });
    res.status(201).json(inspection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Payments
app.post('/api/payments', authenticateToken, async (req, res) => {
  try {
    const payment = await Payment.create({ ...req.body, applicationId: req.body.applicationId });
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Fee schedules
app.get('/api/fees', authenticateToken, async (req, res) => {
  try {
    const fees = await FeeSchedule.findAll({ where: { isActive: true } });
    res.json(fees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Committees
app.post('/api/committees', authenticateToken, authorizeRoles('director', 'planner'), async (req, res) => {
  try {
    const committee = await Committee.create(req.body);
    res.status(201).json(committee);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes - Audit logs
app.post('/api/audit-logs', authenticateToken, authorizeRoles('auditor', 'director'), async (req, res) => {
  try {
    const auditLog = await AuditLog.create({
      userId: req.user.id,
      action: req.body.action,
      entity: req.body.entity,
      entityId: req.body.entityId,
      details: req.body.details,
      ipAddress: req.ip,
    });
    res.status(201).json(auditLog);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Applicant self-service routes
app.post('/api/applicant/register', async (req, res) => {
  try {
    const { name, email, password, role, applicantType, fullName, phoneNumber } = req.body;
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const user = await User.create({ name, email, password: hashedPassword, role });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    const applicant = await Applicant.create({ applicantType, fullName, phoneNumber, email });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role }, applicant: { id: applicant.id, applicantType: applicant.applicantType, fullName: applicant.fullName, phoneNumber: applicant.phoneNumber } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applicant/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    const applicant = await Applicant.findOne({ where: { email } });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role }, applicant: { id: applicant ? applicant.id : null, applicantType: applicant ? applicant.applicantType : null, fullName: applicant ? applicant.fullName : null, phoneNumber: applicant ? applicant.phoneNumber : null } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applicant/applications', authenticateToken, async (req, res) => {
  try {
    const { category, type, siteId, ...rest } = req.body;
    const application = await Application.create({
      ...rest,
      category,
      type,
      applicantId: req.user.id,
      createdBy: req.user.id,
      ...(siteId && { siteId }),
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/applicant/applications', authenticateToken, async (req, res) => {
  try {
    const applications = await Application.findAll({ where: { applicantId: req.user.id } });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/applicant/permits', authenticateToken, async (req, res) => {
  try {
    const permits = await Permit.findAll({ where: { applicantId: req.user.id } });
    res.json(permits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Serve built frontend in production =====

if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api/')) {
      res.sendFile(path.join(frontendDist, 'index.html'));
    }
  });
}

// ===== Start server AFTER database sync =====

sequelize.sync().then(() => {
  console.log('Database synced');
  
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Database sync error:', err);
});