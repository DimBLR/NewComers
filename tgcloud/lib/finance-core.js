// Pure calculation engine; all amounts are integer USD cents.
function financeCore(){
  const groups=['Kerob','NC'];
  const bad=m=>{throw new Error(m)};
  const check=(x,m)=>{if(!x)bad(m)};
  const safeText=(s,max=170)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=max;
  const cleanId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,120}$/i.test(s);
  const monthOf=day=>day.slice(0,7);
  function previousMonth(day){
    const d=new Date(day.slice(0,7)+'-01T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth()-1);
    return d.toISOString().slice(0,7);
  }
  function summarize(events){
    const staff=Object.create(null),works=[],reports=Object.create(null),expenses=[],payments=[],months=Object.create(null);
    function month(m){
      return months[m]??={month:m,Kerob:{seriesUnits:0,accrued:0,expenses:0,reported:0,received:0},NC:{seriesUnits:0,accrued:0,expenses:0,reported:0,received:0}};
    }
    for(const e of events){
      const d=e.data;
      if(e.action==='staff'){
        staff[d.id]={...d,accrued:0,paid:0,debt:0};
      }else if(e.action==='work'){
        works.push({...d,day:e.day,id:e.id});
        const g=month(monthOf(e.day))[d.group];g.seriesUnits+=d.units;
        for(const wage of d.wages){staff[wage.staffId].accrued+=wage.cents;g.accrued+=wage.cents;}
      }else if(e.action==='report'){
        reports[d.month]={...d,id:e.id,submittedDay:e.day,paidDay:null};
        for(const group of groups)month(d.month)[group].reported+=d.byGroup[group];
      }else if(e.action==='receive'){
        const r=reports[d.month];r.paidDay=e.day;
        for(const group of groups)month(d.month)[group].received+=r.byGroup[group];
      }else if(e.action==='payout'){
        payments.push({...d,id:e.id,day:e.day});
        staff[d.staffId].paid+=d.cents;
      }else if(e.action==='expense'){
        expenses.push({...d,id:e.id,day:e.day});
        month(monthOf(e.day))[d.group].expenses+=d.cents;
      }
    }
    const people=Object.values(staff);
    for(const p of people){p.debt=p.accrued-p.paid;p.paidInFull=p.debt===0;}
    const monthly=Object.values(months).sort((a,b)=>a.month.localeCompare(b.month));
    const totals={seriesUnits:0,reported:0,received:0,accrued:0,expenses:0,result:0,receivedNet:0,paid:0,debt:0,cash:0};
    for(const m of monthly){
      const total={seriesUnits:0,reported:0,received:0,accrued:0,expenses:0,result:0,receivedNet:0};
      for(const group of groups){const g=m[group];g.result=g.reported-g.accrued-g.expenses;g.receivedNet=g.received-g.accrued-g.expenses;
        for(const k of Object.keys(total)){total[k]+=g[k];totals[k]+=g[k];}}
      m.total=total;
    }
    totals.paid=people.reduce((a,p)=>a+p.paid,0);
    totals.debt=people.reduce((a,p)=>a+p.debt,0);
    totals.cash=totals.received-totals.paid-totals.expenses;
    return {staff:people,works,reports:Object.values(reports).sort((a,b)=>a.month.localeCompare(b.month)),expenses,payments,monthly,totals};
  }
  function createEvent(input,events,day){
    check(input&&typeof input==='object','Некорректный запрос');
    const {action,id}=input, d=input.data||{};
    check(typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id),'Нужен идентификатор операции');
    const state=summarize(events);
    const person=staffId=>state.staff.find(p=>p.id===staffId);
    const group=g=>check(groups.includes(g),'Выберите Kerob или NC');
    const note=()=>{check(d.note===undefined||typeof d.note==='string'&&d.note.length<=1000,'Проверьте примечание');return(d.note||'').trim();};
    let data;
    if(action==='staff'){
      check(cleanId(d.id)&&safeText(d.name,120),'Проверьте исполнителя');
      check(!person(d.id),'Исполнитель уже существует');
      data={id:d.id,name:d.name.trim()};
    }else if(action==='work'){
      group(d.group);
      check(cleanId(d.projectId)&&safeText(d.title),'Укажите проект');
      check(['episode','film'].includes(d.kind),'Выберите серию или фильм');
      const isFilm=d.kind==='film';
      check(isFilm||Number.isInteger(d.season)&&d.season>=0&&d.season<=999&&Number.isInteger(d.episode)&&d.episode>=1&&d.episode<=10000&&typeof d.minutes==='number'&&Number.isFinite(d.minutes)&&d.minutes>0&&d.minutes<=1440,'Проверьте сезон, серию и длительность');
      const season=isFilm?0:d.season, episode=isFilm?0:d.episode;
      check(!state.works.some(w=>w.group===d.group&&w.projectId===d.projectId&&w.kind===d.kind&&w.season===season&&w.episode===episode),'Эта работа уже внесена');
      check(!state.reports.some(r=>r.month===monthOf(day)),'Отчёт за этот месяц уже закрыт');
      const people=(a,label)=>{check(Array.isArray(a)&&a.length>0&&a.length<=100&&new Set(a).size===a.length&&a.every(person),'Проверьте список: '+label);return [...a].sort();};
      const translators=people(d.translators,'перевод'), voices=people(d.voices,'озвучка');
      check(person(d.mixer),'Выберите звукорежиссёра');
      check(isFilm||d.group!=='Kerob'||voices.length>=2,'Для Kerob укажите минимум два голоса');
      const units=isFilm?0:d.minutes>80?2:1, mult=isFilm?1:units;
      const translation=(isFilm?5000:3000)*mult;
      const voice=(isFilm?2000:d.group==='NC'?1000:voices.length===2?1400:1200)*mult;
      const mixing=(isFilm?2000:1000)*mult;
      const wages=[];
      translators.forEach((staffId,i)=>wages.push({staffId,role:'translation',cents:Math.floor(translation/translators.length)+(i<translation%translators.length?1:0)}));
      voices.forEach(staffId=>wages.push({staffId,role:'voice',cents:voice}));
      wages.push({staffId:d.mixer,role:'mix',cents:mixing});
      data={group:d.group,projectId:d.projectId,title:d.title.trim(),kind:d.kind,season,episode,minutes:isFilm?null:d.minutes,units,translators,voices,mixer:d.mixer,rates:{translation,voice,mixing},wages,note:note()};
    }else if(action==='report'){
      const month=d.month||previousMonth(day);
      check(typeof month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&month<monthOf(day),'Отчёт только за прошедший месяц');
      check(!state.reports.some(r=>r.month===month),'Отчёт уже подан');
      const works=state.works.filter(w=>monthOf(w.day)===month);
      const unitsByGroup=Object.fromEntries(groups.map(g=>[g,works.filter(w=>w.group===g).reduce((a,w)=>a+w.units,0)]));
      const units=unitsByGroup.Kerob+unitsByGroup.NC;
      check(units>0,'Нет серий для отчёта');
      const rate=10000,byGroup=Object.fromEntries(groups.map(g=>[g,unitsByGroup[g]*rate]));
      check(d.expectedCents===units*rate,'Сумма отчёта изменилась; подтвердите актуальную сумму');
      data={month,units,unitsByGroup,rate,byGroup,cents:units*rate,workIds:works.filter(w=>w.units>0).map(w=>w.id)};
    }else if(action==='receive'){
      const r=state.reports.find(r=>r.month===d.month);
      check(r&&!r.paidDay,'Нет неоплаченного отчёта');
      check(d.expectedCents===r.cents,'Подтвердите полную сумму отчёта');
      data={month:r.month,cents:r.cents};
    }else if(action==='payout'){
      const p=person(d.staffId);
      check(p&&p.debt>0,'Нет задолженности');
      check(d.expectedCents===p.debt,'Сумма долга изменилась; подтвердите актуальную сумму');
      data={staffId:p.id,cents:p.debt};
    }else if(action==='expense'){
      group(d.group);
      check(Number.isSafeInteger(d.cents)&&d.cents>0&&d.cents<=1000000000&&safeText(d.note,1000),'Укажите сумму и назначение расхода');
      data={group:d.group,cents:d.cents,note:note()};
    }else bad('Неизвестная операция');
    return {id,action,day,data};
  }
  return {summarize,createEvent,previousMonth};
}
export const {summarize,createEvent,previousMonth}=financeCore();
