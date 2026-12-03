import {createApp} from 'vue';
import {createRouter,createWebHashHistory,createWebHistory} from 'vue-router';
import App from './App.vue';
import Workspace from './Workspace.vue';
import {demoMode} from './api';
import './style.css';
const history = demoMode ? createWebHashHistory(import.meta.env.BASE_URL) : createWebHistory();
const router=createRouter({history,routes:[{path:'/:section?',component:Workspace}]});
createApp(App).use(router).mount('#app');
