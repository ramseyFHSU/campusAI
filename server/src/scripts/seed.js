/**
 * Seed (or remove) clearly labelled TEST data in a local or test database.
 *
 *   npm run seed          create or refresh the test accounts and sample content
 *   npm run seed:reset    remove everything this script created, nothing else
 *
 * Safe to run repeatedly: records are matched and updated, never duplicated.
 * Everything it creates belongs to an account ending in @campusai.test (a
 * reserved domain that cannot receive mail), which is how --reset finds it.
 * It refuses to run unless the target is confirmed local/test: see seedGuard.js.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const { assessSeedTarget } = require('./seedGuard');
const { UPLOAD_DIR } = require('../middleware/upload');
const User = require('../models/User');
const Tool = require('../models/Tool');
const Story = require('../models/Story');
const ContactMessage = require('../models/ContactMessage');

const SEED_EMAIL = /@campusai\.test$/;
const SAMPLE_IMAGE = 'seed-sample-story.jpg';

// Placeholder credentials for LOCAL TEST ACCOUNTS ONLY (documented in
// LOCAL_SETUP.md). Override with SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD.
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'CampusAI-Admin-Test-1!';
const USER_PASSWORD = process.env.SEED_USER_PASSWORD || 'CampusAI-User-Test-1!';

const users = [
  { key: 'admin', name: 'Test Admin (seed)', email: 'admin@campusai.test', role: 'admin', password: ADMIN_PASSWORD },
  { key: 'student', name: 'Test Student (seed)', email: 'user@campusai.test', role: 'user', password: USER_PASSWORD },
  { key: 'faculty', name: 'Test Faculty (seed)', email: 'faculty@campusai.test', role: 'user', password: USER_PASSWORD },
];

const tool = (owner, status, name, category, mainUsers, description, purpose, capabilities, tags, adminNotes = '') => ({
  owner, status, name: `${name} (Sample)`, category, mainUsers, description, purpose, capabilities,
  tags: [...tags, 'sample-data'], adminNotes, url: `https://example.com/${name.toLowerCase().replace(/\s+/g, '-')}`,
});

const tools = [
  tool('student', 'approved', 'NoteWeaver', 'study assistant', ['student'],
    'Turns lecture notes into summaries, flashcards and practice questions. Fictional tool used as sample data.',
    'Help students review course material faster before exams.',
    ['Summaries', 'Flashcards', 'Practice quizzes'], ['notes', 'revision']),
  tool('faculty', 'approved', 'RubricPilot', 'writing', ['faculty', 'staff'],
    'Drafts grading rubrics and feedback comments from an assignment brief. Fictional tool used as sample data.',
    'Reduce the time instructors spend writing consistent feedback.',
    ['Rubric drafts', 'Feedback suggestions', 'LMS export'], ['grading', 'feedback']),
  tool('faculty', 'approved', 'CiteCheck', 'research', ['researcher', 'student', 'faculty'],
    'Checks a reference list for missing fields and formatting problems. Fictional tool used as sample data.',
    'Catch citation errors before a paper is submitted.',
    ['APA and MLA checks', 'DOI lookup', 'Duplicate detection'], ['citations', 'papers']),
  tool('student', 'approved', 'SlideSmith', 'presentation', ['student', 'faculty', 'content-creator'],
    'Builds a first-draft slide deck from an outline. Fictional tool used as sample data.',
    'Give presenters a structured starting point instead of a blank deck.',
    ['Outline to slides', 'Speaker notes', 'Theme suggestions'], ['slides', 'presentations']),
  tool('student', 'approved', 'QueryBuddy', 'coding', ['developer', 'student'],
    'Explains SQL queries line by line and suggests fixes for common errors. Fictional tool used as sample data.',
    'Support students in database courses while they learn to debug queries.',
    ['Query explanation', 'Error hints', 'Practice exercises'], ['sql', 'databases']),
  tool('faculty', 'approved', 'ChartSketch', 'data analysis', ['researcher', 'staff'],
    'Suggests chart types for a dataset and drafts the figure caption. Fictional tool used as sample data.',
    'Help non-specialists present survey and lab data clearly.',
    ['Chart recommendations', 'Caption drafts', 'CSV import'], ['charts', 'statistics']),
  tool('student', 'pending', 'PosterPal', 'design', ['designer', 'student'],
    'Lays out academic posters from a title, abstract and figures. Fictional tool used as sample data.',
    'Make conference poster design less time-consuming for students.',
    ['Templates', 'Auto layout', 'Print-ready export'], ['posters', 'layout']),
  tool('faculty', 'pending', 'OfficeHoursBot', 'productivity', ['faculty', 'staff'],
    'Schedules office hours and answers common course logistics questions. Fictional tool used as sample data.',
    'Cut down repetitive scheduling email for teaching staff.',
    ['Calendar booking', 'FAQ answers', 'Reminders'], ['scheduling', 'email']),
  tool('student', 'rejected', 'EssayGhost', 'writing', ['student'],
    'Generates complete essays from a prompt. Fictional tool used as sample data.',
    'Produce finished essays automatically.',
    ['Essay generation'], ['essays'],
    'Sample rejection: the tool is designed to complete graded work for students, which conflicts with academic integrity policy.'),
];

const stories = [
  {
    owner: 'student', title: '[Sample] How I used flashcards to survive finals week', tool: 'NoteWeaver (Sample)', image: true,
    content:
      'This is sample content created by the seed script.\n\nI turned six weeks of biology notes into flashcards in one evening and reviewed them on the bus. The summaries were not perfect, so I checked each one against the textbook, and that checking turned out to be the most useful revision I did.',
    comments: [['faculty', 'Sample comment: checking the output against the source is exactly the right habit.']],
  },
  {
    owner: 'faculty', title: '[Sample] Faster, fairer feedback in a 120-student course', tool: 'RubricPilot (Sample)',
    content:
      'This is sample content created by the seed script.\n\nI drafted a rubric for a lab report and used it to keep my comments consistent across sections. I still wrote the final feedback myself, but starting from a shared structure cut my marking time by about a third.',
    comments: [['student', 'Sample comment: the feedback this term was much easier to act on.'], ['admin', 'Sample comment: thanks for sharing this with the community.']],
  },
  {
    owner: 'student', title: '[Sample] Debugging my first database project',
    content:
      'This is sample content created by the seed script.\n\nMy join returned ten times the rows I expected. Having each line of the query explained helped me see I had joined on the wrong key. I fixed it myself, which I would not have managed a week earlier.',
    comments: [],
  },
  {
    owner: 'faculty', title: '[Sample] What we learned piloting AI tools in a research methods class',
    content:
      'This is sample content created by the seed script.\n\nWe asked students to document every AI tool they used and what they verified by hand. The reflection logs were more revealing than the assignments: students who checked citations manually caught errors the tools introduced.',
    comments: [],
  },
];

const messages = [
  { name: 'Sample Visitor One', email: 'visitor.one@campusai.test', subject: '[Sample] Partnership question', message: 'Sample message created by the seed script. We would like to know how our department can suggest tools for the directory.' },
  { name: 'Sample Visitor Two', email: 'visitor.two@campusai.test', subject: '[Sample] Accessibility feedback', message: 'Sample message created by the seed script. The tools page works well with a screen reader. Thank you.' },
  { name: 'Sample Visitor Three', email: 'visitor.three@campusai.test', subject: '', message: 'Sample message created by the seed script with no subject line, to show how that is displayed.' },
];

async function removeSeedData() {
  const seedUsers = await User.find({ email: SEED_EMAIL }).select('_id');
  const ids = seedUsers.map((user) => user._id);

  const [storyResult, toolResult, messageResult] = await Promise.all([
    Story.deleteMany({ createdBy: { $in: ids } }),
    Tool.deleteMany({ submittedBy: { $in: ids } }),
    ContactMessage.deleteMany({ email: SEED_EMAIL }),
  ]);
  // Comments seed accounts left on other people's stories.
  await Story.updateMany({}, { $pull: { comments: { createdBy: { $in: ids } } } });
  const userResult = await User.deleteMany({ _id: { $in: ids } });
  await fs.promises.unlink(path.join(UPLOAD_DIR, SAMPLE_IMAGE)).catch(() => {});

  console.log(
    `Removed ${userResult.deletedCount} test users, ${toolResult.deletedCount} tools, ` +
      `${storyResult.deletedCount} stories and ${messageResult.deletedCount} messages.`
  );
}

async function createSeedData() {
  const byKey = {};
  for (const { key, password, ...fields } of users) {
    const user = (await User.findOne({ email: fields.email }).select('+password')) || new User(fields);
    Object.assign(user, fields, { password }); // password is re-hashed by the model
    await user.save();
    byKey[key] = user;
  }

  const toolsByName = {};
  for (const { owner, ...fields } of tools) {
    const submittedBy = byKey[owner]._id;
    toolsByName[fields.name] = await Tool.findOneAndUpdate(
      { name: fields.name, submittedBy },
      { $set: { ...fields, submittedBy } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  await fs.promises.copyFile(path.join(__dirname, '..', '..', 'seed-assets', 'sample-story.jpg'), path.join(UPLOAD_DIR, SAMPLE_IMAGE));

  for (const { owner, tool: toolName, image, comments, ...fields } of stories) {
    const createdBy = byKey[owner]._id;
    const update = {
      $set: {
        ...fields,
        createdBy,
        mediaUrl: image ? `/uploads/${SAMPLE_IMAGE}` : '',
        mediaType: image ? 'image' : 'none',
        comments: comments.map(([author, text]) => ({ text, createdBy: byKey[author]._id })),
      },
    };
    if (toolName) update.$set.relatedTool = toolsByName[toolName]._id;
    else update.$unset = { relatedTool: '' };

    await Story.findOneAndUpdate({ title: fields.title, createdBy }, update, { upsert: true, runValidators: true });
  }

  for (const message of messages) {
    await ContactMessage.findOneAndUpdate({ email: message.email, subject: message.subject }, { $set: message }, { upsert: true, runValidators: true });
  }

  console.log(`Seeded ${users.length} test users, ${tools.length} tools, ${stories.length} stories and ${messages.length} contact messages.`);
  console.log('\nTest accounts (local/test databases only):');
  console.log(`  Admin  admin@campusai.test   ${process.env.SEED_ADMIN_PASSWORD ? '(SEED_ADMIN_PASSWORD)' : ADMIN_PASSWORD}`);
  console.log(`  User   user@campusai.test    ${process.env.SEED_USER_PASSWORD ? '(SEED_USER_PASSWORD)' : USER_PASSWORD}`);
  console.log(`  User   faculty@campusai.test ${process.env.SEED_USER_PASSWORD ? '(SEED_USER_PASSWORD)' : USER_PASSWORD}`);
}

(async () => {
  const reset = process.argv.includes('--reset');
  const verdict = assessSeedTarget({
    uri: process.env.MONGO_URI,
    nodeEnv: process.env.NODE_ENV,
    confirmDb: process.env.SEED_CONFIRM_DB,
  });

  if (!verdict.ok) {
    console.error(`Seed stopped before writing anything.\n${verdict.reason}`);
    process.exit(1);
  }

  const { hosts, database } = verdict.target;
  console.log(`${reset ? 'Removing test data from' : 'Seeding test data into'} "${database}" on ${hosts.join(', ')}`);

  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    await (reset ? removeSeedData() : createSeedData());
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
