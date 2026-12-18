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

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.STRING, defaultValue: 'clerk' },
});

User.prototype.matchPassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

const Application = sequelize.define('Application', {
  referenceNumber: DataTypes.STRING,
  category: DataTypes.STRING,
  type: DataTypes.STRING,
  description: DataTypes.TEXT,
  status: { type: DataTypes.STRING, defaultValue: 'submitted' },
});

const Permit = sequelize.define('Permit', {
  permitNumber: DataTypes.STRING,
  status: { type: DataTypes.STRING, defaultValue: 'active' },
  expiryDate: DataTypes.DATEONLY,
});

User.hasMany(Application, { foreignKey: 'userId' });
Application.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Permit, { foreignKey: 'userId' });
Permit.belongsTo(User, { foreignKey: 'userId' });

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

app.use(cors());
app.use(bodyParser.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const user = await User.create({ name, email, password: hashedPassword, role: role || 'clerk' });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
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
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/applications', authenticateToken, async (req, res) => {
  try {
    const applications = await Application.findAll({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']] });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { referenceNumber, category, type, description, status } = req.body;
    const application = await Application.create({
      referenceNumber, category, type, description,
      status: status || 'submitted',
      userId: req.user.id,
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/permits', authenticateToken, async (req, res) => {
  try {
    const permits = await Permit.findAll({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']] });
    res.json(permits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/permits', authenticateToken, async (req, res) => {
  try {
    const { permitNumber, status, expiryDate } = req.body;
    const permit = await Permit.create({
      permitNumber,
      status: status || 'active',
      expiryDate,
      userId: req.user.id,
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

if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api/')) {
      res.sendFile(path.join(frontendDist, 'index.html'));
    }
  });
}

sequelize.sync().then(() => {
  console.log('Database synced');
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch(err => console.error('Database sync error:', err));
