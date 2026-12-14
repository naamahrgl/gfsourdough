import type { APIRoute } from 'astro';
import { getCourse } from '../../lib/courses';
import { supabaseAdmin } from '../../lib/supabaseAdmin';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const POST: APIRoute = async ({ request, locals }) => {
  const user = locals.user;
  if (!user) return json({ error: 'unauthorized' }, 401);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  const { courseId, lessonId } = body ?? {};
  const course = typeof courseId === 'string' ? getCourse(courseId) : undefined;
  if (!course || typeof lessonId !== 'string') return json({ error: 'bad request' }, 400);

  const index = course.lessons.indexOf(lessonId);
  if (index === -1) return json({ error: 'bad request' }, 400);

  // The user must own this course (a row exists for them).
  const { data: row, error } = await supabaseAdmin
    .from('course_progress')
    .select('completed_at')
    .eq('user_id', user.id)
    .eq('course_id', courseId)
    .maybeSingle();

  if (error) return json({ error: 'server error' }, 500);
  if (!row) return json({ error: 'forbidden' }, 403);

  const isLast = index === course.lessons.length - 1;
  const nextLessonId = isLast ? lessonId : course.lessons[index + 1];

  const update: Record<string, unknown> = { lesson_id: nextLessonId };
  if (isLast && !row.completed_at) update.completed_at = new Date().toISOString(); // set once, never cleared

  const { error: updateError } = await supabaseAdmin
    .from('course_progress')
    .update(update)
    .eq('user_id', user.id)
    .eq('course_id', courseId);

  if (updateError) return json({ error: 'server error' }, 500);

  return json({ nextLessonId, completed: isLast });
};