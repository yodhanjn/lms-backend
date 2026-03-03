import express from 'express';
import { addSection } from '../controllers/sectionController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { catchAsync } from '../utils/catchAsync.js';

const router = express.Router();

router.post(
  '/:courseId/sections',
  protect,
  requireRole('instructor', 'admin'),
  catchAsync(addSection)
);

export default router;
