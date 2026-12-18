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

// Initialize Sequelize - use postgres if DATABASE_URL provided, otherwise sqlite
const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, 'database', 'council.db'),
      logging: false,
    });

// Import all models from backend/models/ - each creates its own sequelize instance
const User = require('./models/User');
const Application = require('./models/Application');
const Permit = require('./models/Permit');
const Applicant = require('./models/Applicant');
const Document = require('./models/Document');
const FeeSchedule = require('./models/FeeSchedule');
const Inspection = require('./models/Inspection');
const Payment = require('./models/Payment');
const Site = require('./models/Site');
const Stage = require('./models/Stage');
const CaseNote = require('./models/CaseNote');
const AuditLog = require('./models/AuditLog');
const Committee = require('./models/Committee');

// Setup model associations
// User has many Applications and many Permits
User.hasMany(Application, { foreignKey: 'userId' });
Application.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Permit, { foreignKey: 'userId' });
Permit.belongsTo(User, { foreignKey: 'userId' });

// Application belongs to one Applicant (optional - applicantId on applications)
Application.belongsTo(Applicant, { foreignKey: 'applicantId' });
Applicant.hasMany(Application, { foreignKey: 'applicantId' });

// Application has many Documents (through relatedTo/relatedId)
Application.hasMany(Document, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'application' }
});
Document.belongsTo(Application, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'application' }
});

// Permit has many Documents
Permit.hasMany(Document, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'permit' }
});
Document.belongsTo(Permit, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'permit' }
});

// Site has many Applications
Site.hasMany(Application, { foreignKey: 'siteId' });
Application.belongsTo(Site, { foreignKey: 'siteId' });

// Permit belongs to Site and Applicant
Permit.belongsTo(Site, { foreignKey: 'siteId' });
Site.hasMany(Permit, { foreignKey: 'siteId' });

// Inspection belongs to Site and User (inspector)
Inspection.belongsTo(Site, { foreignKey: 'siteId' });
Site.hasMany(Inspection, { foreignKey: 'siteId' });
Inspection.belongsTo(User, { foreignKey: 'inspectorId' });
User.hasMany(Inspection, { foreignKey: 'inspectorId' });

// Payment belongs to Application and optionally Permit
Payment.belongsTo(Application, { foreignKey: 'applicationId' });
Application.hasMany(Payment, { foreignKey: 'applicationId' });
Payment.belongsTo(Permit, { foreignKey: 'permitId' });
Permit.hasMany(Payment, { foreignKey: 'permitId' });

// Stage belongs to Application
Application.hasMany(Stage, { foreignKey: 'applicationId' });
Stage.belongsTo(Application, { foreignKey: 'applicationId' });

// CaseNote belongs to Application and User
CaseNote.belongsTo(Application, { foreignKey: 'applicationId' });
Application.hasMany(CaseNote, { foreignKey: 'applicationId' });
CaseNote.belongsTo(User, { foreignKey: 'userId' });

// Committee has many? (no direct FK in schema, but we can set up for completeness)

// Sync database
sequelize.sync().then(() => {
  console.log('Database synced successfully');
}).catch(err => {
  console.error('Database sync error:', err);
});

// ===== API ROUTES =====

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- Authentication Routes ---

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const user = await User.create({ name, email, password: hashedPassword, role: role || 'clerk' });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    // Handle duplicate email
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'Email already registered' });
    }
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
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Middleware for auth
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
};

// --- Applicant Routes ---

app.get('/api/applicants', authenticateToken, async (req, res) => {
  try {
    const applicants = await Applicant.findAll({ where: { userId: req.user.id }, order: [['dateCreated', 'DESC']] });
    res.json(applicants);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applicants', authenticateToken, async (req, res) => {
  try {
    const { applicantType, fullName, NRCOrPassportNumber, dateOfBirth, gender, phoneNumber, email, postalAddress, physicalAddress } = req.body;
    const applicant = await Applicant.create({
      applicantType, fullName, NRCOrPassportNumber, dateOfBirth, gender, phoneNumber, email,
      postalAddress, physicalAddress, userId: req.user.id
    });
    res.status(201).json(applicant);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Application Routes ---

app.get('/api/applications', authenticateToken, async (req, res) => {
  try {
    const applications = await Application.findAll({
      where: { userId: req.user.id },
      include: [{ model: Applicant, as: 'applicant' }, { model: Site, as: 'site' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { referenceNumber, category, type, description, status, siteId, applicantId } = req.body;
    const application = await Application.create({
      referenceNumber, category, type, description, status: status || 'submitted',
      userId: req.user.id, siteId, applicantId
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get application by reference number (public, no auth)
app.get('/api/applications/reference/:referenceNumber', async (req, res) => {
  try {
    const application = await Application.findOne({ where: { referenceNumber: req.params.referenceNumber } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    res.json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Permit Routes ---

app.get('/api/permits', authenticateToken, async (req, res) => {
  try {
    const permits = await Permit.findAll({
      where: { userId: req.user.id },
      include: [{ model: Application, as: 'application' }, { model: Site, as: 'site' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(permits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/permits', authenticateToken, async (req, res) => {
  try {
    const { permitNumber, status, expiryDate, siteId, applicantId, applicationId, type, category } = req.body;
    const permit = await Permit.create({
      permitNumber, status: status || 'active', expiryDate, userId: req.user.id, siteId, applicantId, applicationId, type, category
    });
    res.status(201).json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/permits/:id/status', authenticateToken, async (req, res) => {
  try {
    await Permit.update({ status: req.body.status }, { where: { id: req.params.id, userId: req.user.id } });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get permit by permit number (public, no auth)
app.get('/api/permits/number/:permitNumber', async (req, res) => {
  try {
    const permit = await Permit.findOne({ where: { permitNumber: req.params.permitNumber } });
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    res.json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Document Routes ---

app.get('/api/documents', authenticateToken, async (req, res) => {
  try {
    const documents = await Document.findAll({ where: { userId: req.user.id } });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/documents', authenticateToken, async (req, res) => {
  try {
    const { name, originalName, type, url, relatedTo, relatedId } = req.body;
    const document = await Document.create({ name, originalName, type, url, relatedTo, relatedId, userId: req.user.id });
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Fee Schedule Routes ---

app.get('/api/fee-schedules', authenticateToken, async (req, res) => {
  try {
    const feeSchedules = await FeeSchedule.findAll({ where: { isActive: true } });
    res.json(feeSchedules);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/fee-schedules', authenticateToken, async (req, res) => {
  try {
    const { applicationType, category, feeAmount, currency, description } = req.body;
    const feeSchedule = await FeeSchedule.create({ applicationType, category, feeAmount, currency, description, isActive: true });
    res.status(201).json(feeSchedule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Payment Routes ---

app.get('/api/payments', authenticateToken, async (req, res) => {
  try {
    const payments = await Payment.findAll({ where: { userId: req.user.id } });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/payments', authenticateToken, async (req, res) => {
  try {
    const { applicationId, permitId, amount, paymentMethod, receiptNumber } = req.body;
    const payment = await Payment.create({
      applicationId, permitId, amount, paymentMethod, receiptNumber, status: 'pending'
    });
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Site Routes ---

app.get('/api/sites', authenticateToken, async (req, res) => {
  try {
    const sites = await Site.findAll({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']] });
    res.json(sites);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/sites', authenticateToken, async (req, res) => {
  try {
    const { name, type, locationGPS, boundaryGeojson, description, ward, township } = req.body;
    const site = await Site.create({ name, type, locationGPS, boundaryGeojson, description, ward, township, userId: req.user.id });
    res.status(201).json(site);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Inspection Routes ---

app.get('/api/inspections', authenticateToken, async (req, res) => {
  try {
    const inspections = await Inspection.findAll({ where: { siteId: req.params.siteId } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/inspections', authenticateToken, async (req, res) => {
  try {
    const { siteId, inspectorId, inspectionDate, gpsCoordinates, photographs, boundarySketch, findings, recommendation, conditions, validityPeriod } = req.body;
    const inspection = await Inspection.create({
      siteId, inspectorId: req.user.id, inspectionDate, gpsCoordinates, photographs: photographs || [], boundarySketch, findings, recommendation, conditions, validityPeriod, status: 'planned'
    });
    res.status(201).json(inspection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/inspections/:id/status', authenticateToken, async (req, res) => {
  try {
    await Inspection.update({ status: req.body.status }, { where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Stage Routes ---

app.get('/api/stages', authenticateToken, async (req, res) => {
  try {
    const stages = await Stage.findAll({ where: { applicationId: req.params.applicationId } });
    res.json(stages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/stages', authenticateToken, async (req, res) => {
  try {
    const { applicationId, name, description, targetDays } = req.body;
    const stage = await Stage.create({ applicationId, name, description, targetDays, status: 'pending' });
    res.status(201).json(stage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Case Note Routes ---

app.get('/api/case-notes', authenticateToken, async (req, res) => {
  try {
    const caseNotes = await CaseNote.findAll({ where: { applicationId: req.params.applicationId } });
    res.json(caseNotes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/case-notes', authenticateToken, async (req, res) => {
  try {
    const { applicationId, note } = req.body;
    const caseNote = await CaseNote.create({ applicationId, userId: req.user.id, note });
    res.status(201).json(caseNote);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Committee Routes ---

app.get('/api/committees', authenticateToken, async (req, res) => {
  try {
    const committees = await Committee.findAll({ order: [['createdAt', 'DESC']] });
    res.json(committees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/committees', authenticateToken, async (req, res) => {
  try {
    const { name, type, quorumRequired, meetingDate, agenda } = req.body;
    const committee = await Committee.create({ name, type, quorumRequired, meetingDate, agenda, status: 'scheduled' });
    res.status(201).json(committee);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Audit Log Routes (admin only conceptually) ---

app.post('/api/audit-logs', authenticateToken, async (req, res) => {
  try {
    const { action, entity, entityId, details, ipAddress } = req.body;
    const auditLog = await AuditLog.create({ userId: req.user.id, action, entity, entityId, details, ipAddress });
    res.status(201).json(auditLog);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api/')) {
      res.sendFile(path.join(frontendDist, 'index.html'));
    }
  });
}

console.log(`Server initialized with full model support`);

module.exports = app;