const express = require('express');
const { requireAuth, requireRole } = require('../Middleware/authMiddleware');
const {
  submitExam,
  myResults,
  allResults,
  stats,
  deleteResult,
} = require('../Controllers/resultController');

const router = express.Router();

router.post('/submit', requireAuth, requireRole('student'), submitExam);
router.get('/mine', requireAuth, requireRole('student'), myResults);
router.get('/', requireAuth, requireRole('admin'), allResults);
router.get('/summary/stats', requireAuth, requireRole('admin'), stats);
router.delete('/:id', requireAuth, requireRole('admin'), deleteResult);

module.exports = router;
