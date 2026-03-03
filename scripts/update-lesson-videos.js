import 'dotenv/config';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import { LESSON_VIDEOS } from './lessonVideos.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/lms';

async function updateLessonVideos() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const courses = await Course.find().sort({ createdAt: 1 }).lean();
  let index = 0;
  let updated = 0;

  for (const course of courses) {
    const sections = await Section.find({ course: course._id }).sort({ order: 1 }).lean();
    for (const section of sections) {
      const lessons = await Lesson.find({ section: section._id }).sort({ order: 1 }).lean();
      for (const lesson of lessons) {
        const videoId = LESSON_VIDEOS[index];
        if (videoId && lesson.youtubeVideoId !== videoId) {
          await Lesson.findByIdAndUpdate(lesson._id, { youtubeVideoId: videoId });
          updated += 1;
        }
        index += 1;
      }
    }
  }

  console.log(`Updated ${updated} lessons with topic-relevant video IDs (${index} total lessons processed).`);
  await mongoose.disconnect();
  process.exit(0);
}

updateLessonVideos().catch((err) => {
  console.error(err);
  process.exit(1);
});
