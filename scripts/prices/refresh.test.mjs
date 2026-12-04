import test from 'node:test';
import assert from 'node:assert/strict';
import {refreshPrices} from './refresh.mjs';

const recordedAt='2026-11-18T22:00:00.000Z';
const now=new Date('2026-12-04T00:00:00Z');
const tomato={commodity:'tomato',label:'Tomato',unit:'kg',grade:'',level:'province',area:'Pangasinan',priceType:'farmgate',price:46.25,periodStart:'2026-09-01',periodEnd:'2026-09-30',sourceUrl:'https://openstat.psa.gov.ph/PXWeb/',statistic:'average'};
const fish={commodity:'tilapia',label:'Tilapia',unit:'kg',grade:'',level:'region',area:'Central Luzon',priceType:'retail',price:135.50,periodStart:'2026-11-01',periodEnd:'2026-11-01',sourceUrl:'https://www.bfar.da.gov.ph/national-consolidated-price-monitoring-report-ncpmr/',statistic:'average'};
const fails=async()=>{throw new Error('Unavailable')};
const warn=()=>{};
async function seed() {
  return refreshPrices(null,{now:new Date(recordedAt),warn,adapters:{psa:async()=>[tomato],da:async()=>[fish]}});
}

test('an upstream failure retains its verified values and observation dates, while a peer can publish newer or corrected data', async()=>{
  const prior=await seed();
  const refreshed=await refreshPrices(prior,{now,warn,adapters:{psa:fails,da:async()=>[{...fish,price:136.25}]}});
  assert.deepEqual(refreshed.sources.psa,{status:'unavailable',lastSuccessAt:recordedAt});
  assert.equal(refreshed.sources.da.lastSuccessAt,now.toISOString());
  assert.deepEqual(refreshed.observations.find(r=>r.agency==='PSA'),{...tomato,agency:'PSA'});
  assert.equal(refreshed.observations.find(r=>r.agency==='DA').price,136.25);
});

test('keeps the most recent report per series and rejects conflicting, future or malformed data without discarding other series',async()=>{
  const prior=await seed();
  for(const changes of [
    [{...tomato,periodStart:'2026-08-01',periodEnd:'2026-08-31'}],
    [{...tomato,sourceUrl:'https://example.org/fake'}],
    [{...tomato,periodEnd:'2026-12-31'}],
    [tomato,{...tomato,price:1}],
    []
  ]){
    const next=await refreshPrices(prior,{now,warn,adapters:{psa:async()=>changes,da:fails}});
    assert.deepEqual(next.observations,prior.observations);
  }
  await assert.rejects(refreshPrices(null,{now,warn,adapters:{psa:fails,da:fails}}));
});

test('a first partial release accurately identifies an unavailable agency',async()=>{
  const first=await refreshPrices(null,{now,warn,adapters:{psa:async()=>[tomato],da:fails}});
  assert.deepEqual(first.sources.da,{status:'unavailable',lastSuccessAt:null});
  assert.equal(first.observations.length,1);
});
