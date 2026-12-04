// Philippine Statistics Authority OpenSTAT documents the PxWeb API at
// https://openstat.psa.gov.ph/API-Documentation and reuse with attribution at /About.
const api = 'https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/2M/NFG/';
const tablesPage = 'https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2M__NFG/';
const months = 'January February March April May June July August September October November December'.split(' ');
const areas = new Map([
  ['PHILIPPINES', ['Philippines', 'national']],
  ['..REGION I (ILOCOS REGION)', ['Ilocos Region', 'region']],
  ['....PANGASINAN', ['Pangasinan', 'province']],
  ['..REGION III (CENTRAL LUZON)', ['Central Luzon', 'region']]
]);
const cropUnits = ['[in pesos per kilogram (or as indicated)]', 'peso per kilogram'];
const tables = [
  {id:'0032M4AFN01', units:cropUnits, series:[
    ['Palay [Paddy] Other Variety, dry (conv. to 14% mc)', 'palay', 'Other variety, dry, 14% moisture']
  ]},
  {id:'0032M4AFN05', units:cropUnits, series:[
    ['Tomato', 'tomato', ''],
    ['Eggplant, long, purple', 'eggplant', 'Long, purple']
  ]},
  {id:'0032M4AFN02', units:cropUnits, series:[['Ubi [Greater yam]', 'ube', 'Fresh tuber']]},
  {id:'0032M4AFN04', units:cropUnits, series:[['Onion, red creole (Bermuda red)', 'onion', 'Red creole (Bermuda red)']]},
  {id:'0032M4AFN12',
    units:['peso per kilogram, liveweight; peso per bird for gamefowl for other purposes; peso per piece for eggs'],
    series:[['Hog for Slaughter', 'hog', 'Liveweight, for slaughter']]}
];

function selectedDimensions(table, metadata, year) {
  if (!/farmgate price/i.test(metadata.title) || metadata.variables?.length !== 4) throw new Error('Unexpected PSA table');
  const product = table.id === '0032M4AFN12' ? 'Type' : 'Commodity';
  const time = product === 'Type' ? 'Month' : 'Period';
  const match = {
    Geolocation: label => areas.has(label.toUpperCase()),
    [product]: label => table.series.some(([name]) => name === label),
    Year: label => [String(year), String(year - 1)].includes(label),
    [time]: label => months.includes(label)
  };
  const result = new Map();
  for (const {code, values, valueTexts} of metadata.variables) {
    if (!Object.hasOwn(match, code) || result.has(code) || !Array.isArray(values) ||
        !Array.isArray(valueTexts) || values.length !== valueTexts.length) throw new Error('Unexpected PSA dimension');
    const choices = valueTexts.map((label,i) => ({label, value:values[i]})).filter(({label}) => match[code](label));
    const count = code === product ? table.series.length : code === time ? months.length : code === 'Geolocation' ? areas.size : 0;
    if (!choices.length || (count && choices.length !== count) || new Set(choices.map(c=>c.label)).size !== choices.length) {
      throw new Error('PSA dimension labels changed');
    }
    result.set(code, choices);
  }
  return {product, time, result};
}

// Read only the four named dimensions and DATA block from the documented PC-Axis export.
// The labels in the response determine axis order; table IDs and metadata indices can differ.
function quotedList(text, field) {
  const match = text.match(new RegExp('^' + field.replace(/[()]/g, '\\$&') + '=((?:\\s*"[^"]*"\\s*,?)+);', 'm'));
  if (!match) throw new Error('Missing PSA field ' + field);
  return Array.from(match[1].matchAll(/"([^"]*)"/g), value => value[1]);
}

function parseTable(text, table, {product, time, result}, through) {
  if (quotedList(text,'MATRIX')[0] !== table.id.slice(3) ||
      quotedList(text,'SOURCE')[0] !== 'Philippine Statistics Authority (PSA)' ||
      !table.units.includes(quotedList(text,'UNITS')[0])) {
    throw new Error('PSA source, table or price unit changed');
  }
  const axes = [...quotedList(text,'STUB'), ...quotedList(text,'HEADING')];
  if (axes.length !== result.size || new Set(axes).size !== axes.length) throw new Error('Invalid PSA table axes');
  const labels = axes.map(code => {
    const choices = result.get(code);
    const values = quotedList(text, 'VALUES("' + code + '")');
    if (!choices || values.length !== choices.length || new Set(values).size !== values.length ||
        !values.every(value => choices.some(choice => choice.label === value))) throw new Error('Unexpected PSA export values');
    return values;
  });
  const cells = text.match(/^DATA=\s*([^;]+);\s*$/m)?.[1].trim().split(/\s+/);
  const count = labels.reduce((n,list) => n*list.length, 1);
  if (cells?.length !== count) throw new Error('Incomplete PSA data matrix');
  const latest = new Map();
  for (const [i, value] of cells.entries()) {
    if (/^"[.\d/-]+"$/.test(value)) continue; // PSA missing/suppressed observation codes.
    if (!/^\d+(\.\d+)?$/.test(value)) throw new Error('Unexpected PSA price cell');
    const price = Math.round(Number(value) * 100) / 100;
    if (!Number.isFinite(price) || price <= 0) continue; // Zero is also used where there was no transaction.
    const cell = {};
    let position = i;
    for (let j = axes.length - 1; j >= 0; j--) {
      cell[axes[j]] = labels[j][position % labels[j].length];
      position = Math.floor(position / labels[j].length);
    }
    const month = months.indexOf(cell[time]) + 1;
    const periodStart = cell.Year + '-' + String(month).padStart(2, '0') + '-01';
    const periodEnd = new Date(Date.UTC(Number(cell.Year), month, 0)).toISOString().slice(0,10);
    if (periodEnd > through) continue;
    const [label, commodity, grade] = table.series.find(([name]) => name === cell[product]);
    const [area, level] = areas.get(cell.Geolocation.toUpperCase());
    const key = commodity + '|' + area;
    if (latest.has(key) && latest.get(key).periodEnd >= periodEnd) continue;
    latest.set(key, {
      commodity, label, grade, area, level, priceType:'farmgate', unit:'kg', price, periodStart, periodEnd,
      sourceUrl:tablesPage + table.id + '.px/', statistic:'average'
    });
  }
  if (!latest.size) throw new Error('PSA returned no positive dated observations');
  return [...latest.values()];
}

async function request(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, {...options, redirect:'error', signal:AbortSignal.timeout(25000)});
  if (!response.ok) throw new Error('PSA OpenSTAT HTTP ' + response.status);
  return response;
}

export async function fetchPsa({fetchImpl = fetch, now = new Date()} = {}) {
  const through = now.toLocaleDateString('en-CA', {timeZone:'Asia/Manila'});
  const year = Number(through.slice(0,4));
  const rows = [];
  // Five small queries, sent sequentially. Each covers at most two years and four areas.
  for (const table of tables) {
    const url = api + table.id + '.px';
    const metadata = await (await request(fetchImpl, url)).json();
    const dimensions = selectedDimensions(table, metadata, year);
    const query = Array.from(dimensions.result, ([code, choices]) => ({
      code, selection:{filter:'item', values:choices.map(choice => choice.value)}
    }));
    const response = await request(fetchImpl, url, {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query, response:{format:'px'}})});
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 1024 * 1024) throw new Error('Oversized PSA export');
    rows.push(...parseTable(new TextDecoder('iso-8859-15').decode(bytes), table, dimensions, through));
  }
  return rows;
}
