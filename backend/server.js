const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { sequelize } = require('./models');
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

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(bodyParser.json());
bodyParser.urlencoded({ extended: true });

// Sync database
sequelize.sync().then(() => {
  console.log('Database connected and synced');
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Council Applications Permits Management System API' });
});

// User routes
app.post('/api/users/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Applicant routes
app.post('/api/applicants', async (req, res) => {
  try {
    const applicant = await Applicant.create(req.body);
    res.status(201).json(applicant);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Application routes
app.post('/api/applications', async (req, res) => {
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

app.get('/api/applications', async (req, res) => {
  try {
    const applications = await Application.findAll({
      include: [
        { model: Applicant, as: 'applicant' },
        { model: Site, as: 'site' },
        { model: Stage, as: 'stages' },
      ],
    });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Document routes
app.post('/api/documents', async (req, res) => {
  try {
    const document = await Document.create(req.body);
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stage routes
app.post('/api/stages', async (req, res) => {
  try {
    const stage = await Stage.create(req.body);
    res.status(201).json(stage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Permit routes
app.post('/api/permits', async (req, res) => {
  try {
    const permit = await Permit.create(req.body);
    res.status(201).json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Inspection routes
app.post('/api/inspections', async (req, res) => {
  try {
    const inspection = await Inspection.create(req.body);
    res.status(201).json(inspection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Payment routes
app.post('/api/payments', async (req, res) => {
  try {
    const payment = await Payment.create(req.body);
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Fee schedule routes
app.get('/api/fees', async (req, res) => {
  try {
    const fees = await FeeSchedule.findAll({ where: { isActive: true } });
    res.json(fees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Committee routes
app.post('/api/committees', async (req, res) => {
  try {
    const committee = await Committee.create(req.body);
    res.status(201).json(committee);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Audit log routes
app.post('/api/audit-logs', async (req, res) => {
  try {
    const auditLog = await AuditLog.create(req.body);
    res.status(201).json(auditLog);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});