// ===== GOOGLE GEMINI AI — ПОЛНЫЙ АССИСТЕНТ =====

const KEY = 'AQ.Ab8RN6KyeFtUOK_0VCZgJuA01UDm_z22of4RHeBNmv4lyA65Lw';

async function askGemini(prompt) {
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${KEY}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 600 } }) }
    );
    const d = await r.json();
    return d.candidates[0].content.parts[0].text;
  } catch(e) { console.error('Gemini error:', e); return null; }
}

// === БРИФИНГ ===
async function getDailyBriefing(data) {
  return await askGemini(
    `Ты персональный тренер. Дай брифинг (3-5 предложений) на русском. Вес=${data.weight||'?'}кг, цель=${data.goalWeight||'?'}кг, сон=${data.sleepHours||'?'}ч, вода=${data.waterPercent||0}%, колено=${data.kneePain||'?'}/10, тренировки=${data.workouts||'нет'}, погода=${data.weather||'?'}. Говори на "ты", дружелюбно, с эмодзи. Если мало данных — просто поприветствуй.`
  );
}

// === АНАЛИЗ ПАТТЕРНОВ ===
async function analyzeOptimalProtocol(greatDays, badDays, profile) {
  return await askGemini(
    `Ты спортивный аналитик. Вес=${profile.weight}кг, цель=${profile.goal}. Отличные дни (самочувствие 8+/10): ${JSON.stringify(greatDays.slice(0,5))}. Плохие дни (4-/10): ${JSON.stringify(badDays.slice(0,5))}. Найди 3-4 отличия. Что делала в отличные дни иначе? Ответь кратко на русском, 4-5 предложений, с эмодзи.`
  );
}

// === ПИТАНИЕ ДО/ПОСЛЕ ТРЕНИ ===
async function getNutritionAdvice(workout, lastMeal, weight, kneePain) {
  return await askGemini(
    `Ты спорт-нутрициолог. Атлет ${weight}кг, колено ${kneePain}/10. Тренировка: ${workout.type||workout.types?.join('+')} в ${workout.time}, выложилась ${workout.effort}/10. Последний приём: ${lastMeal?.time||'?'} - ${lastMeal?.desc||'?'}. Что съесть до и после? Конкретные продукты и граммовки. 3 предложения на русском.`
  );
}

// === ВИТАМИНЫ ===
async function getVitaminAdvice(deficits, weight) {
  return await askGemini(
    `Ты нутрициолог. Атлет ${weight}кг. Дефициты: ${JSON.stringify(deficits)}. Для каждого предложи 1-2 конкретных продукта с граммовкой. 3-4 предложения на русском с эмодзи.`
  );
}

// === АНАЛИЗ ТРЕНИРОВКИ ===
async function analyzeWorkout(workout, kneePain) {
  return await askGemini(
    `Ты тренер. Тренировка: тип=${workout.type||workout.types?.join('+')}, выложилась=${workout.effort}/10, самочувствие до=${workout.feelingBefore}/10 после=${workout.feelingAfter}/10, колено=${kneePain}/10. Дай краткий анализ и совет по восстановлению. 3 предложения на русском.`
  );
}

// === ВОДА С ПОГОДОЙ ===
async function getWaterAdvice(weight, workouts, temp, humidity) {
  return await askGemini(
    `Ты физиолог. Атлет ${weight}кг. Тренировки: ${JSON.stringify(workouts)}. Погода: ${temp}°C, влажность ${humidity}%. Рассчитай норму воды на сегодня в мл и дай совет. Ответь кратко на русском.`
  );
}

// === АФФИРМАЦИЯ ===
async function getAffirmation(kneePain, feeling, progress) {
  return await askGemini(
    `Ты мотивационный тренер. Колено=${kneePain}/10, самочувствие=${feeling}/10, прогресс=${progress}. Напиши ОДНУ короткую аффирмацию или мотивационную фразу на русском с эмодзи. Не больше 2 предложений.`
  );
}

// === ПОГОДА (OpenWeatherMap) ===
async function getWeather(city) {
  try {
    // Если город не передан — используем Нижний Тагил
    var town = city || profile?.city || 'Nizhny Tagil';
    const r = await fetch(`https://wttr.in/${encodeURIComponent(town)}?format=j1`);
    if (!r.ok) return null;
    const d = await r.json();
    var current = d.current_condition[0];
    return {
      temp: parseInt(current.temp_C),
      humidity: parseInt(current.humidity),
      desc: current.weatherDesc[0].value,
      icon: current.weatherCode
    };
  } catch(e) {
    return { temp: 15, humidity: 60, desc: 'облачно', icon: '03d' };
  }
}


console.log('✅ ИИ-модуль загружен');




