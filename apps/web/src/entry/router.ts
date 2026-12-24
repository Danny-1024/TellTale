import { english } from './public-language';
import { createRouter, createWebHistory } from 'vue-router';
import CourseView from '../course/CourseView.vue';
import HomePage from '../pages/HomePage.vue';
import ImpactPage from '../pages/ImpactPage.vue';
import GuidePage from '../pages/GuidePage.vue';
import PrivacyPage from '../pages/PrivacyPage.vue';
import AboutPage from '../pages/AboutPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (
      to.name === 'home' &&
      ['#origin', '#flow', '#classic-stories', '#page-main'].includes(to.hash)
    ) {
      return { el: to.hash };
    }
    if (from.path !== to.path) {
      return { top: 0 };
    }
    return false;
  },
  routes: [
    { path: '/', alias: ['/zh', '/en'], name: 'home', component: HomePage },
    { path: '/course', name: 'course', component: CourseView },
    { path: '/impact', name: 'impact', component: ImpactPage },
    { path: '/guide', name: 'guide', component: GuidePage },
    { path: '/privacy', name: 'privacy', component: PrivacyPage },
    { path: '/about', name: 'about', component: AboutPage },
    { path: '/demo', redirect: '/course?demo=1' },
    { path: '/teach', redirect: '/course' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.afterEach((to, _, failure) => {
  if (!failure) document.documentElement.lang = english(to.path, to.query) ? 'en' : 'zh-CN';
});
