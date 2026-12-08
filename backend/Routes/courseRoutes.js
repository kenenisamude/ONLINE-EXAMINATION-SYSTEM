const express = require('express');
const { requireAuth, requireRole } = require('../Middleware/authMiddleware');
const {
  listCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} = require('../Controllers/courseController');

const router = express.Router();

router.get('/', requireAuth, listCourses);
router.post('/', requireAuth, requireRole('admin'), createCourse);
router.put('/:id', requireAuth, requireRole('admin'), updateCourse);
router.delete('/:id', requireAuth, requireRole('admin'), deleteCourse);

module.exports = router;
