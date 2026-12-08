const path = require('path');
const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { testConnection } = require('./db');
const authRoutes = require('./Routes/authRoutes');
const courseRoutes = require('./Routes/courseRoutes');
const examRoutes = require('./Routes/examRoutes');
const questionRoutes = require('./Routes/questionRoutes');
const resultRoutes = require('./Routes/resultRoutes');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'connect.sid',
    secret: process.env.SESSION_SECRET || 'change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 6,
    },
  })
);

const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/results', resultRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/', (_req, res) => res.sendFile(path.join(frontendDir, 'index.html')));
app.get('/login', (_req, res) => res.sendFile(path.join(frontendDir, 'login.html')));
app.get('/register', (_req, res) => res.sendFile(path.join(frontendDir, 'register.html')));
app.get('/dashboard', (_req, res) => res.sendFile(path.join(frontendDir, 'dashboard.html')));
app.get('/admin', (_req, res) => res.sendFile(path.join(frontendDir, 'admin.html')));
app.get('/exam', (_req, res) => res.sendFile(path.join(frontendDir, 'exam.html')));

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

async function start() {
  try {
    await testConnection();
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server. Check your .env database settings.');
    console.error('Error:', err.message);
    process.exit(1);
  }
}

start();
