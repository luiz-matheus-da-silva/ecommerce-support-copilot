import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { i18n, getAppLocale } from './i18n/index.ts';
import './style.css';

document.documentElement.lang = getAppLocale();

createApp(App).use(createPinia()).use(i18n).mount('#app');
