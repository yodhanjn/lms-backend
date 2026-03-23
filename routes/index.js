import express from 'express';
import authRoutes from './auth.js';
import courseRoutes from './courses.js';
import sectionRoutes from './sections.js';
import lessonRoutes from './lessons.js';
import enrollmentRoutes from './enrollments.js';
import progressRoutes from './progress.js';
import aiRoutes from './ai.js';

const router = express.Router();

router.get('/health', (req, res) => res.json({ ok: true }));

router.use('/auth', authRoutes);
router.use('/ai', aiRoutes);
router.use('/progress', progressRoutes);
router.use('/', lessonRoutes);
router.use('/', enrollmentRoutes);
router.use('/courses', sectionRoutes);
router.use('/courses', courseRoutes);

export default router;
