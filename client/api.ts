import { reactive } from 'vue';
import type {User} from '../shared/schemas';
export const session=reactive<{user:User|null}>({user:null});
export class ApiError extends Error {constructor(message:string,public fields:Record<string,string>={},public status=400){super(message);}}
export const demoMode = import.meta.env.VITE_PAGES_DEMO === 'true';
export async function api(path:string,method='GET',body?:unknown):Promise<any>{
  if (demoMode) {
    const {demoApi} = await import('./demo-api');
    return demoApi(path, method, body);
  }
  const r=await fetch('/api'+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  const data=await r.json();
  if(!r.ok){if(r.status===401&&path!=='/auth/login')session.user=null;throw new ApiError(data.message,data.fields,r.status);}
  return data;
}
export const fio=(p:any)=>[p.lastName,p.firstName,p.patronymic].filter(Boolean).join(' ');
export const snils=(s:string)=>s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1-$2-$3 $4');
export const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
