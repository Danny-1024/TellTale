import { english } from './public-language';
import { createRouter, createWebHistory } from 'vue-router';
import CourseView from '../course/CourseView.vue';
import HomePage from '../pages/HomePage.vue';
import GuidePage from '../pages/GuidePage.vue';
import PrivacyPage from '../pages/PrivacyPage.vue';
import AboutPage from '../pages/AboutPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (
      to.name === 'home' &&
      ['#impact', '#origin', '#classic-stories', '#growth', '#story-lens', '#page-main'].includes(
        to.hash,
      )
    ) {
      return { el: to.hash };
    }
    if (
      from.path !== to.path &&
      (from.name === 'home' || to.name === 'home' || to.name === 'demo')
    ) {
      return { top: 0 };
    }
    return false;
  },
  routes: [
    { path: '/', alias: ['/zh', '/en'], name: 'home', component: HomePage },
    { path: '/demo', name: 'demo', component: () => import('../pages/DemoPage.vue') },
    { path: '/teach', name: 'teach', component: () => import('../pages/TeachPage.vue') },
    { path: '/course', name: 'course', component: CourseView },
    { path: '/guide', name: 'guide', component: GuidePage },
    { path: '/privacy', name: 'privacy', component: PrivacyPage },
    { path: '/about', name: 'about', component: AboutPage },
    { path: '/shared', name: 'shared', component: () => import('../pages/SharedPage.vue') },
    { path: '/family', name: 'family', component: () => import('../pages/FamilyPage.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});
router.afterEach((to, _, failure) => {
  if (!failure) document.documentElement.lang = english(to.path, to.query) ? 'en' : 'zh-CN';
});
