const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../lib/catalog-activities.json').filter(item => item.name === 'Multiskill');
const destination = path.join(__dirname, '../lib/multiskill.json');

function preview(tables) {
  const errors = [];
  function read(name, columns) {
    const [header, ...rows] = tables[name] || [];
    if (!header || columns.some((label, i) => header[i] !== label)) throw Error(name + ' · строка 1 · проверьте заголовки');
    const ids = new Set();
    return rows.flatMap((cells, index) => {
      if (!cells.some(value => String(value ?? '').trim())) return [];
      const values = columns.map((_, i) => String(cells[i] ?? '').trim());
      const error = (col, reason) => errors.push([name, 'строка ' + (index + 2), columns[col], reason].join(' · '));
      if (!values[0] || ids.has(values[0])) error(0, 'пустой или повторный код');
      ids.add(values[0]);
      return [{ values, error }];
    });
  }
  const sources = new Map(read('Источники', ['Код','Материал','Ссылка','Дата источника','Что проверить']).map(({values: v,error}) => {
    if (!/^https:\/\/[^\s]+$/.test(v[2])) error(2,'нужна ссылка HTTPS');
    return [v[0],v[2]];
  }));
  const orgs = read('Организации', ['Код','Название','Описание','ВКонтакте','Источник','Проверено','Статус']);
  if (orgs.length !== 1 || orgs[0].values[0] !== 'MS') throw Error('Организации · нужен один центр MS');
  const [,name,description,website,source] = orgs[0].values;
  if (!name || !/^https:\/\/(vk\.com|vk\.ru)\/[\w.]+$/.test(website) || !sources.has(source)) throw Error('Организации · строка 2 · проверьте название, ВКонтакте и источник');
  const branches = read('Филиалы',['Код','Центр','Город','Адрес','Телефон','Фото','Источник','Проверено','Статус']).map(({values:v,error}) => {
    const [id,org,city,address,phone,photo,src] = v;
    if (org !== 'MS') error(1,'неизвестная организация');
    if (!address || !city || !catalog.some(x => x.address === address)) error(3,'проверьте адрес');
    if (phone && !/^\+7\d{10}$/.test(phone.replace(/[ ()-]/g,''))) error(4,'проверьте номер');
    if (photo && (!sources.has(photo) || photo !== id+'1')) error(5,'проверьте источник фото');
    if (!sources.has(src)) error(6,'неизвестный источник');
    return {id,city,address,phone,photo,source:sources.get(src)};
  });
  const lessons = read('Занятия',['Код занятия','Филиал','Занятие','Направление','Возраст','Описание','Программа','Преподаватель','Источник','Проверено','Статус']).map(({values:v,error})=>{
    const [slug,branch,activity,category,age,description,program,teacher,src,date] = v;
    const entry = catalog.find(x=>x.slug === slug);
    if (!entry) error(0,'неизвестное занятие');
    if (!branches.some(b=>b.id===branch && b.address===entry?.address)) error(1,'неверный филиал');
    if (!activity) error(2,'укажите название');
    if (!entry?.listing[category]) error(3,'неверное направление');
    if (!sources.has(src)) error(8,'неизвестный источник');
    return {slug,branch,activity,category,age,description,program,teacher,source:sources.get(src),date};
  });
  if (lessons.length !== catalog.length) errors.push('Занятия · проверьте полноту списка');
  const groups = read('Группы',['Код','Код занятия','От лет','До лет','Расписание','Минут','Цена, ₽','Период оплаты','Пробное','Преподаватель','Проверено','Источник','Статус','Комментарий']).map(({values:v,error})=>{
    const [id,slug,min,max,schedule,minutes,price,period,trial,teacher,date,src,status,comment] = v;
    const lesson = lessons.find(x=>x.slug===slug);
    if (!lesson || !id.startsWith(lesson.branch+'-')) error(1,'проверьте занятие и филиал');
    if (!min || !Number.isInteger(+min) || +min < 0 || +min > 100) error(2,'проверьте возраст');
    if (max && (!Number.isInteger(+max) || +max < +min || +max > 100)) error(3,'проверьте возраст');
    if (minutes && (!Number.isInteger(+minutes) || +minutes <= 0)) error(5,'укажите минуты');
    if (price && (!Number.isFinite(+price) || +price < 0)) error(6,'проверьте цену');
    if (+price > 0 && !period) error(7,'укажите период оплаты');
    if (!sources.has(src)) error(11,'неизвестный источник');
    const sourceDate = tables['Источники'].find(row => row[0]===src)?.[3];
    const listedPrice = comment.match(/^В прайсе (\d+) ₽\./)?.[1];
    const priceNote = sourceDate && listedPrice ? 'В прайсе от ' + sourceDate + ' указано ' + listedPrice + ' ₽. Уточните актуальную цену и период оплаты.' : '';
    return {id,slug,min:+min,max:max?+max:null,schedule,minutes,price,period,trial,teacher,date,source:sources.get(src),general:status==='Общий возраст',priceNote};
  });
  if (errors.length) throw Error(errors.join('\n'));
  return {name,description,website,branches,lessons,groups};
}
if (require.main === module) {
  const data = preview(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
  if (fs.existsSync(destination)) {
    const before = JSON.parse(fs.readFileSync(destination,'utf8'));
    for (const key of ['branches','lessons','groups']) {
      for (const row of data[key]) {
        const previous = before[key].find(x=>(x.id || x.slug)===(row.id || row.slug));
        if (JSON.stringify(previous)!==JSON.stringify(row)) console.log(key,previous,'→',row);
      }
    }
    fs.copyFileSync(destination,destination+'.bak');
  }
  fs.writeFileSync(destination+'.tmp', JSON.stringify(data,null,2)+'\n');
  fs.renameSync(destination+'.tmp', destination);
}
module.exports = preview;
