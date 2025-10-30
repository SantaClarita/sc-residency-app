import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import SearchBar from '../components/SearchBar.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/search',
    name: 'Search',
    component: SearchBar,
  },
  {
    path: '/',
    redirect: '/search',
  },
  { path: '/:pathMatch(.*)*', redirect: '/search' }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
