import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import { catchAsync } from '../utils/catchAsync.js';

const canEditCourse = (user, instructorId) => {
  if (user.role === 'admin') return true;
  return user.role === 'instructor' && instructorId && instructorId.toString() === user._id.toString();
};

export const addLesson = catchAsync(async (req, res) => {
  const { sectionId } = req.params;
  const { title, order, youtubeVideoId, duration } = req.body;
  if (!title || !youtubeVideoId) {
    const err = new Error('Lesson title and youtubeVideoId are required');
    err.statusCode = 400;
    throw err;
  }
  const section = await Section.findById(sectionId).populate('course');
  if (!section) {
    const err = new Error('Section not found');
    err.statusCode = 404;
    throw err;
  }
  const instructorId = section.course?.instructor?._id ?? section.course?.instructor;
  if (!canEditCourse(req.user, instructorId)) {
    const err = new Error('Access denied');
    err.statusCode = 403;
    throw err;
  }
  const lesson = await Lesson.create({
    section: sectionId,
    title: title.trim(),
    order: order != null ? Number(order) : 0,
    youtubeVideoId: String(youtubeVideoId).trim(),
    duration: duration != null ? Number(duration) : 0,
  });
  res.status(201).json({ success: true, lesson });
});

export const getLessonsByCourse = catchAsync(async (req, res) => {
  const { id: courseId } = req.params;
  const sections = await Section.find({ course: courseId }).sort({ order: 1 }).lean();

  const sectionsWithLessons = await Promise.all(
    sections.map(async (s) => {
      const lessons = await Lesson.find({ section: s._id }).sort({ order: 1 }).lean();
      return { ...s, lessons };
    })
  );

  res.json({ success: true, sections: sectionsWithLessons });
});
