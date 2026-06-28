// ===== ИИ-МОДУЛЬ (ПРАВИЛА) =====

async function getDailyBriefing(data) {
  var tips = [];
  
  if (!data.sleepHours) tips.push('😴 Внеси свой сон, я проанализирую и помогу с восстановлением!');
  else if (data.sleepHours < 7) tips.push('😴 Ты спала ' + data.sleepHours + ' ч. Это мало! Сегодня снизь нагрузку.');
  else tips.push('😴 Отличный сон — ' + data.sleepHours + ' ч! Продолжай в том же духе!');
  
  if (!data.weight) tips.push('⚖️ Внеси вес, я буду следить за динамикой.');
  else tips.push('⚖️ Вес ' + data.weight + ' кг.');
  
  if (data.kneePain !== null && data.kneePain !== undefined) {
    if (data.kneePain <= 2) tips.push('🦵 Колено в порядке.');
    else if (data.kneePain <= 5) tips.push('🦵 Колено ' + data.kneePain + '/10 — будьте аккуратны!.');
    else tips.push('🦵 Колено болит сильно - рекомендую заменить нагрузку.');
  }
  
  if (data.waterPercent === 0) tips.push('💧 Не забудь пить воду! Организм будет доволен.');
  else if (data.waterPercent < 50) tips.push('💧 Воды мало — пей больше! При твоих нагрузках этого мало.');
  else if (data.waterPercent >= 100) tips.push('💧 Вода - норма! Горжусь тобой!');
  
  return tips.join('\n\n');
}

async function getWeather(city) {
  try {
    const r = await fetch('https://wttr.in/' + encodeURIComponent(city || 'Nizhny Tagil') + '?format=j1');
    if (!r.ok) return null;
    const d = await r.json();
    var c = d.current_condition[0];
    return { temp: parseInt(c.temp_C), humidity: parseInt(c.humidity), desc: c.weatherDesc[0].value };
  } catch(e) { return null; }
}

console.log('✅ ИИ готов (правила)');