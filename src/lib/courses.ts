import type { Lang } from '../i18n/config';

type Localized = Record<Lang, string>;

export interface Lesson {
  title: Localized;
  mux: Localized; // Mux playback id per language
}

export interface Course {
  lang: Lang; // language of the course videos
  title: Localized;
  lessons: string[]; // lesson ids, in order
}

const PLACEHOLDER = 'rR8P8mSaKDzz02TsftugTUdI00cQPJX00oy';
const same = { en: PLACEHOLDER, he: PLACEHOLDER };

export const lessons: Record<string, Lesson> = {
  intro: { title: { en: 'Introduction', he: 'מבוא' }, mux: same },
  activate: { title: { en: 'Activate your dried starter', he: 'הפעלת המחמצת היבשה' }, mux: same },
  feeding: { title: { en: 'Feeding your starter', he: 'האכלת המחמצת' }, mux: same },
  baking: { title: { en: 'Baking your first loaf', he: 'אפיית הלחם הראשון' }, mux: same },
};

const wet = ['intro', 'feeding', 'baking'];
const dry = ['intro', 'activate', 'feeding', 'baking']; // dried starter has an extra activation lesson

const wetTitle = { en: 'Weekly Sourdough – Living Starter', he: 'מחמצת שבועית – מחמצת חיה' };
const dryTitle = { en: 'Weekly Sourdough – Dried Starter', he: 'מחמצת שבועית – מחמצת יבשה' };

export const courses: Record<string, Course> = {
  weekly_wet_en: { lang: 'en', title: wetTitle, lessons: wet },
  weekly_wet_he: { lang: 'he', title: wetTitle, lessons: wet },
  weekly_dry_en: { lang: 'en', title: dryTitle, lessons: dry },
  weekly_dry_he: { lang: 'he', title: dryTitle, lessons: dry },
};

export function getCourse(id: string | undefined): Course | undefined {
  return id && Object.hasOwn(courses, id) ? courses[id] : undefined;
}

// Later: this becomes the signed URL (with a token created on the server).
export const muxEmbedUrl = (playbackId: string) => `https://player.mux.com/${playbackId}`;