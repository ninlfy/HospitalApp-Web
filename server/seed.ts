import { openDb,hash,type DB } from './db.js';
import { pathToFileURL } from 'node:url';
export function seed(db:DB){
 if(db.prepare('SELECT 1 FROM users LIMIT 1').get()) return false;
 db.transaction(()=>{
 db.prepare('INSERT INTO users(lastName,firstName,patronymic,username,passwordHash,roleId) VALUES(?,?,?,?,?,?)').run('Администратор','Демо','','admin',hash('Admin123!'),1);
 db.prepare('INSERT INTO users(lastName,firstName,patronymic,username,passwordHash,roleId) VALUES(?,?,?,?,?,?)').run('Соколова','Анна','Игоревна','employee',hash('Employee123!'),2);
 ['Терапия','Кардиология','Неврология','Офтальмология'].forEach(name=>db.prepare('INSERT INTO specialties(name) VALUES(?)').run(name));
 ['Артериальная гипертензия','Сахарный диабет','Бронхиальная астма'].forEach(name=>db.prepare('INSERT INTO chronics(name) VALUES(?)').run(name));
 [['Морозова','Елена','Сергеевна',1],['Волков','Андрей','Петрович',2],['Орлова','Мария','Алексеевна',3],['Лебедев','Илья','Олегович',1],['Зайцева','Ольга','Ивановна',4]].forEach((d,i)=>{db.prepare('INSERT INTO doctors(lastName,firstName,patronymic,specialtyId) VALUES(?,?,?,?)').run(...d);db.prepare('INSERT INTO offices(number,doctorId) VALUES(?,?)').run(101+i,i+1);});
 for(let i=0;i<16;i++) db.prepare('INSERT INTO schedules(time) VALUES(?)').run(`${String(9+Math.floor(i/2)).padStart(2,'0')}:${i%2?'30':'00'}`);
 const names=[['Иванов','Александр','Сергеевич'],['Петрова','Марина','Викторовна'],['Смирнов','Дмитрий','Андреевич'],['Кузнецова','Ирина','Олеговна'],['Попов','Михаил','Иванович'],['Новикова','Татьяна','Павловна'],['Фёдоров','Алексей','Игоревич'],['Васильева','Наталья','Алексеевна']];
 names.forEach((n,i)=>db.prepare('INSERT INTO patients(lastName,firstName,patronymic,birthDate,snils,chronicId,dispensaryId) VALUES(?,?,?,?,?,?,?)').run(...n,`${1975+i*3}-04-12`,String(10000000000+i),i%4===0?null:i%3+1,i%2+1));
 const year=new Date().getFullYear();
 for(let i=0;i<48;i++) db.prepare('INSERT INTO appointments(patientId,doctorId,officeId,scheduleId,date) VALUES(?,?,?,?,?)').run(i%8+1,i%4+1,i%4+1,i%16+1,`${year-Math.floor(i/36)}-${String(i%12+1).padStart(2,'0')}-${String(5+Math.floor(i/12)).padStart(2,'0')}`);
 })();return true;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){const db=openDb();console.log(seed(db)?'Демоданные созданы. admin / Admin123!; employee / Employee123!':'База уже содержит пользователей. Данные не изменены.');db.close();}
