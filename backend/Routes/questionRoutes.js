const express = require('express');
const { requireAuth, requireRole } = require('../Middleware/authMiddleware');
const {
  listQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../Controllers/questionController');

const router = express.Router();

router.get('/', requireAuth, requireRole('admin'), listQuestions);
router.post('/', requireAuth, requireRole('admin'), createQuestion);
router.put('/:id', requireAuth, requireRole('admin'), updateQuestion);
router.delete('/:id', requireAuth, requireRole('admin'), deleteQuestion);

module.exports = router;
