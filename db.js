// ===== БАЗА ДАННЫХ ДЛЯ КАЖДОГО ПОЛЬЗОВАТЕЛЯ =====

function getUserDB() {
  var user = JSON.parse(localStorage.getItem('currentUser') || 'null');
  var userId = user ? user.id : 'default';
  return 'AthleteHub_' + userId;
}

var db = null;

async function initDB() {
  var dbName = getUserDB();
  db = new Dexie(dbName);
  
  db.version(1).stores({
    dailyLogs: 'date',
    meals: '++id, date',
    workouts: '++id, date',
    profile: 'id',
    measurements: 'date',
    monthlyTests: 'date',
    events: '++id'
  });
  
  await db.open();
  console.log('✅ База: ' + dbName);
  return await getTodayLog();
}

async function getTodayLog() {
  var today = new Date().toISOString().split('T')[0];
  var log = await db.dailyLogs.get(today);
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
  var today = new Date().toISOString().split('T')[0];
  await db.dailyLogs.update(today, { [field]: value });
}

async function saveTodayLog(log) {
  await db.dailyLogs.put(log);
}

async function getLogsRange(daysBack) {
  var today = new Date();
  var startDate = new Date(today);
  startDate.setDate(startDate.getDate() - (daysBack || 30));
  return await db.dailyLogs
    .where('date')
    .between(startDate.toISOString().split('T')[0], today.toISOString().split('T')[0], true, true)
    .reverse()
    .toArray();
}

async function getProfile() {
  var p = await db.profile.get(1);
  if (!p) {
    p = {
      id: 1,
      name: '',
      age: null,
      gender: 'female',
      sport: 'sambo',
      weight: null,
      height: null,
      goalWeight: null,
      goal: 'support',
      kneeIssue: true,
      city: 'Nizhny Tagil'
    };
    await db.profile.put(p);
  }
  return p;
}

async function updateProfile(field, value) {
  await db.profile.update(1, { [field]: value });
}

async function addMeal(meal) {
  return await db.meals.add({
    ...meal,
    date: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  });
}

async function getTodayMeals() {
  return await db.meals.where('date').equals(new Date().toISOString().split('T')[0]).toArray();
}

async function addWorkout(workout) {
  return await db.workouts.add({
    ...workout,
    date: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  });
}

async function getTodayWorkouts() {
  return await db.workouts.where('date').equals(new Date().toISOString().split('T')[0]).toArray();
}

console.log('📦 db.js готов (мульти-пользователь)');