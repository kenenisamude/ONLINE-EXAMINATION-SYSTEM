const { pool } = require('../db');

async function listExams(_req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT e.id, e.title, e.description, e.duration_minutes, e.created_at,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
       FROM exams e
       ORDER BY e.created_at DESC`
    );
    return res.json({ exams: rows });
  } catch (err) {
    console.error('List exams error:', err.message);
    return res.status(500).json({ message: 'Failed to load exams.' });
  }
}

async function getExam(req, res) {
  try {
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId) || examId <= 0) {
      return res.status(400).json({ message: 'Invalid exam ID.' });
    }

    const [exams] = await pool.execute(
      'SELECT id, title, description, duration_minutes FROM exams WHERE id = ? LIMIT 1',
      [examId]
    );
    if (exams.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    const isAdmin = req.session.user && req.session.user.role === 'admin';
    const questionSql = isAdmin
      ? `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_option, marks
         FROM questions WHERE exam_id = ? ORDER BY id ASC`
      : `SELECT id, question_text, option_a, option_b, option_c, option_d, marks
         FROM questions WHERE exam_id = ? ORDER BY id ASC`;

    const [questions] = await pool.execute(questionSql, [examId]);
    return res.json({ exam: exams[0], questions });
  } catch (err) {
    console.error('Get exam error:', err.message);
    return res.status(500).json({ message: 'Failed to load exam.' });
  }
}

async function createExam(req, res) {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const duration = Number(req.body.duration_minutes);

    if (!title || title.length < 3) {
      return res.status(400).json({ message: 'Title must be at least 3 characters.' });
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
      return res.status(400).json({ message: 'Duration must be a number between 1 and 300 minutes.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO exams (title, description, duration_minutes, created_by) VALUES (?, ?, ?, ?)',
      [title, description, duration, req.session.user.id]
    );

    return res.status(201).json({ message: 'Exam created successfully.', examId: result.insertId });
  } catch (err) {
    console.error('Create exam error:', err.message);
    return res.status(500).json({ message: 'Failed to create exam.' });
  }
}

async function updateExam(req, res) {
  try {
    const examId = Number(req.params.id);
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const duration = Number(req.body.duration_minutes);

    if (!Number.isInteger(examId) || examId <= 0) {
      return res.status(400).json({ message: 'Invalid exam ID.' });
    }
    if (!title || title.length < 3) {
      return res.status(400).json({ message: 'Title must be at least 3 characters.' });
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
      return res.status(400).json({ message: 'Duration must be a number between 1 and 300 minutes.' });
    }

    const [result] = await pool.execute(
      'UPDATE exams SET title = ?, description = ?, duration_minutes = ? WHERE id = ?',
      [title, description, duration, examId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    return res.json({ message: 'Exam updated successfully.' });
  } catch (err) {
    console.error('Update exam error:', err.message);
    return res.status(500).json({ message: 'Failed to update exam.' });
  }
}

async function deleteExam(req, res) {
  try {
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId) || examId <= 0) {
      return res.status(400).json({ message: 'Invalid exam ID.' });
    }

    const [result] = await pool.execute('DELETE FROM exams WHERE id = ?', [examId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    return res.json({ message: 'Exam deleted successfully.' });
  } catch (err) {
    console.error('Delete exam error:', err.message);
    return res.status(500).json({ message: 'Failed to delete exam.' });
  }
}

module.exports = { listExams, getExam, createExam, updateExam, deleteExam };
