const express = require('express');
const { requireAuth, requireRole } = require('../Middleware/authMiddleware');
const {
  listExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
} = require('../Controllers/examController');

const router = express.Router();

router.get('/', requireAuth, listExams);
router.get('/:id', requireAuth, getExam);
router.post('/', requireAuth, requireRole('admin'), createExam);
router.put('/:id', requireAuth, requireRole('admin'), updateExam);
router.delete('/:id', requireAuth, requireRole('admin'), deleteExam);

module.exports = router;
