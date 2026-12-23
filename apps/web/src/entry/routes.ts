export const APP_PATHS = [
  '/',
  '/en',
  '/zh',
  '/course',
  '/impact',
  '/guide',
  '/privacy',
  '/about',
] as const;

export type AppPath = (typeof APP_PATHS)[number];

export const HOME_LINKS = {
  course: '/course',
  plan: '/course?tab=plan',
  demo: '/course?demo=1',
  impact: '/impact',
} as const;

export function resolveAppPath(pathname: string): AppPath {
  const bare = pathname.split('?')[0]?.split('#')[0] ?? '/';
  const trimmed = bare.length > 1 ? bare.replace(/\/+$/, '') : bare;
  return (APP_PATHS as readonly string[]).includes(trimmed) ? (trimmed as AppPath) : '/';
}
