import Progress from '../models/Progress.js';
import Enrollment from '../models/Enrollment.js';
import { catchAsync } from '../utils/catchAsync.js';

export const markComplete = catchAsync(async (req, res) => {
  const { courseId, lessonId } = req.body;
  const userId = req.user._id;

  if (!courseId || !lessonId) {
    const err = new Error('courseId and lessonId are required');
    err.statusCode = 400;
    throw err;
  }

  const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
  if (!enrollment) {
    const err = new Error('You must be enrolled to track progress');
    err.statusCode = 403;
    throw err;
  }

  const progress = await Progress.findOneAndUpdate(
    { user: userId, course: courseId, lesson: lessonId },
    { completed: true, completedAt: new Date() },
    { new: true, upsert: true }
  );

  await Enrollment.findByIdAndUpdate(enrollment._id, {
    lastWatchedLesson: lessonId,
    lastWatchedAt: new Date(),
  });

  res.json({ success: true, progress });
});

export const getCourseProgress = catchAsync(async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user._id;

  const enrollment = await Enrollment.findOne({
    user: userId,
    course: courseId,
  })
    .populate('lastWatchedLesson', 'title order youtubeVideoId duration')
    .lean();

  if (!enrollment) {
    const err = new Error('Not enrolled in this course');
    err.statusCode = 404;
    throw err;
  }

  const completedDocs = await Progress.find({
    user: userId,
    course: courseId,
    completed: true,
  })
    .select('lesson')
    .lean();

  const completedLessonIds = completedDocs.map((d) => d.lesson.toString());

  res.json({
    success: true,
    completedLessonIds,
    lastWatchedLesson: enrollment.lastWatchedLesson,
    lastWatchedAt: enrollment.lastWatchedAt,
  });
});

export const updateLastWatched = catchAsync(async (req, res) => {
  const { courseId, lessonId } = req.body;
  const userId = req.user._id;

  if (!courseId || !lessonId) {
    const err = new Error('courseId and lessonId are required');
    err.statusCode = 400;
    throw err;
  }

  const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
  if (!enrollment) {
    const err = new Error('Not enrolled in this course');
    err.statusCode = 404;
    throw err;
  }

  await Enrollment.findByIdAndUpdate(enrollment._id, {
    lastWatchedLesson: lessonId,
    lastWatchedAt: new Date(),
  });

  res.json({ success: true, message: 'Last watched updated' });
});
