// Rates are supplied from the tariff record effective on the completion date.
export function calculate(work, rates) {
  const {type, direction, minutes, translators, actors, mixer} = work;
  if (!['Серия','Фильм'].includes(type) || !['Kerob','NC'].includes(direction))
    throw Error('Неизвестный тип или направление работы');
  if (!Number.isFinite(minutes) || minutes < 0 || minutes > 1000)
    throw Error('Проверьте продолжительность');
  const people = [...translators, ...actors, ...(mixer ? [mixer] : [])];
  if (!people.length || people.some(p => typeof p !== 'string' || !p.trim()) || new Set(people).size !== people.length)
    throw Error('Проверьте состав исполнителей');
  const film = type === 'Фильм';
  const count = actors.length;
  if (!film && direction === 'Kerob' && count === 1) throw Error('Для одного голоса Kerob нет ставки');
  const units = !film && minutes > 80 ? 2 : 1;
  const rate = film ? rates.film : rates[direction];
  const voice = !film && direction === 'Kerob' ? (count === 2 ? rate.twoVoices : rate.manyVoices) : rate.voice;
  const cents = (amount) => {
    if (!Number.isFinite(amount) || amount < 0) throw Error('Проверьте тариф');
    return Math.round((amount + Number.EPSILON) * 100);
  };
  const entries = [];
  function distribute(names, role, total) {
    if (!names.length) return;
    const sum = cents(total);
    names.forEach((name, i) => entries.push({
      name, role, cents: Math.floor(sum / names.length) + Number(i < sum % names.length)
    }));
  }
  distribute(translators, 'Перевод', rate.translation * units);
  distribute(actors, 'Озвучка', voice * units * count);
  distribute(mixer ? [mixer] : [], 'Сведение', rate.mix * units);
  const expenses = entries.reduce((sum, entry) => sum + entry.cents, 0);
  const budget = film ? 0 : cents(rates.budget * units);
  return {units, entries, expenses, budget, balance: budget - expenses};
}
