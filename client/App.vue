<script setup lang="ts">
import {onMounted,ref} from 'vue';
import {useRouter} from 'vue-router';
import {api,demoMode,session,fio} from './api';
const router=useRouter();const ready=ref(false),username=ref(''),password=ref(''),error=ref(''),busy=ref(false),menu=ref(false);
const admin=[['users','Сотрудники','01'],['doctors','Врачи','02'],['offices','Кабинеты','03'],['schedules','Время приёма','04']];
const employee=[['patients','Пациенты','01'],['appointments','Запись на приём','02'],['reports','Статистика','03']];
onMounted(async()=>{try{session.user=await api('/auth/me');}catch{}finally{ready.value=true;}});
async function login(){busy.value=true;error.value='';try{session.user=await api('/auth/login','POST',{username:username.value,password:password.value});password.value='';await router.push(session.user?.roleId===1?'/users':'/patients');}catch(e:any){error.value=e.message;}finally{busy.value=false;}}
async function enterDemo(roleId:number){
  busy.value=true;
  error.value='';
  try{
    session.user=await api('/auth/demo','POST',{roleId});
    await router.push(roleId===1?'/users':'/patients');
  }catch(e:any){error.value=e.message;}
  finally{busy.value=false;}
}
async function logout(){try{await api('/auth/logout','POST');session.user=null;}catch(e:any){error.value=e.message;}}
</script>
<template>
 <div v-if="!ready" class="loading">Загрузка системы…</div>
 <main v-else-if="!session.user" class="login-page">
  <section class="login-intro">
   <div class="brand"><span class="brand-icon">✚</span> HOSPITAL<span class="brand-dot">.</span></div>
   <div><p class="eyebrow">МЕДИЦИНСКАЯ ИНФОРМАЦИОННАЯ СИСТЕМА</p><h1>Организация приёма.<br>Внимание к пациенту.</h1><p>Единое рабочее пространство для регистратуры<br>и администрации медицинского учреждения.</p></div>
   <small>Пациенты · Приёмы · Аналитика</small>
  </section>
  <section class="login-side">
   <div v-if="demoMode" class="login-card">
    <span class="eyebrow">HOSPITALAPP · ПОРТФОЛИО</span>
    <h2>Демонстрация</h2>
    <p class="muted">Выберите роль, чтобы посмотреть возможности приложения.</p>
    <div v-if="error" class="notice error" role="alert">{{error}}</div>
    <div class="demo-actions">
     <button type="button" class="primary" :disabled="busy" @click="enterDemo(2)">Открыть регистратуру</button>
     <button type="button" class="secondary" :disabled="busy" @click="enterDemo(1)">Открыть администрирование</button>
    </div>
    <p class="login-note">Учебные данные. Используйте вымышленные сведения. Изменения сбрасываются после перезагрузки страницы.</p>
   </div>
   <form v-else class="login-card" @submit.prevent="login">
    <span class="eyebrow">ДОБРО ПОЖАЛОВАТЬ</span><h2>Вход в систему</h2><p class="muted">Используйте свою учётную запись сотрудника</p>
    <div v-if="error" class="notice error" role="alert">{{error}}</div>
    <label>Логин<input v-model="username" autocomplete="username" required placeholder="Введите логин"></label>
    <label>Пароль<input v-model="password" type="password" autocomplete="current-password" required placeholder="Введите пароль"></label>
    <button class="primary" :disabled="busy">{{busy?'Выполняется вход…':'Войти в систему →'}}</button>
    <p class="login-note">Демонстрационная версия · Только вымышленные данные</p>
   </form>
  </section>
 </main>
 <div v-else class="shell"><aside :class="{open:menu}"><div class="brand"><span class="brand-icon">✚</span> HOSPITAL<span class="brand-dot">.</span></div><p class="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</p><nav><RouterLink v-for="[path,label,num] in session.user.roleId===1?admin:employee" :key="path" :to="'/'+path" @click="menu=false"><span>{{num}}</span>{{label}}</RouterLink></nav><div class="sidebar-bottom"><span class="status-dot"></span> Локальная система<p>Hospital / версия 1.0</p></div></aside><div class="main-shell"><header class="topbar"><button class="mobile-toggle" @click="menu=!menu" aria-label="Открыть меню">☰</button><span>Медицинская информационная система</span><div class="account"><span class="avatar">{{session.user.firstName[0]}}</span><div><strong>{{fio(session.user)}}</strong><small>{{session.user.roleId===1?'Администратор':'Сотрудник регистратуры'}}</small></div><button class="text-button" @click="logout">Выйти</button></div></header><RouterView :key="session.user.id"/><footer>HOSPITAL · Учёт и организация медицинских приёмов<span>Демонстрационная база</span></footer></div></div>
</template>
