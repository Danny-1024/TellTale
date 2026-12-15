import { computed } from 'vue';
import { useRoute, type LocationQuery } from 'vue-router';

export const publicPaths = ['/', '/en', '/zh', '/guide', '/privacy', '/about', '/demo'] as const;
export function english(path: string, query: LocationQuery) {
  const key = path.replace(/\/+$/, '') || '/';
  return (
    key === '/en' || (key !== '/zh' && publicPaths.some((p) => p === key) && query.lang === 'en')
  );
}
export function switchLanguage(path: string, query: LocationQuery, hash: string) {
  const en = english(path, query);
  const next = { ...query };
  if (/^\/(en|zh)\/?$/.test(path)) {
    delete next.lang;
    // Vue Router considers aliases of the same route equivalent without force.
    return { path: en ? '/zh' : '/en', query: next, hash, force: true };
  }
  if (en) delete next.lang;
  else next.lang = 'en';
  return { path, query: next, hash };
}
export function usePublicLanguage() {
  const route = useRoute();
  const en = computed(() => english(route.path, route.query));
  const toggle = computed(() => switchLanguage(route.path, route.query, route.hash));
  const tr = (cn: string, translation: string) => (en.value ? translation : cn);
  const link = (path: string, hash = '') => ({ path, query: en.value ? { lang: 'en' } : {}, hash });
  return { en, tr, link, toggle };
}
