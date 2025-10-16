import { createApp } from 'vue';
import App from './App.vue';
import VueGoogleMaps from '@fawmi/vue-google-maps';
import router from './router';

const app = createApp(App);

app.use(VueGoogleMaps, {
  load: {
    key: 'AIzaSyDKVsRqiLLPd_TmbcPhdQFiuBdFpqmwcyY',
    libraries: 'marker',
    v: 'weekly',
  },
});

app.use(router);
app.mount('#app');
