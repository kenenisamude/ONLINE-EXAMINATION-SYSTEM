const { pool } = require('../db');

async function listCourses(_req, res) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, description, created_at FROM courses ORDER BY created_at DESC'
    );
    return res.json({ courses: rows });
  } catch (err) {
    console.error('List courses error:', err.message);
    return res.status(500).json({ message: 'Failed to load courses.' });
  }
}

async function createCourse(req, res) {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();

    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Course name must be at least 2 characters.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO courses (name, description) VALUES (?, ?)',
      [name, description]
    );

    return res.status(201).json({ message: 'Course created successfully.', courseId: result.insertId });
  } catch (err) {
    console.error('Create course error:', err.message);
    return res.status(500).json({ message: 'Failed to create course.' });
  }
}

async function updateCourse(req, res) {
  try {
    const id = Number(req.params.id);
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid course ID.' });
    }
    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Course name must be at least 2 characters.' });
    }

    const [result] = await pool.execute(
      'UPDATE courses SET name = ?, description = ? WHERE id = ?',
      [name, description, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    return res.json({ message: 'Course updated successfully.' });
  } catch (err) {
    console.error('Update course error:', err.message);
    return res.status(500).json({ message: 'Failed to update course.' });
  }
}

async function deleteCourse(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid course ID.' });
    }

    const [result] = await pool.execute('DELETE FROM courses WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    return res.json({ message: 'Course deleted successfully.' });
  } catch (err) {
    console.error('Delete course error:', err.message);
    return res.status(500).json({ message: 'Failed to delete course.' });
  }
}

module.exports = { listCourses, createCourse, updateCourse, deleteCourse };
