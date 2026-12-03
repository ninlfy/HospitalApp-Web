import { z } from 'zod';
import {
  appointmentSchema, date, doctorSchema, officeSchema, patientSchema,
  scheduleSchema, userSchema, type User,
} from '../shared/schemas';
import { ApiError, fio } from './api';
import seed from './demo-data.json';

const db = structuredClone(seed);
let user: User | null = null;
const seedYear = Math.max(...db.appointments.map(item => Number(item.date.slice(0, 4))));
const yearOffset = new Date().getFullYear() - seedYear;
for (const item of db.appointments) {
  item.date = String(Number(item.date.slice(0, 4)) + yearOffset) + item.date.slice(4);
}

const byName = (a: {lastName: string}, b: {lastName: string}) => a.lastName.localeCompare(b.lastName, 'ru');
const byTime = (a: {time: string}, b: {time: string}) => a.time.localeCompare(b.time);
const find = <T extends {id: number}>(rows: T[], id: number | null) => rows.find(row => row.id === id);
const nextId = (rows: {id: number}[]) => Math.max(0, ...rows.map(row => row.id)) + 1;
const adminSections = ['users', 'doctors', 'offices', 'schedules'];
const employeeSections = ['patients', 'appointments', 'availability', 'reports'];

function requireRecord<T>(row: T | undefined, message: string): T {
  if (!row) throw new ApiError(message, {}, 404);
  return row;
}

function ticket(row: (typeof db.appointments)[number]) {
  const patient = requireRecord(find(db.patients, row.patientId), 'Пациент не найден');
  const doctor = requireRecord(find(db.doctors, row.doctorId), 'Врач не найден');
  return {
    ...row,
    patient: fio(patient),
    snils: patient.snils,
    doctor: fio(doctor),
    office: find(db.offices, row.officeId)?.number,
    time: find(db.schedules, row.scheduleId)?.time ?? '',
  };
}

function reports(kind: string, query: URLSearchParams) {
  if (kind === 'chronic') {
    const chronic = Number(query.get('chronicId'));
    const rows = db.patients.filter(row => row.chronicId && (!chronic || row.chronicId === chronic))
      .sort(byName).map(row => ({
        id: row.id, name: fio(row), birthDate: row.birthDate,
        disease: find(db.chronics, row.chronicId)?.name ?? '',
      }));
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.disease, (counts.get(row.disease) ?? 0) + 1);
    return { rows, chart: Array.from(counts, ([label, value]) => ({label, value})) };
  }
  const year = query.get('year') || String(new Date().getFullYear());
  const month = query.get('month')?.padStart(2, '0');
  const annual = db.appointments.filter(row => row.date.startsWith(year + '-'));
  const period = month ? annual.filter(row => row.date.slice(5, 7) === month) : annual;
  if (kind === 'workload') {
    const rows = [...db.doctors].sort(byName).map(doctor => ({
      id: doctor.id, name: fio(doctor), specialty: find(db.specialties, doctor.specialtyId)?.name,
      periodCount: period.filter(row => row.doctorId === doctor.id).length,
      yearCount: annual.filter(row => row.doctorId === doctor.id).length,
    }));
    return { rows, chart: rows.map(row => ({label: row.name, value: row.periodCount})) };
  }
  if (kind === 'incidence') {
    const counts = new Map<string, number>();
    for (const row of period) {
      const month = row.date.slice(5, 7);
      counts.set(month, (counts.get(month) ?? 0) + 1);
    }
    const rows = Array.from(counts, ([month, count]) => ({month, year, count}))
      .sort((a, b) => a.month.localeCompare(b.month));
    return { rows, chart: rows.map(row => ({label: row.month + '.' + row.year, value: row.count})) };
  }
  throw new ApiError('Отчёт не найден', {}, 404);
}

function read(section: string, detail: string, query: URLSearchParams) {
  switch (section) {
    case 'lookups': return {
      roles: db.roles, specialties: db.specialties, chronics: db.chronics, dispensaries: db.dispensaries,
    };
    case 'users': return [...db.users].reverse().map(row => ({...row, role: find(db.roles, row.roleId)?.name}));
    case 'doctors': return [...db.doctors].sort(byName).map(row => ({
      ...row, specialty: find(db.specialties, row.specialtyId)?.name,
    }));
    case 'offices': return [...db.offices].sort((a, b) => a.number - b.number).map(row => ({
      ...row, doctor: fio(requireRecord(find(db.doctors, row.doctorId), 'Врач не найден')),
    }));
    case 'schedules': return [...db.schedules].sort(byTime);
    case 'patients': {
      const term = (query.get('q') ?? '').trim().toLocaleLowerCase('ru');
      return [...db.patients].reverse()
        .filter(row => !term || fio(row).toLocaleLowerCase('ru').includes(term) || row.snils.includes(term.replace(/[- ]/g, '')))
        .map(row => ({
          ...row, chronic: find(db.chronics, row.chronicId)?.name ?? null,
          dispensary: find(db.dispensaries, row.dispensaryId)?.name,
        }));
    }
    case 'appointments': return db.appointments.map(ticket).sort((a, b) => b.date.localeCompare(a.date) || byTime(a, b));
    case 'availability': {
      const day = date.parse(query.get('date'));
      const doctor = Number(query.get('doctorId'));
      return [...db.schedules].sort(byTime).map(row => ({
        ...row,
        available: !db.appointments.some(item => item.date === day && item.doctorId === doctor && item.scheduleId === row.id),
      }));
    }
    case 'reports': return reports(detail, query);
    default: throw new ApiError('Маршрут не найден', {}, 404);
  }
}

function insert<T extends {id: number}>(rows: T[], data: Omit<T, 'id'>) {
  const row = {...data, id: nextId(rows)} as T;
  rows.push(row);
  return row;
}

function savePatient(method: string, id: number, body: unknown) {
  const existing = id ? requireRecord(find(db.patients, id), 'Пациент не найден') : null;
  if (method === 'DELETE') {
    if (!existing) throw new ApiError('Пациент не найден', {}, 404);
    if (db.appointments.some(row => row.patientId === id)) {
      throw new ApiError('Нельзя удалить пациента с талонами', {}, 409);
    }
    db.patients.splice(db.patients.indexOf(existing), 1);
    return {ok: true};
  }
  const input = patientSchema.parse(body);
  if (input.birthDate > new Date().toISOString().slice(0, 10)) {
    throw new ApiError('Дата рождения не может быть в будущем', {birthDate: 'Проверьте дату рождения'});
  }
  if (db.patients.some(row => row.id !== id && row.snils === input.snils)) {
    throw new ApiError('СНИЛС уже зарегистрирован', {snils: 'Пациент с этим СНИЛС уже существует'}, 409);
  }
  const duplicate = db.patients.some(row => row.id !== id && fio(row) === fio(input));
  const row = existing ? Object.assign(existing, input) : insert(db.patients, input);
  return {id: row.id, warning: duplicate ? 'В базе есть пациент с таким же ФИО. Проверьте СНИЛС.' : null};
}

function create(section: string, body: unknown) {
  switch (section) {
    case 'users': {
      const input = userSchema.parse(body);
      if (db.users.some(row => row.username === input.username || fio(row) === fio(input))) {
        throw new ApiError('Логин или ФИО уже используется', {}, 409);
      }
      const {username, lastName, firstName, patronymic, roleId} = input;
      return {id: insert(db.users, {username, lastName, firstName, patronymic, roleId}).id};
    }
    case 'doctors': {
      const input = doctorSchema.parse(body);
      requireRecord(find(db.specialties, input.specialtyId), 'Специальность не найдена');
      if (db.doctors.some(row => fio(row) === fio(input))) throw new ApiError('Врач уже существует', {}, 409);
      return {id: insert(db.doctors, input).id};
    }
    case 'offices': {
      const input = officeSchema.parse(body);
      requireRecord(find(db.doctors, input.doctorId), 'Врач не найден');
      if (db.offices.some(row => row.number === input.number)) throw new ApiError('Кабинет уже существует', {}, 409);
      return {id: insert(db.offices, input).id};
    }
    case 'schedules': {
      const input = scheduleSchema.parse(body);
      const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      if (db.schedules.some(row => Math.abs(minutes(row.time) - minutes(input.time)) < 30)) {
        throw new ApiError('Интервал должен быть не менее 30 минут', {}, 409);
      }
      return {id: insert(db.schedules, input).id};
    }
    case 'appointments': {
      const input = appointmentSchema.parse(body);
      requireRecord(find(db.patients, input.patientId), 'Пациент не найден');
      requireRecord(find(db.schedules, input.scheduleId), 'Время не найдено');
      if (find(db.offices, input.officeId)?.doctorId !== input.doctorId) {
        throw new ApiError('Кабинет не принадлежит выбранному врачу');
      }
      if (db.appointments.some(row => row.doctorId === input.doctorId &&
          row.date === input.date && row.scheduleId === input.scheduleId)) {
        throw new ApiError('Это время уже занято. Выберите другой слот.', {}, 409);
      }
      return ticket(insert(db.appointments, input));
    }
    default: throw new ApiError('Маршрут не найден', {}, 404);
  }
}

export function demoApi(path: string, method: string, body: unknown) {
  const {pathname, searchParams} = new URL(path, 'https://hospital-demo.invalid');
  const [, section, detail = ''] = pathname.split('/');
  try {
    if (section === 'auth' && detail === 'demo' && method === 'POST') {
      const {roleId} = z.object({roleId: z.union([z.literal(1), z.literal(2)])}).parse(body);
      user = requireRecord(find(db.users, roleId), 'Демонстрационная роль не найдена');
      return user;
    }
    if (!user) throw new ApiError('Войдите в систему', {}, 401);
    if (section === 'auth' && detail === 'me') return user;
    if (section === 'auth' && detail === 'logout') {
      user = null;
      return {ok: true};
    }
    if ((employeeSections.includes(section) && user.roleId !== 2) ||
        (adminSections.includes(section) && (method !== 'GET' || section === 'users') && user.roleId !== 1)) {
      throw new ApiError('Недостаточно прав', {}, 403);
    }
    if (method === 'GET') return read(section, detail, searchParams);
    if (section === 'patients') return savePatient(method, Number(detail), body);
    if (method === 'POST') return create(section, body);
    throw new ApiError('Маршрут не найден', {}, 404);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ApiError('Проверьте поля формы', Object.fromEntries(error.issues.map(issue => [
        issue.path.join('.'), issue.message,
      ])));
    }
    throw error;
  }
}
