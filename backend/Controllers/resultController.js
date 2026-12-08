const { pool } = require('../db');

async function submitExam(req, res) {
  try {
    const examId = Number(req.body.exam_id);
    const answers = req.body.answers;

    if (!Number.isInteger(examId) || examId <= 0) {
      return res.status(400).json({ message: 'Invalid exam ID.' });
    }
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ message: 'Answers are required.' });
    }

    const [questions] = await pool.execute(
      'SELECT id, correct_option, marks FROM questions WHERE exam_id = ?',
      [examId]
    );
    if (questions.length === 0) {
      return res.status(400).json({ message: 'This exam has no questions yet.' });
    }

    let score = 0;
    let totalMarks = 0;
    for (const question of questions) {
      totalMarks += Number(question.marks);
      const given = String(answers[question.id] || '').trim().toUpperCase();
      if (given && given === question.correct_option) {
        score += Number(question.marks);
      }
    }

    const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;
    let grade = 'F';
    if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B';
    else if (percentage >= 60) grade = 'C';
    else if (percentage >= 50) grade = 'D';

    const [result] = await pool.execute(
      `INSERT INTO results (user_id, exam_id, score, total_marks, percentage, grade)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.session.user.id, examId, score, totalMarks, percentage.toFixed(2), grade]
    );

    return res.status(201).json({
      message: 'Exam submitted successfully.',
      result: {
        id: result.insertId,
        exam_id: examId,
        score,
        total_marks: totalMarks,
        percentage: Number(percentage.toFixed(2)),
        grade,
      },
    });
  } catch (err) {
    console.error('Submit exam error:', err.message);
    return res.status(500).json({ message: 'Failed to submit exam.' });
  }
}

async function myResults(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.id, r.exam_id, r.score, r.total_marks, r.percentage, r.grade, r.taken_at,
              e.title AS exam_title
       FROM results r
       JOIN exams e ON r.exam_id = e.id
       WHERE r.user_id = ?
       ORDER BY r.taken_at DESC`,
      [req.session.user.id]
    );
    return res.json({ results: rows });
  } catch (err) {
    console.error('My results error:', err.message);
    return res.status(500).json({ message: 'Failed to load results.' });
  }
}

async function allResults(_req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.id, r.score, r.total_marks, r.percentage, r.grade, r.taken_at,
              u.full_name, u.email, e.title AS exam_title
       FROM results r
       JOIN users u ON r.user_id = u.id
       JOIN exams e ON r.exam_id = e.id
       ORDER BY r.taken_at DESC`
    );
    return res.json({ results: rows });
  } catch (err) {
    console.error('All results error:', err.message);
    return res.status(500).json({ message: 'Failed to load results.' });
  }
}

async function stats(_req, res) {
  try {
    const [[students]] = await pool.query("SELECT COUNT(*) AS totalStudents FROM users WHERE role = 'student'");
    const [[exams]] = await pool.query('SELECT COUNT(*) AS totalExams FROM exams');
    const [[questions]] = await pool.query('SELECT COUNT(*) AS totalQuestions FROM questions');
    const [[results]] = await pool.query('SELECT COUNT(*) AS totalResults FROM results');

    return res.json({
      totalStudents: students.totalStudents,
      totalExams: exams.totalExams,
      totalQuestions: questions.totalQuestions,
      totalResults: results.totalResults,
    });
  } catch (err) {
    console.error('Stats error:', err.message);
    return res.status(500).json({ message: 'Failed to load stats.' });
  }
}

async function deleteResult(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid result ID.' });
    }

    const [result] = await pool.execute('DELETE FROM results WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Result not found.' });
    }

    return res.json({ message: 'Result deleted.' });
  } catch (err) {
    console.error('Delete result error:', err.message);
    return res.status(500).json({ message: 'Failed to delete result.' });
  }
}

module.exports = { submitExam, myResults, allResults, stats, deleteResult };
