import express from 'express';
import { addLesson, getLessonsByCourse } from '../controllers/lessonController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.get('/courses/:id/lessons', catchAsync(getLessonsByCourse));
router.post(
  '/sections/:sectionId/lessons',
  protect,
  requireRole('instructor', 'admin'),
  catchAsync(addLesson)
);

export default router;
