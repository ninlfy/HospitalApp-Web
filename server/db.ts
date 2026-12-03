import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export function hash(password:string){const salt=randomBytes(16).toString('hex');return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verify(password:string,value:string){const [salt,key]=value.split(':');return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(password,salt,64));}
export function openDb(path=process.env.DB_PATH||'data/hospital.sqlite'){
 if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
 const db=new Database(path);db.pragma('foreign_keys = ON');db.pragma('journal_mode = WAL');db.pragma('busy_timeout = 5000');
 db.exec(`CREATE TABLE IF NOT EXISTS migrations(version INTEGER PRIMARY KEY);`);
 if(!db.prepare('SELECT 1 FROM migrations WHERE version=1').get()) db.transaction(()=>{db.exec(`
 CREATE TABLE roles(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
 INSERT INTO roles VALUES(1,'Администратор'),(2,'Сотрудник');
 CREATE TABLE users(id INTEGER PRIMARY KEY,lastName TEXT NOT NULL,firstName TEXT NOT NULL,patronymic TEXT NOT NULL,username TEXT NOT NULL UNIQUE,passwordHash TEXT NOT NULL,roleId INTEGER NOT NULL REFERENCES roles(id));
 CREATE TABLE sessions(token TEXT PRIMARY KEY,userId INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
 CREATE TABLE specialties(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE);
 CREATE TABLE chronics(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE);
 CREATE TABLE dispensaries(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
 INSERT INTO dispensaries VALUES(1,'Состоит на учёте'),(2,'Не состоит');
 CREATE TABLE doctors(id INTEGER PRIMARY KEY,lastName TEXT NOT NULL,firstName TEXT NOT NULL,patronymic TEXT NOT NULL,specialtyId INTEGER NOT NULL REFERENCES specialties(id));
 CREATE TABLE offices(id INTEGER PRIMARY KEY,number INTEGER NOT NULL,doctorId INTEGER NOT NULL REFERENCES doctors(id),UNIQUE(number,doctorId));
 CREATE TABLE schedules(id INTEGER PRIMARY KEY,time TEXT NOT NULL UNIQUE);
 CREATE TABLE patients(id INTEGER PRIMARY KEY,lastName TEXT NOT NULL,firstName TEXT NOT NULL,patronymic TEXT NOT NULL,birthDate TEXT NOT NULL,snils TEXT NOT NULL UNIQUE,chronicId INTEGER REFERENCES chronics(id),dispensaryId INTEGER NOT NULL REFERENCES dispensaries(id));
 CREATE TABLE appointments(id INTEGER PRIMARY KEY,patientId INTEGER NOT NULL REFERENCES patients(id),doctorId INTEGER NOT NULL REFERENCES doctors(id),officeId INTEGER NOT NULL REFERENCES offices(id),scheduleId INTEGER NOT NULL REFERENCES schedules(id),date TEXT NOT NULL,UNIQUE(doctorId,date,scheduleId));
 CREATE INDEX appointments_date ON appointments(date);
 INSERT INTO migrations VALUES(1);`);})();
 return db;
}
export type DB=ReturnType<typeof openDb>;
