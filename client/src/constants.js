/** Values shared by forms, filters and labels. */

export const AUDIENCES = [
  { value: 'student', label: 'Students' },
  { value: 'faculty', label: 'Faculty' },
  { value: 'researcher', label: 'Researchers' },
  { value: 'developer', label: 'Developers' },
  { value: 'designer', label: 'Designers' },
  { value: 'content-creator', label: 'Content creators' },
  { value: 'staff', label: 'Staff' },
];

export const audienceLabel = (value) => AUDIENCES.find((a) => a.value === value)?.label || value;

/** Offered when submitting a tool, and as filter options until tools exist. */
export const CATEGORIES = [
  'writing',
  'research',
  'study assistant',
  'presentation',
  'coding',
  'data analysis',
  'design',
  'image generation',
  'productivity',
  'education',
  'general',
];

// Must match server/src/middleware/upload.js.
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MAX_IMAGE_MB = 5;
export const MAX_VIDEO_MB = 50;

export const SITE_NAME = 'CampusAI Hub';
export const CONTACT_EMAIL = 'ai@fhsu.edu';
