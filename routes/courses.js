import express from 'express';
import {
  createCourse,
  getAllCourses,
  getCourse,
  deleteCourse,
} from '../controllers/courseController.js';
import { protect, requireRole, optionalProtect } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.get('/', catchAsync(optionalProtect), catchAsync(getAllCourses));
router.get('/:id', catchAsync(getCourse));
router.post('/', protect, requireRole('instructor', 'admin'), catchAsync(createCourse));
router.delete('/:id', protect, requireRole('admin'), catchAsync(deleteCourse));

export default router;
