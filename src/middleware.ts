import { defineMiddleware } from 'astro:middleware';
import { createSupabaseServer } from './lib/supabaseServer';
import { languages } from './i18n/config';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const [, lang, section, courseId] = pathname.split('/');
  const validLang = Object.hasOwn(languages, lang);

  const isCoursePage = validLang && section === 'courses' && !!courseId;
  const isAccountPage = validLang && section === 'account';
  const isProgressApi = pathname === '/api/progress';
  const isProfileApi = pathname === '/api/profile';

  if (isCoursePage || isAccountPage || isProgressApi || isProfileApi) {
    const supabase = createSupabaseServer(context.request, context.cookies);
    const { data: { user } } = await supabase.auth.getUser();
    context.locals.supabase = supabase;
    context.locals.user = user;
  }

  return next();
});
