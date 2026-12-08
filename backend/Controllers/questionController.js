const { pool } = require('../db');

const VALID_OPTIONS = ['A', 'B', 'C', 'D'];

function validateQuestion(payload) {
  const examId = Number(payload.exam_id);
  const questionText = String(payload.question_text || '').trim();
  const optionA = String(payload.option_a || '').trim();
  const optionB = String(payload.option_b || '').trim();
  const optionC = String(payload.option_c || '').trim();
  const optionD = String(payload.option_d || '').trim();
  const correctOption = String(payload.correct_option || '').trim().toUpperCase();
  const marks = Number(payload.marks ?? 1);

  if (!Number.isInteger(examId) || examId <= 0) return { error: 'A valid exam must be selected.' };
  if (questionText.length < 5) return { error: 'Question text must be at least 5 characters.' };
  if (!optionA || !optionB || !optionC || !optionD) return { error: 'All four options are required.' };
  if (!VALID_OPTIONS.includes(correctOption)) return { error: 'Correct option must be A, B, C, or D.' };
  if (!Number.isInteger(marks) || marks < 1 || marks > 100) return { error: 'Marks must be a number between 1 and 100.' };

  const options = [optionA.toLowerCase(), optionB.toLowerCase(), optionC.toLowerCase(), optionD.toLowerCase()];
  if (new Set(options).size !== options.length) return { error: 'Options must be different from each other.' };

  return {
    value: { examId, questionText, optionA, optionB, optionC, optionD, correctOption, marks },
  };
}

async function listQuestions(req, res) {
  try {
    const examId = Number(req.query.exam_id);
    let sql = `SELECT q.id, q.exam_id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
                      q.correct_option, q.marks, e.title AS exam_title
               FROM questions q
               JOIN exams e ON q.exam_id = e.id`;
    const params = [];

    if (Number.isInteger(examId) && examId > 0) {
      sql += ' WHERE q.exam_id = ?';
      params.push(examId);
    }
    sql += ' ORDER BY q.exam_id DESC, q.id ASC';

    const [rows] = await pool.execute(sql, params);
    return res.json({ questions: rows });
  } catch (err) {
    console.error('List questions error:', err.message);
    return res.status(500).json({ message: 'Failed to load questions.' });
  }
}

async function createQuestion(req, res) {
  try {
    const { error, value } = validateQuestion(req.body);
    if (error) return res.status(400).json({ message: error });

    const [exam] = await pool.execute('SELECT id FROM exams WHERE id = ? LIMIT 1', [value.examId]);
    if (exam.length === 0) {
      return res.status(404).json({ message: 'Selected exam does not exist.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [value.examId, value.questionText, value.optionA, value.optionB, value.optionC, value.optionD, value.correctOption, value.marks]
    );

    return res.status(201).json({ message: 'Question added successfully.', questionId: result.insertId });
  } catch (err) {
    console.error('Create question error:', err.message);
    return res.status(500).json({ message: 'Failed to add question.' });
  }
}

async function updateQuestion(req, res) {
  try {
    const questionId = Number(req.params.id);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      return res.status(400).json({ message: 'Invalid question ID.' });
    }

    const { error, value } = validateQuestion(req.body);
    if (error) return res.status(400).json({ message: error });

    const [result] = await pool.execute(
      `UPDATE questions
       SET exam_id = ?, question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_option = ?, marks = ?
       WHERE id = ?`,
      [value.examId, value.questionText, value.optionA, value.optionB, value.optionC, value.optionD, value.correctOption, value.marks, questionId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    return res.json({ message: 'Question updated successfully.' });
  } catch (err) {
    console.error('Update question error:', err.message);
    return res.status(500).json({ message: 'Failed to update question.' });
  }
}

async function deleteQuestion(req, res) {
  try {
    const questionId = Number(req.params.id);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      return res.status(400).json({ message: 'Invalid question ID.' });
    }

    const [result] = await pool.execute('DELETE FROM questions WHERE id = ?', [questionId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    return res.json({ message: 'Question deleted successfully.' });
  } catch (err) {
    console.error('Delete question error:', err.message);
    return res.status(500).json({ message: 'Failed to delete question.' });
  }
}

module.exports = { listQuestions, createQuestion, updateQuestion, deleteQuestion };
