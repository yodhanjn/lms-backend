import 'dotenv/config';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import { LESSON_VIDEOS } from './lessonVideos.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/lms';

const COURSE_CONFIGS = [
  {
    title: 'Python Full Stack',
    description: 'Build complete web applications with Python, Django/Flask, databases, and deployment.',
    thumbnailUrl: 'https://placehold.co/400x225?text=Python+Full+Stack',
    category: 'Full Stack',
    sections: [
      'Python Basics',
      'Web Frameworks (Django/Flask)',
      'Database and ORM',
      'Frontend and APIs',
      'Deployment and DevOps',
    ],
    lessons: [
      ['Introduction to Python', 'Variables and Data Types', 'Control Flow and Functions', 'Summary and Quiz'],
      ['Introduction to Django and Flask', 'Your First Django App', 'Views, Templates, and URLs', 'Forms and Validation'],
      ['Models and Migrations', 'Queries and Relationships', 'Admin and CRUD', 'Summary and Quiz'],
      ['REST API Design', 'Authentication and Permissions', 'Consuming APIs from Frontend', 'Mini Project: API + Frontend'],
      ['Environment and Settings', 'Deploying to a Cloud Provider', 'CI/CD Basics', 'Course Wrap-up'],
    ],
  },
  {
    title: 'Java Full Stack',
    description: 'End-to-end development with Java, Spring Boot, REST APIs, and frontend integration.',
    thumbnailUrl: 'https://placehold.co/400x225?text=Java+Full+Stack',
    category: 'Full Stack',
    sections: [
      'Java Fundamentals',
      'Spring Boot Basics',
      'REST APIs and Security',
      'Frontend Integration',
      'Deployment and Testing',
    ],
    lessons: [
      ['Introduction to Java', 'OOP in Java', 'Collections and Streams', 'Summary and Next Steps'],
      ['Introduction to Spring Boot', 'Creating a Spring Boot Project', 'Dependency Injection and Beans', 'Configuration and Profiles'],
      ['Building REST Controllers', 'JPA and Database Access', 'Security with Spring Security', 'Testing REST APIs'],
      ['Serving Frontend and CORS', 'Consuming APIs from React/Angular', 'Authentication Flow', 'Mini Project'],
      ['Packaging and Run', 'Docker Basics', 'Deploying to Cloud', 'Course Wrap-up'],
    ],
  },
  {
    title: 'Machine Learning (AI/ML)',
    description: 'From fundamentals to deep learning: supervised, unsupervised learning, and real projects.',
    thumbnailUrl: 'https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    category: 'AI/ML',
    sections: [
      'Introduction to Machine Learning',
      'Supervised Learning',
      'Unsupervised Learning',
      'Deep Learning Basics',
      'Projects and Best Practices',
    ],
    lessons: [
      ['What is Machine Learning?', 'Types of Learning', 'Python for ML (NumPy, Pandas)', 'First Model: Linear Regression'],
      ['Classification Basics', 'Decision Trees and Random Forest', 'Evaluation Metrics', 'Hands-on: Classification Project'],
      ['Clustering (K-Means)', 'Dimensionality Reduction (PCA)', 'Anomaly Detection', 'Summary and Quiz'],
      ['Neural Networks Introduction', 'Building with TensorFlow/Keras', 'CNNs and Image Data', 'Course Project Ideas'],
      ['End-to-end ML Pipeline', 'Model Deployment', 'Ethics and Bias', 'Course Wrap-up'],
    ],
  },
  {
    title: 'Web Development',
    description: 'HTML, CSS, JavaScript, modern frameworks, backend, and a full stack capstone project.',
    thumbnailUrl: 'https://placehold.co/400x225?text=Web+Development',
    category: 'Web Development',
    sections: [
      'HTML and CSS',
      'JavaScript Fundamentals',
      'Frontend Frameworks',
      'Backend and Databases',
      'Full Stack Project',
    ],
    lessons: [
      ['Introduction to HTML', 'Forms and Semantics', 'CSS Layouts and Flexbox', 'Responsive Design'],
      ['Variables, Functions, and Scope', 'DOM Manipulation', 'Async and Fetch', 'Summary and Practice'],
      ['Introduction to React/Vue', 'Components and State', 'Routing and Data Fetching', 'Build and Deploy Frontend'],
      ['Node.js or Backend Overview', 'REST APIs', 'Databases and ORM', 'Authentication'],
      ['Project Setup', 'Implementing Features', 'Testing and Polish', 'Course Wrap-up'],
    ],
  },
  {
    title: 'Data Structures and Algorithms',
    description: 'Arrays, sorting, trees, graphs, dynamic programming, and problem-solving practice.',
    thumbnailUrl: 'https://placehold.co/400x225?text=DSA',
    category: 'DSA',
    sections: [
      'Arrays and Strings',
      'Sorting and Searching',
      'Trees and Graphs',
      'Dynamic Programming',
      'Practice and Interview Prep',
    ],
    lessons: [
      ['Arrays and Basic Operations', 'Two Pointers and Sliding Window', 'String Problems', 'Practice Problems'],
      ['Comparison Sorts', 'Binary Search', 'Merge and Quick Sort', 'Summary and Problems'],
      ['Binary Trees and Traversals', 'BST and Heaps', 'Graphs and BFS/DFS', 'Practice Problems'],
      ['Introduction to DP', '1D and 2D DP', 'Classic DP Problems', 'Summary and Patterns'],
      ['Problem-Solving Strategies', 'Mock Interview Problems', 'Time and Space Complexity', 'Course Wrap-up'],
    ],
  },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const existingCourse = await Course.findOne();
  if (existingCourse) {
    console.log('Course data already exists. Exiting.');
    await mongoose.disconnect();
    process.exit(0);
  }

  const courses = [];
  const sectionsByCourse = [];

  for (const config of COURSE_CONFIGS) {
    const course = await Course.create({
      title: config.title,
      description: config.description,
      thumbnailUrl: config.thumbnailUrl,
      category: config.category,
    });
    courses.push(course);
    const sectionList = [];
    for (let s = 0; s < config.sections.length; s++) {
      const section = await Section.create({
        course: course._id,
        title: config.sections[s],
        order: s,
      });
      sectionList.push(section);
    }
    sectionsByCourse.push(sectionList);
  }

  let lessonIndex = 0;
  for (let c = 0; c < COURSE_CONFIGS.length; c++) {
    const config = COURSE_CONFIGS[c];
    const sectionList = sectionsByCourse[c];
    for (let s = 0; s < sectionList.length; s++) {
      const section = sectionList[s];
      const lessonTitles = config.lessons[s];
      for (let l = 0; l < lessonTitles.length; l++) {
        await Lesson.create({
          section: section._id,
          title: lessonTitles[l],
          order: l,
          youtubeVideoId: LESSON_VIDEOS[lessonIndex],
          duration: 8 + (l % 4) * 2,
        });
        lessonIndex += 1;
      }
    }
  }

  console.log('Seed completed: 5 courses, 25 sections, 100 lessons. Users, enrollments, and progress are filled by user actions.');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
