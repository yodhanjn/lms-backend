import Course from '../models/Course.js';
import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import { catchAsync } from '../utils/catchAsync.js';

export const createCourse = catchAsync(async (req, res) => {
  const { title, description, thumbnailUrl, category } = req.body;
  if (!title || !category) {
    const err = new Error('Title and category are required');
    err.statusCode = 400;
    throw err;
  }
  const course = await Course.create({
    title,
    description: description || '',
    thumbnailUrl: thumbnailUrl || '',
    category,
    instructor: req.user._id,
  });
  const populated = await Course.findById(course._id).populate('instructor', 'name email');
  res.status(201).json({ success: true, course: populated });
});

export const getAllCourses = catchAsync(async (req, res) => {
  const { search, category, page = 1, limit = 20, instructor } = req.query;
  const filter = {};
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }
  if (category) filter.category = category;
  if (instructor === 'me' && req.user) filter.instructor = req.user._id;

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, Math.min(100, parseInt(limit, 10)));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Course.countDocuments(filter),
  ]);

  res.json({
    success: true,
    courses,
    total,
    page: parseInt(page, 10),
    limit: limitNum,
  });
});

export const getCourse = catchAsync(async (req, res) => {
  const course = await Course.findById(req.params.id).populate('instructor', 'name email').lean();
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }
  const sections = await Section.find({ course: course._id }).sort({ order: 1 }).lean();
  const sectionIds = sections.map((s) => s._id);
  const lessons = await Lesson.find({ section: { $in: sectionIds } }).sort({ order: 1 }).lean();
  const totalLessons = lessons.length;
  const totalDuration = lessons.reduce((acc, l) => acc + (l.duration || 0), 0);

  res.json({
    success: true,
    course: {
      ...course,
      totalLessons,
      totalDuration,
    },
  });
});

export const deleteCourse = catchAsync(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    const err = new Error('Course not found');
    err.statusCode = 404;
    throw err;
  }
  await course.deleteOne();
  res.json({ success: true, message: 'Course deleted' });
});
