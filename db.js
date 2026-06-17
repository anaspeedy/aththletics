// ===== БАЗА ДАННЫХ ATHLETE HUB =====

const db = new Dexie('AthleteHub');

db.version(3).stores({
  dailyLogs: 'date',
  meals: '++id, date',
  workouts: '++id, date',
  profile: 'id',
  measurements: 'date',
  monthlyTests: 'date',
  events: '++id'
});

// ===== ЕЖЕДНЕВНЫЕ ЗАПИСИ =====

async function getTodayLog() {
  const today = new Date().toISOString().split('T')[0];
  let log = await db.dailyLogs.get(today);
  
  if (!log) {
    log = {
      date: today,
      sleep: null,
      weight: null,
      waterMl: 0,
      waterGoal: 2500,
      kneePain: null,
      kneeSwelling: false,
      kneeNote: '',
      feeling: null,
      feelingNote: '',
      quickNote: '',
      createdAt: new Date().toISOString()
    };
    await db.dailyLogs.put(log);
  }
  
  return log;
}

async function updateTodayLog(field, value) {
  const today = new Date().toISOString().split('T')[0];
  await db.dailyLogs.update(today, { [field]: value });
}

async function saveTodayLog(log) {
  await db.dailyLogs.put(log);
}

async function getLogsRange(daysBack) {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - (daysBack || 30));
  
  const startStr = startDate.toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];
  
  return await db.dailyLogs
    .where('date')
    .between(startStr, todayStr, true, true)
    .reverse()
    .toArray();
}

// ===== ПРОФИЛЬ =====

async function getProfile() {
  let p = await db.profile.get(1);
  
  if (!p) {
    p = {
      id: 1,
      weight: null,
      height: null,
      goalWeight: null,
      goal: 'support',
      gender: 'female',
      age: null,
      kneeIssue: true,
      city: 'Nizhny Tagil',
      waterNorm: null
    };
    await db.profile.put(p);
  }
  
  return p;
}

async function updateProfile(field, value) {
  await db.profile.update(1, { [field]: value });
}

// ===== ПИТАНИЕ =====

async function addMeal(meal) {
  return await db.meals.add({
    ...meal,
    date: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  });
}

async function getTodayMeals() {
  const today = new Date().toISOString().split('T')[0];
  return await db.meals.where('date').equals(today).toArray();
}

// ===== ТРЕНИРОВКИ =====

async function addWorkout(workout) {
  return await db.workouts.add({
    ...workout,
    date: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  });
}

async function getTodayWorkouts() {
  const today = new Date().toISOString().split('T')[0];
  return await db.workouts.where('date').equals(today).toArray();
}

// ===== ИНИЦИАЛИЗАЦИЯ =====

async function initDB() {
  try {
    await db.open();
    console.log('✅ База данных готова');
    const log = await getTodayLog();
    console.log('📅 Запись за сегодня:', log);
    return log;
  } catch (error) {
    console.error('❌ Ошибка базы данных:', error);
    throw error;
  }
}

console.log('📦 db.js загружен');


