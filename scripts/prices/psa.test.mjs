import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchPsa} from './psa.mjs';

const cropUnit = '[in pesos per kilogram (or as indicated)]';
const tables = {
  '0032M4AFN01':['peso per kilogram', ['Palay [Paddy] Other Variety, dry (conv. to 14% mc)']],
  '0032M4AFN05':[cropUnit, ['Eggplant, long, purple', 'Tomato']],
  '0032M4AFN02':[cropUnit, ['Ubi [Greater yam]']],
  '0032M4AFN04':[cropUnit, ['Onion, red creole (Bermuda red)']],
  '0032M4AFN12':['peso per kilogram, liveweight; peso per bird for gamefowl for other purposes; peso per piece for eggs', ['Hog for Slaughter']]
};
const periods = 'January February March April May June July August September October November December Annual'.split(' ');
const regions = ['PHILIPPINES', '..REGION I (ILOCOS REGION)', '....Pangasinan', '..REGION III (CENTRAL LUZON)'];

// Tiny synthetic exports use the real PSA format, including ID codes unrelated to
// display order, a calendar-year total, missing months and partial source coverage.
function mockPx(change = s => s) {
  return async (endpoint, options) => {
    const table = endpoint.split('/').at(-1).slice(0,-3);
    const [units, products] = tables[table];
    const [product, time] = table.endsWith('12') ? ['Type','Month'] : ['Commodity','Period'];
    const axes = {Geolocation:regions, [product]:products, Year:['2025','2026'], [time]:periods};
    const variables = Object.entries(axes).map(([code, valueTexts]) => ({
      code, valueTexts, values:valueTexts.map((_,i) => 'key-' + (i+5))
    }));
    if (!options.method) return Response.json({title:'Survey: Farmgate Prices',variables});
    const {query,response} = JSON.parse(options.body);
    assert.equal(response.format,'px');
    assert.deepEqual(query.find(d => d.code === time).selection.values, variables[3].values.slice(0,12));
    const quote = values => values.map(s => '"' + s + '"').join(',');
    const fields = ['MATRIX="' + table.slice(3) + '"', 'SOURCE="Philippine Statistics Authority (PSA)"',
      'UNITS="' + units + '"', 'STUB="Geolocation","' + product + '"', 'HEADING="Year","' + time + '"'];
    axes[time] = periods.slice(0,12);
    for (const [name, labels] of Object.entries(axes)) fields.push('VALUES("' + name + '")=' + quote(labels));
    const cells = [];
    for (const [g] of regions.entries()) for (const [p] of products.entries()) {
      for (const year of axes.Year) for (const [month] of axes[time].entries()) {
        const base = 10*(1+g) + p;
        if (year === '2025' && month === 11) cells.push(base.toString());
        else if (year === '2026' && month === 8) cells.push(g === 1 ? '0' : (base+0.675).toFixed(3));
        else if (year === '2026' && month === 9) cells.push('999');
        else cells.push('".."');
      }
    }
    fields.push('DATA=\n' + cells.join(' '));
    return new Response(change(fields.join(';\r\n') + ';\r\n'));
  };
}
const now = new Date('2026-09-29T16:00:00Z'); // September 30 in Manila.

test('PSA projects official codes, selects latest dated positive price per series, respects local date', async () => {
  const rows = await fetchPsa({fetchImpl:mockPx(), now});
  assert.equal(rows.length,24);
  const tomato = rows.find(r => r.commodity === 'tomato' && r.area === 'Pangasinan');
  assert.equal(tomato.price,31.68);
  assert.equal(tomato.periodStart,'2026-09-01');
  assert.equal(tomato.periodEnd,'2026-09-30');
  assert.equal(tomato.priceType,'farmgate');
  assert.equal(tomato.level,'province');
  assert.equal(tomato.unit,'kg');
  assert.match(tomato.sourceUrl,/openstat\.psa\.gov\.ph.+0032M4AFN05\.px\/$/);
  assert.equal(rows.find(r => r.commodity === 'palay' && r.area === 'Ilocos Region').periodEnd,'2025-12-31');
  assert.equal(rows.find(r => r.commodity === 'hog').grade,'Liveweight, for slaughter');
});

test('PSA rejects changed units, incomplete matrices, unexpected cell values and source errors', async () => {
  for (const [from,to] of [
    ['UNITS="peso per kilogram"', 'UNITS="peso per sack"'],
    ['999 ', ''], ['999 ', 'NaN '],
    ['SOURCE="Philippine Statistics Authority (PSA)"','SOURCE="unknown"'],
    ['"October","November"','"October","October"']
  ]) {
    await assert.rejects(fetchPsa({fetchImpl:mockPx(s=>s.replace(from,to)), now}), /PSA/);
  }
  await assert.rejects(fetchPsa({fetchImpl:() => new Response('',{status:429}),now}),/HTTP 429/);
});
