var todayLog = null;
var profile = null;
var today = new Date();
var trainingPlan = {};
var selectedDay = '';
var selectedDayIndex = 0;
var isRestDay = false;
var weightChartInstance = null;
var kneeChartInstance = null;
var weatherData = null;
var myFoods = JSON.parse(localStorage.getItem('myFoods') || '{}');
var currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
var usersDB = JSON.parse(localStorage.getItem('usersDB') || '{}');

var dayKeys = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
var dayNames = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
var typeOptions = ['Силовая','Кросс','Кардио','Бег'];

function headerDate() {
  var m = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
  var d = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
  return today.getDate() + ' ' + m[today.getMonth()] + ', ' + d[today.getDay()];
}

// === АВТОРИЗАЦИЯ ===
var regGoal = '';
function showRegister() { document.getElementById('login-form').style.display = 'none'; document.getElementById('register-form').style.display = 'block'; document.getElementById('login-msg').textContent = ''; }
function showLogin() { document.getElementById('login-form').style.display = 'block'; document.getElementById('register-form').style.display = 'none'; document.getElementById('login-msg').textContent = ''; }
function selectRegGoal(goal, btn) { regGoal = goal; document.querySelectorAll('#register-form .goal-btn').forEach(function(b) { b.classList.remove('active'); }); btn.classList.add('active'); }

function login() {
  var u = document.getElementById('login-username').value.trim();
  var p = document.getElementById('login-password').value.trim();
  if (!u || !p) { document.getElementById('login-msg').textContent = 'Введи имя и пароль'; return; }
  if (!usersDB[u]) { document.getElementById('login-msg').textContent = 'Пользователь не найден'; return; }
  if (usersDB[u].password !== p) { document.getElementById('login-msg').textContent = 'Неверный пароль'; return; }
  currentUser = { username: u, id: usersDB[u].id, isNew: false };
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  localStorage.setItem('rememberedUser', JSON.stringify(currentUser));
  document.getElementById('screen-login').style.display = 'none'; document.getElementById('nav').style.display = 'flex';
  switchTab('today'); init();
}

function completeRegistration() {
  var name = document.getElementById('reg-name').value.trim();
  var birthdate = document.getElementById('reg-birthdate').value;
  var gender = document.getElementById('reg-gender').value;
  var sport = document.getElementById('reg-sport').value;
  var lifestyle = document.getElementById('reg-lifestyle').value;
  var weight = document.getElementById('reg-weight').value;
  var height = document.getElementById('reg-height').value;
  var password = document.getElementById('reg-password').value;
  var password2 = document.getElementById('reg-password2').value;
  var age = birthdate ? Math.floor((new Date() - new Date(birthdate)) / (365.25 * 24 * 60 * 60 * 1000)) : null;
  if (!name || !birthdate || !gender || !sport || !lifestyle || !weight || !height || !password || !password2 || !regGoal) {
    document.getElementById('login-msg').textContent = '⚠️ Заполни все поля со звёздочкой ⭐'; return;
  }
  if (password !== password2) { document.getElementById('login-msg').textContent = '⚠️ Пароли не совпадают'; return; }
  if (usersDB[name]) { document.getElementById('login-msg').textContent = '⚠️ Пользователь уже существует'; return; }
  var qualities = [];
  document.querySelectorAll('#register-form .type-tag.selected').forEach(function(t) { qualities.push(t.textContent.trim()); });
  var id = 'user_' + Date.now();
  usersDB[name] = { id: id, password: password, created: new Date().toISOString(), isNew: true };
  localStorage.setItem('usersDB', JSON.stringify(usersDB));
  currentUser = { username: name, id: id, isNew: true };
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  localStorage.setItem('rememberedUser', JSON.stringify(currentUser));
  var dbName = 'AthleteHub_' + id;
  var tempDB = new Dexie(dbName);
  tempDB.version(1).stores({ dailyLogs: 'date', meals: '++id, date', workouts: '++id, date', profile: 'id', measurements: 'date', monthlyTests: 'date', events: '++id' });
  tempDB.open().then(async function() {
    await tempDB.profile.put({ id: 1, name: name, birthdate: birthdate, age: age, gender: gender, sport: sport, lifestyle: lifestyle, weight: parseFloat(weight), height: parseInt(height), goalWeight: parseFloat(weight), goal: regGoal, qualities: qualities, city: 'Nizhny Tagil', kneeIssue: true });
    tempDB.close();
    document.getElementById('screen-login').style.display = 'none'; document.getElementById('nav').style.display = 'flex';
    switchTab('profile'); init();
  });
}

function logout() {
  localStorage.removeItem('rememberedUser');
  currentUser = null; localStorage.removeItem('currentUser');
  ['screen-today','screen-nutrition','screen-workouts','screen-analytics','screen-more','screen-knee','screen-measurements','screen-monthly','screen-events','screen-import','screen-profile'].forEach(function(id) {
    var el = document.getElementById(id); if (el) el.style.display = 'none';
  });
  document.getElementById('nav').style.display = 'none'; document.getElementById('screen-login').style.display = 'block'; showLogin();
}

// === ВОДА ===
function getWaterGoal() { return todayLog ? (todayLog.waterGoal || 2500) : 2500; }
function updateWaterUI() {
  if (!todayLog) return;
  var cur = todayLog.waterMl || 0, goal = getWaterGoal();
  var pct = goal > 0 ? Math.min(100, Math.round(cur / goal * 100)) : 0;
  var el = document.getElementById('water-progress'); if (el) el.style.width = pct + '%';
  el = document.getElementById('water-current'); if (el) el.textContent = cur + ' мл';
  el = document.getElementById('water-percent'); if (el) el.textContent = pct + '%';
  el = document.getElementById('water-goal-text'); if (el) el.textContent = 'Норма: ' + goal + ' мл';
  var gc = Math.ceil(goal / 250), fc = Math.floor(cur / 250);
  var cont = document.getElementById('water-glasses'); if (cont) { cont.innerHTML = '';
  for (var i = 0; i < gc; i++) { var g = document.createElement('div'); g.className = 'water-glass' + (i < fc ? ' filled' : ''); cont.appendChild(g); }}
}
async function addWater(ml) { if (!todayLog) return; todayLog.waterMl = (todayLog.waterMl || 0) + ml; await saveTodayLog(todayLog); updateWaterUI(); }
async function resetWater() { if (!todayLog) return; todayLog.waterMl = 0; await saveTodayLog(todayLog); updateWaterUI(); }

// === КОЛЕНО ===
function updateKneeUI() {
  if (!todayLog) return;
  var pain = todayLog.kneePain, el = document.getElementById('val-knee'), st = document.getElementById('knee-status');
  if (el) el.textContent = (pain === null || pain === undefined) ? '--/10' : pain + '/10';
  if (st) st.textContent = pain <= 2 ? '✅ Отлично' : pain <= 5 ? '⚠️ Терпимо' : pain > 5 ? '🔴 Сильно' : '';
}

function refreshUI() {
  var el = document.getElementById('val-sleep'); if (el) el.textContent = todayLog && todayLog.sleep ? todayLog.sleep + ' ч' : '--';
  el = document.getElementById('val-weight'); if (el) el.textContent = todayLog && todayLog.weight ? todayLog.weight + ' кг' : '--';
  updateWaterUI(); updateKneeUI();
  el = document.getElementById('quick-note'); if (el && todayLog) el.value = todayLog.quickNote || '';
  loadTodayWorkoutsOnMain();
  updateMainMacros();
}

// === МОДАЛКИ ===
function openModal(type) {
  if (!todayLog) return;
  var ov = document.createElement('div'); ov.className = 'modal-overlay show';
  ov.onclick = function(e) { if (e.target === ov) ov.remove(); };
  var title = '', ph = '', cv = '';
  if (type === 'sleep') { title = '😴 Часы сна'; ph = '7.5'; cv = todayLog.sleep || ''; }
  if (type === 'weight') { title = '⚖️ Вес'; ph = '78.2'; cv = todayLog.weight || ''; }
  if (type === 'knee') { title = '🦵 Боль в колене (0-10)'; cv = todayLog.kneePain !== null ? todayLog.kneePain : ''; }
  ov.innerHTML = '<div class="modal" onclick="event.stopPropagation()"><h3>'+title+'</h3><input class="input" id="modal-input" type="number" step="0.1" placeholder="'+ph+'" value="'+cv+'" autofocus><button class="btn-primary" id="modal-save">Сохранить</button></div>';
  document.body.appendChild(ov);
  setTimeout(function() { document.getElementById('modal-input').focus(); }, 100);
  document.getElementById('modal-save').onclick = async function() {
    var v = document.getElementById('modal-input').value;
    if (v !== '') {
      if (type === 'sleep') todayLog.sleep = parseFloat(v);
      if (type === 'weight') { todayLog.weight = parseFloat(v); updateProfile('weight', todayLog.weight); }
      if (type === 'knee') todayLog.kneePain = parseInt(v);
      await saveTodayLog(todayLog); refreshUI();
    }
    ov.remove();
  };
}

async function saveNote() {
  if (!todayLog) return;
  var inp = document.getElementById('quick-note'); todayLog.quickNote = inp.value.trim();
  await saveTodayLog(todayLog); var btn = inp.nextElementSibling;
  btn.textContent = '✅ Сохранено'; setTimeout(function() { btn.textContent = 'Сохранить'; }, 1500);
}

// === НАВИГАЦИЯ ===
function switchTab(name) {
  var nav = document.getElementById('nav'); if (nav) nav.style.display = 'flex';
  ['screen-today','screen-nutrition','screen-workouts','screen-analytics','screen-more','screen-knee','screen-measurements','screen-monthly','screen-events','screen-import','screen-profile'].forEach(function(id) {
    var el = document.getElementById(id); if (el) el.style.display = 'none';
  });
  var el = document.getElementById('screen-' + name); if (el) el.style.display = 'block';
  if (name === 'nutrition') loadMealsList();
  if (name === 'workouts') initWorkoutsScreen();
  if (name === 'analytics') loadAnalytics();
  if (name === 'profile') loadProfileUI();
  if (name === 'knee') loadKneeDiary();
  if (name === 'measurements') loadMeasurements();
  if (name === 'monthly') loadMonthlyTests();
  if (name === 'events') loadEvents();
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  var navId = (name === 'profile' || name === 'knee' || name === 'measurements' || name === 'monthly' || name === 'events' || name === 'import') ? 'nav-more' : 'nav-' + name;
  var navBtn = document.getElementById(navId); if (navBtn) navBtn.classList.add('active');
}

// === ПРОФИЛЬ ===
async function loadProfileUI() {
  var p = await getProfile(); if (!p) return;
  var el = document.getElementById('prof-name'); if (el) el.value = p.name || (currentUser ? currentUser.username : '') || '';
  el = document.getElementById('prof-age'); if (el) el.value = p.age || '';
  el = document.getElementById('prof-gender'); if (el) el.value = p.gender || 'female';
  el = document.getElementById('prof-sport'); if (el) el.value = p.sport || 'sambo';
  el = document.getElementById('prof-weight'); if (el) el.value = p.weight || '';
  el = document.getElementById('prof-height'); if (el) el.value = p.height || '';
  el = document.getElementById('prof-goal-weight'); if (el) el.value = p.goalWeight || '';
  document.querySelectorAll('.goal-btn').forEach(function(b) { b.classList.remove('active'); if (b.dataset.goal === p.goal) b.classList.add('active'); });
  if (currentUser) {
    var photo = localStorage.getItem('profilePhoto_' + currentUser.id);
    if (photo) { el = document.getElementById('profile-photo'); if (el) { el.src = photo; el.style.display = 'block'; } el = document.getElementById('profile-photo-placeholder'); if (el) el.style.display = 'none'; }
  }
  updateAutoCalculations();
}
function selectGoal(goal, btn) { document.querySelectorAll('.goal-btn').forEach(function(b) { b.classList.remove('active'); }); btn.classList.add('active'); updateProfile('goal', goal); }
function updateAutoCalculations() {
  var wEl = document.getElementById('prof-weight'); if (!wEl) return;
  var hEl = document.getElementById('prof-height'); if (!hEl) return;
  var aEl = document.getElementById('prof-age'); if (!aEl) return;
  var gEl = document.getElementById('prof-gender'); if (!gEl) return;
  var w = parseFloat(wEl.value) || 70, h = parseInt(hEl.value) || 170, age = parseInt(aEl.value) || 30, gender = gEl.value || 'female';
  var wnEl = document.getElementById('prof-water-norm'); if (wnEl) wnEl.textContent = Math.round(w * 33) + ' мл/день';
  var bmr = gender === 'male' ? Math.round(10*w + 6.25*h - 5*age + 5) : Math.round(10*w + 6.25*h - 5*age - 161);
  var bmrEl = document.getElementById('prof-bmr'); if (bmrEl) bmrEl.textContent = bmr + ' ккал';
}
async function saveProfile() {
  var nameEl = document.getElementById('prof-name'); var name = nameEl ? nameEl.value.trim() || (currentUser ? currentUser.username : '') : '';
  var ageEl = document.getElementById('prof-age'); var age = ageEl ? parseInt(ageEl.value) || null : null;
  var genderEl = document.getElementById('prof-gender'); var gender = genderEl ? genderEl.value : 'female';
  var sportEl = document.getElementById('prof-sport'); var sport = sportEl ? sportEl.value : 'sambo';
  var wEl = document.getElementById('prof-weight'); var w = wEl ? parseFloat(wEl.value) || null : null;
  var hEl = document.getElementById('prof-height'); var h = hEl ? parseInt(hEl.value) || null : null;
  var gwEl = document.getElementById('prof-goal-weight'); var gw = gwEl ? parseFloat(gwEl.value) || null : null;
  var goal = profile?.goal || 'support';
  await updateProfile('name', name); await updateProfile('age', age); await updateProfile('gender', gender);
  await updateProfile('sport', sport); await updateProfile('weight', w); await updateProfile('height', h);
  await updateProfile('goalWeight', gw); await updateProfile('goal', goal);
  if (w && todayLog) { todayLog.weight = w; todayLog.waterGoal = Math.round(w * 33); await saveTodayLog(todayLog); refreshUI(); }
  if (currentUser && currentUser.isNew) { currentUser.isNew = false; usersDB[currentUser.username].isNew = false; localStorage.setItem('usersDB', JSON.stringify(usersDB)); localStorage.setItem('currentUser', JSON.stringify(currentUser)); }
  updateAutoCalculations();
  alert('✅ Изменения сохранены!');
  setTimeout(function() { var el = document.getElementById('screen-profile'); if (el) el.style.display = 'none'; switchTab('today'); init(); }, 500);
}
function savePhoto() {
  var file = document.getElementById('photo-input').files[0]; if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    if (currentUser) localStorage.setItem('profilePhoto_' + currentUser.id, e.target.result);
    var el = document.getElementById('profile-photo'); if (el) { el.src = e.target.result; el.style.display = 'block'; }
    el = document.getElementById('profile-photo-placeholder'); if (el) el.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

// === ПИТАНИЕ ===
function openMealModal() {
  var ov = document.createElement('div'); ov.className = 'modal-overlay show';
  ov.onclick = function(e) { if (e.target === ov) ov.remove(); };
  var now = new Date(); var time = ('0'+now.getHours()).slice(-2) + ':' + ('0'+now.getMinutes()).slice(-2);
  ov.innerHTML = '<div class="modal" onclick="event.stopPropagation()" style="max-height:95vh;overflow-y:auto;padding-bottom:40px;"><h3>🍽️ Приём пищи</h3>' +
    '<div class="form-group"><label class="form-label">Тип приёма</label><select class="input" id="meal-type"><option value="breakfast">🌅 Завтрак</option><option value="snack">🍪 Перекус</option><option value="lunch">🥘 Обед</option><option value="dinner">🌙 Ужин</option><option value="preworkout">🏋️ Перед тренировкой</option><option value="postworkout">💪 После тренировки</option></select></div>' +
    '<div class="meal-tabs"><button class="meal-tab active" onclick="switchMealTab(\'search\')">🔍 Поиск</button><button class="meal-tab" onclick="switchMealTab(\'barcode\')">📱 Штрихкод</button><button class="meal-tab" onclick="switchMealTab(\'custom\')">✏️ Своё</button></div>' +
    '<div class="meal-tab-content" id="meal-tab-search"><input class="input" id="meal-search" placeholder="🔍 Название продукта..." oninput="searchFoodUI()"><div id="food-search-results" style="max-height:180px;overflow-y:auto;margin-bottom:6px;"></div></div>' +
    '<div class="meal-tab-content" id="meal-tab-barcode" style="display:none;"><div id="barcode-result" style="min-height:80px;"></div><input class="input" id="meal-barcode" type="text" placeholder="Или введи штрихкод вручную..." onchange="searchBarcode(this.value)" style="margin-top:6px;"></div>' +
    '<div class="meal-tab-content" id="meal-tab-custom" style="display:none;"><input class="input" id="meal-custom-name" placeholder="Название своего продукта"><div class="meas-grid"><div class="meas-item"><label>🔥 Ккал</label><input class="input" id="meal-custom-cals" type="number"></div><div class="meas-item"><label>🥩 Белки</label><input class="input" id="meal-custom-protein" type="number" step="0.1"></div><div class="meas-item"><label>🍞 Углеводы</label><input class="input" id="meal-custom-carbs" type="number" step="0.1"></div><div class="meas-item"><label>🧈 Жиры</label><input class="input" id="meal-custom-fat" type="number" step="0.1"></div></div><button class="btn-sm" onclick="saveCustomFood()">💾 Сохранить продукт</button><div id="custom-saved-msg"></div></div>' +
    '<div style="border-top:1px solid #2A2A2A;margin-top:10px;padding-top:10px;"><input class="input" id="meal-time" type="time" value="'+time+'"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><span style="color:#888;font-size:12px;">Выбрано:</span><span id="meal-selected-name" style="color:#A78BFA;font-weight:600;font-size:13px;">—</span></div><input class="input" id="meal-grams" type="number" step="1" placeholder="Граммы" value="100"><button class="btn-primary" style="width:100%;" id="meal-save-btn">💾 Сохранить приём</button></div></div>';
  document.body.appendChild(ov); window._selectedFood = null;
  setTimeout(function() { document.getElementById('meal-search').focus(); }, 100);
  document.getElementById('meal-save-btn').onclick = async function() {
    if (!window._selectedFood) { alert('Выбери продукт!'); return; }
    var grams = parseFloat(document.getElementById('meal-grams').value) || 100;
    var sf = window._selectedFood;
    var protein = Math.round(sf.p * grams / 100 * 10) / 10;
    var carbs = Math.round(sf.c * grams / 100 * 10) / 10;
    var fat = Math.round(sf.f * grams / 100 * 10) / 10;
    var cals = Math.round(sf.cal * grams / 100);
    var type = document.getElementById('meal-type').value;
    var typeNames = { breakfast: '🌅 Завтрак', snack: '🍪 Перекус', lunch: '🥘 Обед', dinner: '🌙 Ужин', preworkout: '🏋️ Перед тренировкой', postworkout: '💪 После тренировки' };
    await addMeal({ time: document.getElementById('meal-time').value, type: type, description: typeNames[type] + ': ' + sf.name + ' (' + grams + 'г)', protein: protein, carbs: carbs, fat: fat, calories: cals });
    ov.remove(); await loadMealsList(); updateMainMacros();
  };
}
function switchMealTab(tab) {
  document.querySelectorAll('.meal-tab').forEach(function(t) { t.classList.remove('active'); }); event.target.classList.add('active');
  var el = document.getElementById('meal-tab-search'); if (el) el.style.display = tab === 'search' ? 'block' : 'none';
  el = document.getElementById('meal-tab-barcode'); if (el) el.style.display = tab === 'barcode' ? 'block' : 'none';
  el = document.getElementById('meal-tab-custom'); if (el) el.style.display = tab === 'custom' ? 'block' : 'none';
  if (tab === 'barcode') startBarcodeScanner();
}
function searchFoodUI() {
  var q = document.getElementById('meal-search').value; var cont = document.getElementById('food-search-results'); if (!cont) return;
  if (q.length < 2) { cont.innerHTML = ''; return; }
  var results = searchFood(q); if (results.length === 0) { cont.innerHTML = '<p class="muted">Ничего не найдено</p>'; return; }
  cont.innerHTML = results.map(function(r) { return '<div onclick="selectFood(\''+r.name+'\','+r.cal+','+r.p+','+r.c+','+r.f+')" style="background:#111;padding:8px;border-radius:6px;margin-bottom:4px;cursor:pointer;border:1px solid #222;"><span style="font-weight:600;">'+r.name+'</span> <span style="color:#888;font-size:11px;">'+(r.brand||'')+'</span><br><span style="font-size:11px;color:#A78BFA;">🔥'+r.cal+' | 🥩'+r.p+' | 🍞'+r.c+' | 🧈'+r.f+'</span></div>'; }).join('');
}
function selectFood(name, cal, p, c, f) { window._selectedFood = { name: name, cal: cal, p: p, c: c, f: f }; document.getElementById('meal-selected-name').textContent = name + ' (🔥' + cal + ' ккал)'; document.getElementById('food-search-results').innerHTML = '<p style="color:#4ADE80;">✅ Выбрано: ' + name + '</p>'; }
function startBarcodeScanner() {
  var container = document.getElementById('barcode-result'); if (!container) return;
  container.innerHTML = '<div id="qr-reader" style="width:100%;max-width:300px;margin:0 auto;"></div>';
  setTimeout(function() {
    if (typeof Html5Qrcode === 'undefined') { container.innerHTML = '<p class="muted">Камера не поддерживается</p>'; return; }
    try { var scanner = new Html5Qrcode("qr-reader"); scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 120 } }, function(decodedText) { searchBarcode(decodedText); scanner.stop(); }, function() {}).catch(function() { container.innerHTML = '<p class="muted">Камера недоступна</p>'; }); } catch(e) { container.innerHTML = '<p class="muted">Ошибка камеры</p>'; }
  }, 300);
}
function searchBarcode(code) {
  if (!code || code.length < 5) return; var cont = document.getElementById('barcode-result'); if (!cont) return;
  var found = null; Object.keys(foodDB).forEach(function(name) { if (foodDB[name].barcode === code) found = { name: name, ...foodDB[name] }; });
  if (found) { cont.innerHTML = '<div style="background:#0D2A1A;padding:8px;border-radius:6px;"><span style="color:#4ADE80;">✅ '+found.name+'</span><br><span style="font-size:11px;">🔥'+found.cal+' | 🥩'+found.p+' | 🍞'+found.c+' | 🧈'+found.f+'</span><br><button class="btn-sm" style="margin-top:4px;" onclick="selectFood(\''+found.name+'\','+found.cal+','+found.p+','+found.c+','+found.f+')">Выбрать</button></div>'; }
  else { cont.innerHTML = '<p class="muted">Не найдено. Добавь через ✏️ Своё</p>'; }
}
function saveCustomFood() {
  var name = document.getElementById('meal-custom-name').value.trim(); if (!name) { alert('Введи название!'); return; }
  var cals = parseInt(document.getElementById('meal-custom-cals').value) || 0;
  var protein = parseFloat(document.getElementById('meal-custom-protein').value) || 0;
  var carbs = parseFloat(document.getElementById('meal-custom-carbs').value) || 0;
  var fat = parseFloat(document.getElementById('meal-custom-fat').value) || 0;
  myFoods[name] = { cal: cals, p: protein, c: carbs, f: fat, brand: 'Моё' }; localStorage.setItem('myFoods', JSON.stringify(myFoods));
  foodDB[name] = { cal: cals, p: protein, c: carbs, f: fat, brand: 'Моё' };
  document.getElementById('custom-saved-msg').innerHTML = '<p style="color:#4ADE80;">✅ Сохранено!</p>'; selectFood(name, cals, protein, carbs, fat);
}
async function loadMealsList() {
  var meals = await getTodayMeals(); var cont = document.getElementById('meals-list'); if (!cont) return;
  if (meals.length === 0) { cont.innerHTML = '<p class="muted">Нет записей</p>'; }
  else { cont.innerHTML = meals.map(function(m) { return '<div class="meal-card"><button class="meal-delete" onclick="deleteMeal('+m.id+')">✕</button><div class="meal-time">🕐 '+m.time+'</div><div class="meal-desc">'+m.description+'</div><div class="meal-macros"><span>🔥 '+m.calories+' ккал</span><span>🥩 '+m.protein+' г</span><span>🍞 '+m.carbs+' г</span><span>🧈 '+m.fat+' г</span></div></div>'; }).join(''); }
  updateNutritionTotals(meals);
}
async function deleteMeal(id) { await db.meals.delete(id); await loadMealsList(); updateMainMacros(); }
function updateNutritionTotals(meals) {
  var c = 0, p = 0, cb = 0, f = 0;
  meals.forEach(function(m) { c += m.calories || 0; p += m.protein || 0; cb += m.carbs || 0; f += m.fat || 0; });
  var normCals = 2000;
  var normProtein = Math.round((profile?.weight || 70) * 1.5);
  var normCarbs = 200;
  var normFat = 60;
  var pctC = Math.min(100, Math.round(c / normCals * 100));
  var el = document.getElementById('nutr-cals-text'); if (el) el.textContent = Math.round(c) + ' / ' + normCals + ' ккал';
  el = document.getElementById('nutr-cals-bar'); if (el) el.style.width = pctC + '%';
  var pctP = Math.min(100, Math.round(p / normProtein * 100));
  el = document.getElementById('nutr-protein-text'); if (el) el.textContent = Math.round(p) + ' / ' + normProtein + ' г';
  el = document.getElementById('nutr-protein-bar'); if (el) el.style.width = pctP + '%';
  var pctCb = Math.min(100, Math.round(cb / normCarbs * 100));
  el = document.getElementById('nutr-carbs-text'); if (el) el.textContent = Math.round(cb) + ' / ' + normCarbs + ' г';
  el = document.getElementById('nutr-carbs-bar'); if (el) el.style.width = pctCb + '%';
  var pctF = Math.min(100, Math.round(f / normFat * 100));
  el = document.getElementById('nutr-fat-text'); if (el) el.textContent = Math.round(f) + ' / ' + normFat + ' г';
  el = document.getElementById('nutr-fat-bar'); if (el) el.style.width = pctF + '%';
}

async function updateMainMacros() {
  var meals = await getTodayMeals();
  var c = 0, p = 0, cb = 0, f = 0;
  meals.forEach(function(m) { c += m.calories || 0; p += m.protein || 0; cb += m.carbs || 0; f += m.fat || 0; });
  var normCals = 2000;
  var normProtein = Math.round((profile?.weight || 70) * 1.5);
  var normCarbs = 200;
  var normFat = 60;
  var pctC = Math.min(100, Math.round(c / normCals * 100));
  document.getElementById('main-cals-text').textContent = Math.round(c) + ' / ' + normCals + ' ккал';
  document.getElementById('main-cals-bar').style.width = pctC + '%';
  var pctP = Math.min(100, Math.round(p / normProtein * 100));
  document.getElementById('main-protein-text').textContent = Math.round(p) + ' / ' + normProtein + ' г';
  document.getElementById('main-protein-bar').style.width = pctP + '%';
  var pctCb = Math.min(100, Math.round(cb / normCarbs * 100));
  document.getElementById('main-carbs-text').textContent = Math.round(cb) + ' / ' + normCarbs + ' г';
  document.getElementById('main-carbs-bar').style.width = pctCb + '%';
  var pctF = Math.min(100, Math.round(f / normFat * 100));
  document.getElementById('main-fat-text').textContent = Math.round(f) + ' / ' + normFat + ' г';
  document.getElementById('main-fat-bar').style.width = pctF + '%';
}
// === ТРЕНИРОВКИ ===
function initWorkoutsScreen() { var todayIdx = (today.getDay() + 6) % 7; selectedDayIndex = todayIdx; selectedDay = dayKeys[selectedDayIndex]; loadTrainingPlan(); renderWeekSelector(); renderWorkoutEditor(); }
function loadTrainingPlan() { var saved = localStorage.getItem('trainingPlan'); if (saved) { trainingPlan = JSON.parse(saved); } if (!trainingPlan[selectedDay]) { trainingPlan[selectedDay] = { restDay: false, workout1: { time: '08:00', types: ['Силовая'], exercises: [], runDistance: '', runPace: '', runPulse: '', feelingBefore: null, effort: null, feelingAfter: null, notes: '', skipped: false }, workout2: { time: '17:00', types: ['Бег'], exercises: [], runDistance: '', runPace: '', runPulse: '', feelingBefore: null, effort: null, feelingAfter: null, notes: '', skipped: false } }; } isRestDay = trainingPlan[selectedDay].restDay || false; }
function toggleRestDay() { isRestDay = document.getElementById('rest-day-check').checked; trainingPlan[selectedDay].restDay = isRestDay; renderWeekSelector(); renderWorkoutEditor(); }
function renderWeekSelector() { var cont = document.getElementById('week-selector'); var todayIdx = (today.getDay() + 6) % 7; var saved = localStorage.getItem('trainingPlan'); var plan = saved ? JSON.parse(saved) : {}; cont.innerHTML = dayKeys.map(function(key, idx) { var cls = 'week-day-btn'; if (idx === selectedDayIndex) cls += ' active'; if (idx === todayIdx) cls += ' today'; if (plan[key]?.restDay) cls += ' rest'; return '<button class="'+cls+'" onclick="selectDay('+idx+')">'+dayNames[idx]+'</button>'; }).join(''); }
function selectDay(idx) { selectedDayIndex = idx; selectedDay = dayKeys[idx]; loadTrainingPlan(); isRestDay = trainingPlan[selectedDay].restDay || false; document.getElementById('rest-day-check').checked = isRestDay; renderWeekSelector(); renderWorkoutEditor(); }
function renderWorkoutEditor() {
  var plan = trainingPlan[selectedDay]; var cont = document.getElementById('workouts-container');
  if (isRestDay) { cont.innerHTML = '<div class="card"><p style="text-align:center;color:#888;padding:20px;">🛌 День отдыха</p></div>'; return; }
  var html = '';
  [1, 2].forEach(function(wnum) { var wk = 'workout' + wnum, w = plan[wk]; html += '<div class="workout-block' + (w.skipped ? ' skipped' : '') + '"><div class="workout-header-row"><span class="workout-num">🏋️ Тренировка ' + wnum + '</span><input type="time" value="' + (w.time || '') + '" onchange="updateWField(\'' + wk + '\',\'time\',this.value)" style="background:#0A0A0A;border:1px solid #222;color:#fff;border-radius:6px;padding:4px 8px;font-family:inherit;"></div><div class="card-label">📋 Тип</div><div class="type-tags">'; typeOptions.forEach(function(t) { html += '<button class="type-tag' + (w.types && w.types.indexOf(t) !== -1 ? ' selected' : '') + '" onclick="toggleType(\'' + wk + '\',\'' + t + '\')">' + t + '</button>'; }); html += '</div><div class="run-fields"><input type="number" step="0.1" placeholder="Км" value="' + (w.runDistance || '') + '" onchange="updateWField(\'' + wk + '\',\'runDistance\',this.value)"><input type="text" placeholder="Темп" value="' + (w.runPace || '') + '" onchange="updateWField(\'' + wk + '\',\'runPace\',this.value)"><input type="number" placeholder="Пульс" value="' + (w.runPulse || '') + '" onchange="updateWField(\'' + wk + '\',\'runPulse\',this.value)"></div><div class="card-label">💪 Упражнения</div>'; if (w.exercises) w.exercises.forEach(function(ex, i) { html += '<div class="exercise-row"><input class="ex-name" placeholder="Упражнение" value="'+(ex.name||'')+'" onchange="updateEx(\''+wk+'\','+i+',\'name\',this.value)"><input class="ex-sets" type="number" placeholder="Подх" value="'+(ex.sets||'')+'" onchange="updateEx(\''+wk+'\','+i+',\'sets\',this.value)"><input class="ex-reps" type="number" placeholder="Повт" value="'+(ex.reps||'')+'" onchange="updateEx(\''+wk+'\','+i+',\'reps\',this.value)"><input class="ex-weight" type="number" step="0.5" placeholder="Кг" value="'+(ex.weight||'')+'" onchange="updateEx(\''+wk+'\','+i+',\'weight\',this.value)"><button style="background:none;border:none;color:#F87171;cursor:pointer;" onclick="removeEx(\''+wk+'\','+i+')">✕</button></div>'; }); html += '<button class="add-ex-btn" onclick="addEx(\'' + wk + '\')">+ Упражнение</button><div class="card-label">📝 Заметки</div><input class="input" placeholder="Заметки..." value="'+(w.notes||'')+'" onchange="updateWField(\''+wk+'\',\'notes\',this.value)"><div class="card-label">❤️ До</div><div class="feeling-row">'; for (var i=1;i<=10;i++) html += '<button class="feeling-btn'+(w.feelingBefore===i?' selected':'')+'" onclick="setFeelingVal(\''+wk+'\',\'feelingBefore\','+i+')">'+i+'</button>'; html += '</div><div class="card-label">🔥 Выложилась</div><div class="feeling-row">'; for (var i=1;i<=10;i++) html += '<button class="feeling-btn'+(w.effort===i?' selected':'')+'" onclick="setFeelingVal(\''+wk+'\',\'effort\','+i+')">'+i+'</button>'; html += '</div><div class="card-label">😊 После</div><div class="feeling-row">'; for (var i=1;i<=10;i++) html += '<button class="feeling-btn'+(w.feelingAfter===i?' selected':'')+'" onclick="setFeelingVal(\''+wk+'\',\'feelingAfter\','+i+')">'+i+'</button>'; html += '</div><label class="skip-label"><input type="checkbox" '+(w.skipped?' checked':'')+' onchange="toggleSkip(\''+wk+'\',this.checked)"> ⏭️ Пропущено</label></div>'; });
  cont.innerHTML = html;
}
function toggleType(wk, type) { var w = trainingPlan[selectedDay][wk]; if (!w.types) w.types = []; var i = w.types.indexOf(type); if (i === -1) w.types.push(type); else w.types.splice(i, 1); renderWorkoutEditor(); }
function updateWField(wk, f, v) { trainingPlan[selectedDay][wk][f] = v; }
function addEx(wk) { trainingPlan[selectedDay][wk].exercises.push({ name: '', sets: '', reps: '', weight: '' }); renderWorkoutEditor(); }
function updateEx(wk, i, f, v) { trainingPlan[selectedDay][wk].exercises[i][f] = v; }
function removeEx(wk, i) { trainingPlan[selectedDay][wk].exercises.splice(i, 1); renderWorkoutEditor(); }
function setFeelingVal(wk, f, v) { trainingPlan[selectedDay][wk][f] = v; renderWorkoutEditor(); }
function toggleSkip(wk, v) { trainingPlan[selectedDay][wk].skipped = v; renderWorkoutEditor(); }
function saveTrainingPlan() { localStorage.setItem('trainingPlan', JSON.stringify(trainingPlan)); alert('✅ План сохранён!'); loadTodayWorkoutsOnMain(); }
function loadTodayWorkoutsOnMain() { var todayIdx = (today.getDay() + 6) % 7, todayKey = dayKeys[todayIdx]; var saved = localStorage.getItem('trainingPlan'), plan = saved ? JSON.parse(saved) : {}; var dp = plan[todayKey], cont = document.getElementById('today-workouts-list'); if (!dp || dp.restDay) { cont.innerHTML = '<p class="muted">🛌 День отдыха</p>'; return; } var html = ''; [1, 2].forEach(function(wnum) { var w = dp['workout' + wnum]; if (!w || w.skipped) return; var ts = w.types ? w.types.join(' + ') : (w.type || ''); if (!ts) return; html += '<div class="workout-block"><div class="workout-header-row"><span class="workout-num">🏋️ ' + wnum + '</span><span style="font-size:12px;color:#888;">' + (w.time || '') + '</span></div><div style="font-size:14px;font-weight:600;">' + ts + '</div>'; if (ts.indexOf('Бег') !== -1) { html += '<div style="font-size:11px;color:#7AB8E0;">'; if (w.runDistance) html += '🏃 ' + w.runDistance + ' км '; if (w.runPace) html += '⏱ ' + w.runPace + ' '; if (w.runPulse) html += '❤️ ' + w.runPulse + ' уд/мин'; html += '</div>'; } if (w.exercises && w.exercises.length > 0) { html += '<div style="font-size:11px;color:#888;">'; w.exercises.forEach(function(ex) { if (ex.name) html += ex.name + (ex.sets ? ' ' + ex.sets + '×' + (ex.reps || '') : '') + (ex.weight ? ' ' + ex.weight + 'кг' : '') + '<br>'; }); html += '</div>'; } if (w.notes) html += '<div style="font-size:11px;color:#666;">📝 ' + w.notes + '</div>'; html += '</div>'; }); cont.innerHTML = html || '<p class="muted">План не загружен</p>'; }

// === АНАЛИТИКА ===
async function loadAnalytics() { await loadWeightChart(); await loadWeeklyStats(); await loadExerciseProgress(); }
async function loadWeightChart() { var logs = await getLogsRange(30); logs = logs.filter(function(l) { return l.weight; }); if (logs.length === 0) return; var canvas = document.getElementById('weightChart'); if (!canvas) return; var ctx = canvas.getContext('2d'); if (weightChartInstance) weightChartInstance.destroy(); weightChartInstance = new Chart(ctx, { type: 'line', data: { labels: logs.map(function(l){return l.date.slice(5);}), datasets: [{ data: logs.map(function(l){return l.weight;}), borderColor: '#A78BFA', backgroundColor: 'rgba(167,139,250,0.1)', fill: true, tension: 0.3, pointRadius: 3, pointBackgroundColor: '#A78BFA', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#666', font: { size: 10 } }, grid: { color: '#1A1A1A' } }, y: { ticks: { color: '#666', font: { size: 10 } }, grid: { color: '#1A1A1A' } } } } }); }
async function loadWeeklyStats() { var saved = localStorage.getItem('trainingPlan'), plan = saved ? JSON.parse(saved) : {}; var wc = 0, fb = [], fa = [], ef = []; var todayIdx = (today.getDay() + 6) % 7; for (var d = 0; d < 7; d++) { var dp = plan[dayKeys[(todayIdx - d + 7) % 7]]; if (!dp || dp.restDay) continue; [1, 2].forEach(function(wnum) { var w = dp['workout' + wnum]; if (w && !w.skipped && (w.type || (w.types && w.types.length > 0))) { wc++; if (w.feelingBefore) fb.push(w.feelingBefore); if (w.feelingAfter) fa.push(w.feelingAfter); if (w.effort) ef.push(w.effort); } }); } var el = document.getElementById('stat-workouts'); if (el) el.textContent = wc; el = document.getElementById('stat-avg-feeling'); if (el) el.textContent = fb.length ? Math.round(fb.reduce(function(a,b){return a+b;})/fb.length*10)/10+'/10' : '--'; el = document.getElementById('stat-avg-sleep'); if (el) el.textContent = fa.length ? Math.round(fa.reduce(function(a,b){return a+b;})/fa.length*10)/10+'/10' : '--'; el = document.getElementById('stat-avg-water'); if (el) el.textContent = ef.length ? Math.round(ef.reduce(function(a,b){return a+b;})/ef.length*10)/10+'/10' : '--'; }
async function loadExerciseProgress() { var saved = localStorage.getItem('trainingPlan'), plan = saved ? JSON.parse(saved) : {}, allEx = {}, cont = document.getElementById('exercise-progress'); if (!cont) return; dayKeys.forEach(function(key) { var dp = plan[key]; if (!dp) return; [1,2].forEach(function(wnum) { var w = dp['workout'+wnum]; if (!w || !w.exercises) return; w.exercises.forEach(function(ex) { if (!ex.name) return; var nm = ex.name.toLowerCase(); if (!allEx[nm]) allEx[nm]={dn:ex.name,mr:0,ms:0,mw:0}; if (parseInt(ex.reps)>allEx[nm].mr) allEx[nm].mr=parseInt(ex.reps)||0; if (parseInt(ex.sets)>allEx[nm].ms) allEx[nm].ms=parseInt(ex.sets)||0; if (parseFloat(ex.weight)>allEx[nm].mw) allEx[nm].mw=parseFloat(ex.weight)||0; }); }); }); var html = ''; Object.keys(allEx).forEach(function(k){var e=allEx[k];html+='<div class="progress-ex"><div class="progress-ex-name">💪 '+e.dn+'</div><div class="progress-ex-detail">';if(e.mr>0)html+='Повторов: '+e.mr+' | ';if(e.ms>0)html+='Подходов: '+e.ms+' | ';if(e.mw>0)html+='Вес: '+e.mw+' кг';if(!e.mr&&!e.ms&&!e.mw)html+='Нет данных';html+='</div></div>';}); cont.innerHTML = html || '<p class="muted">Нет данных</p>'; }

// === КОЛЕНО ===
async function loadKneeDiary() { var logs = await getLogsRange(30); var labels = [], data = []; logs.forEach(function(l) { if (l.kneePain !== null && l.kneePain !== undefined) { labels.push(l.date.slice(5)); data.push(l.kneePain); } }); var canvas = document.getElementById('kneeChart'); if (!canvas) return; var ctx = canvas.getContext('2d'); if (kneeChartInstance) kneeChartInstance.destroy(); if (data.length > 0) { kneeChartInstance = new Chart(ctx, { type: 'line', data: { labels: labels, datasets: [{ data: data, borderColor: '#F87171', backgroundColor: 'rgba(248,113,113,0.1)', fill: true, tension: 0.3, pointRadius: 4, pointBackgroundColor: '#F87171', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#666' }, grid: { color: '#1A1A1A' } }, y: { min: 0, max: 10, ticks: { stepSize: 1, color: '#666' }, grid: { color: '#1A1A1A' } } } } }); } var el = document.getElementById('knee-today-val'); if (el) el.textContent = todayLog && todayLog.kneePain !== null ? todayLog.kneePain + '/10' : '--/10'; el = document.getElementById('knee-swell-check'); if (el) el.checked = todayLog && todayLog.kneeSwelling || false; el = document.getElementById('knee-note'); if (el) el.value = todayLog && todayLog.kneeNote || ''; }
async function saveKneeSwell() { if (!todayLog) return; todayLog.kneeSwelling = document.getElementById('knee-swell-check').checked; await saveTodayLog(todayLog); }
async function saveKneeNote() { if (!todayLog) return; todayLog.kneeNote = document.getElementById('knee-note').value.trim(); await saveTodayLog(todayLog); }

// === ЗАМЕРЫ ===
async function loadMeasurements() { var all = await db.measurements.orderBy('date').reverse().toArray(); var el = document.getElementById('meas-date'); if (el) el.value = today.toISOString().split('T')[0]; var hist = document.getElementById('meas-history'); if (!hist) return; if (all.length === 0) { hist.innerHTML = '<p class="muted">Нет замеров</p>'; return; } hist.innerHTML = all.map(function(m) { var p = []; if (m.biceps) p.push('💪 '+m.biceps); if (m.thigh) p.push('🦵 '+m.thigh); if (m.waist) p.push('📏 '+m.waist); if (m.hips) p.push('🍑 '+m.hips); if (m.calf) p.push('🦵г '+m.calf); return '<div class="meas-history-item"><div class="meas-history-date">📅 '+m.date+'</div><div class="meas-history-vals">'+p.join(' | ')+' см</div></div>'; }).join(''); }
async function saveMeasurement() { var m = { date: document.getElementById('meas-date').value, biceps: parseFloat(document.getElementById('meas-biceps').value)||null, thigh: parseFloat(document.getElementById('meas-thigh').value)||null, waist: parseFloat(document.getElementById('meas-waist').value)||null, hips: parseFloat(document.getElementById('meas-hips').value)||null, calf: parseFloat(document.getElementById('meas-calf').value)||null }; await db.measurements.put(m); alert('✅ Сохранено!'); loadMeasurements(); }

// === ТЕСТ ===
async function loadMonthlyTests() { var all = await db.monthlyTests.orderBy('date').reverse().toArray(); var el = document.getElementById('test-date'); if (el) el.value = today.toISOString().split('T')[0]; var hist = document.getElementById('test-history'); if (!hist) return; if (all.length === 0) { hist.innerHTML = '<p class="muted">Нет тестов</p>'; return; } hist.innerHTML = all.map(function(t) { var p = []; if (t.pullups) p.push('Подтягивания: '+t.pullups); if (t.pushups) p.push('Отжимания: '+t.pushups); if (t.squats) p.push('Приседания: '+t.squats); if (t.plank) p.push('Планка: '+t.plank+'с'); if (t.run1k) p.push('1км: '+t.run1k); if (t.run5k) p.push('5км: '+t.run5k); return '<div class="meas-history-item"><div class="meas-history-date">📅 '+t.date+'</div><div class="meas-history-vals">'+p.join(' | ')+'</div></div>'; }).join(''); }
async function saveMonthlyTest() { var t = { date: document.getElementById('test-date').value, pullups: parseInt(document.getElementById('test-pullups').value)||null, pushups: parseInt(document.getElementById('test-pushups').value)||null, squats: parseInt(document.getElementById('test-squats').value)||null, plank: parseInt(document.getElementById('test-plank').value)||null, run1k: document.getElementById('test-run1k').value||null, run5k: document.getElementById('test-run5k').value||null }; await db.monthlyTests.put(t); alert('✅ Сохранено!'); loadMonthlyTests(); }

// === СТАРТЫ ===
async function loadEvents() { var events = await db.events.orderBy('date').toArray(); var cont = document.getElementById('events-list'); if (!cont) return; if (events.length === 0) { cont.innerHTML = '<p class="muted">Нет стартов</p>'; return; } var now = new Date(); now.setHours(0,0,0,0); cont.innerHTML = events.map(function(e) { var d = new Date(e.date); d.setHours(0,0,0,0); var left = Math.ceil((d - now) / 86400000); return '<div class="event-card"><button class="event-delete" onclick="deleteEvent('+e.id+')">✕</button><div class="event-name">🏅 '+e.name+'</div><div class="event-info">📅 '+e.date+' | '+ (e.distance||'') +' | 🎯 '+ (e.goal||'') +'</div><div class="event-countdown">'+(left>0?'⏳ '+left+' дней':left===0?'🎯 СЕГОДНЯ':'✅ Завершён')+'</div></div>'; }).join(''); }
async function saveEvent() { var n = document.getElementById('event-name').value.trim(); var d = document.getElementById('event-date').value; if (!n || !d) { alert('Введи название и дату!'); return; } await db.events.add({ name: n, date: d, distance: document.getElementById('event-distance').value, goal: document.getElementById('event-goal').value }); document.getElementById('event-name').value = ''; document.getElementById('event-distance').value = ''; document.getElementById('event-goal').value = ''; alert('✅ Добавлен!'); loadEvents(); }
async function deleteEvent(id) { await db.events.delete(id); loadEvents(); }

// === ИМПОРТ ===
function handleHealthImport(event) { var file = event.target.files[0]; if (!file) return; var reader = new FileReader(); reader.onload = function(e) { var doc = new DOMParser().parseFromString(e.target.result, 'text/xml'); var workouts = doc.querySelectorAll('Workout'); var result = document.getElementById('import-result'); if (!result) return; result.innerHTML = '<p>📊 Найдено тренировок: <b>' + workouts.length + '</b></p>'; if (workouts.length > 0) { var html = ''; workouts.forEach(function(w) { html += '<div style="margin-bottom:4px;">'+ (w.getAttribute('workoutActivityType')||'').replace('HKWorkoutActivityType','') +' | '+ Math.round((parseFloat(w.getAttribute('duration'))||0)/60) +' мин | '+ Math.round(parseFloat(w.getAttribute('totalEnergyBurned'))||0) +' ккал</div>'; }); result.innerHTML += '<div style="font-size:11px;color:#888;margin-top:8px;">'+html+'</div>'; } }; reader.readAsText(file); }

// === ПОГОДА ===
async function loadWeather() { weatherData = await getWeather(profile?.city || 'Nizhny Tagil'); if (weatherData) { var el = document.getElementById('weather-card'); if (el) el.style.display = 'block'; el = document.getElementById('weather-icon'); if (el) el.textContent = weatherData.temp > 25 ? '🔥' : weatherData.temp > 15 ? '☀️' : weatherData.temp > 5 ? '⛅' : '🌥️'; el = document.getElementById('weather-temp'); if (el) el.textContent = weatherData.temp + '°C'; el = document.getElementById('weather-desc'); if (el) el.textContent = weatherData.desc + ' | 💧 ' + weatherData.humidity + '%'; } }

// === ИНИТ ===
async function init() {
  if (!currentUser || !currentUser.id) { document.getElementById('screen-login').style.display = 'block'; return; }
  document.getElementById('nav').style.display = 'flex';
  ['screen-nutrition','screen-workouts','screen-analytics','screen-more','screen-profile'].forEach(function(id) { var el = document.getElementById(id); if (el) el.style.display = 'none'; });
  todayLog = await initDB(); profile = await getProfile();
  if (!todayLog.weight && profile.weight) todayLog.weight = profile.weight;
  if (!todayLog.waterGoal && profile.weight) todayLog.waterGoal = Math.round(profile.weight * 33);
  await saveTodayLog(todayLog);
  document.getElementById('header-date').textContent = headerDate(); refreshUI();
  setTimeout(function() { updateMainMacros(); }, 500);
  var ai = document.getElementById('ai-text'); ai.textContent = '✨ Привет, ' + (profile.name || (currentUser ? currentUser.username : '')) + '! Внеси данные.';
  try { var brief = await getDailyBriefing({ weight: todayLog.weight, sleepHours: todayLog.sleep, kneePain: todayLog.kneePain, waterPercent: getWaterGoal()>0?Math.round((todayLog.waterMl||0)/getWaterGoal()*100):0 }); if (brief) ai.textContent = brief; } catch(e) {}
  setTimeout(function() { loadWeather(); }, 1000);
}

document.addEventListener('DOMContentLoaded', function() {
  var remembered = JSON.parse(localStorage.getItem('rememberedUser') || 'null');
  if (remembered && remembered.id) {
    currentUser = remembered;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    document.getElementById('screen-login').style.display = 'none';
    document.getElementById('nav').style.display = 'flex';
    document.getElementById('screen-today').style.display = 'block';
    init();
  } else if (currentUser && currentUser.id) {
    document.getElementById('screen-login').style.display = 'none';
    document.getElementById('nav').style.display = 'flex';
    document.getElementById('screen-today').style.display = 'block';
    init();
  } else {
    document.getElementById('screen-login').style.display = 'block';
    document.getElementById('nav').style.display = 'none';
  }
});