import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import guide from '../farmbook/trade-guide.js';
import {generate} from './generate-trade-guide.mjs';

const require = createRequire(import.meta.url);
const rankings = guide.baseline.rankings;
const usdGrant = {currency:'USD', granted_balance:'1.00', total_balance:'1.00', topped_up_balance:'0.00'};
const ok = data => Response.json(data);

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(),'farmbook-guide-test-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const output = join(dir,'guide.cjs');
  await writeFile(output,'previous version');
  return output;
}

function requests(responses) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({url, init});
    assert.ok(calls.length <= responses.length, 'Unexpected additional request');
    return responses[calls.length - 1];
  };
  return {calls,fetcher};
}

const keyLoader = async () => 'unit-test-value';
const complete = content => ok({choices:[{finish_reason:'stop', message:{content:JSON.stringify(content)}}]});

test('one grant-funded completion writes allowlisted data and preserves identical bytes on the next run',async t => {
  const output = await fixture(t);
  for (const changed of [true, false]) {
    const {calls,fetcher} = requests([ok({is_available:true, balance_infos:[usdGrant]}), complete(rankings)]);
    assert.equal(await generate({provider:'deepseek', fetcher, keyLoader, output}), changed);
    assert.deepEqual(calls.map(c => c.url), ['https://api.deepseek.com/user/balance','https://api.deepseek.com/chat/completions']);
    assert.equal(calls[0].init.redirect,'error');
    const body = JSON.parse(calls[1].init.body);
    assert.equal(body.model,'deepseek-flash');
    assert.equal(body.tool_choice,'none');
    assert.equal(body.thinking.type,'disabled');
    assert.deepEqual(JSON.parse(body.messages[1].content),guide.catalog);
    assert.ok(!calls[1].init.body.includes('unit-test-value'));
  }
  const result = require(output);
  assert.equal(guide.validate(result),true);
  assert.equal(result.source,'model');
  assert.deepEqual(result.rankings,rankings);
  assert.ok(!(await readFile(output,'utf8')).includes('unit-test-value'));
});

test('unknown, unavailable, mixed, topped-up and insufficient credit stop at the read-only balance request',async t => {
  const output = await fixture(t);
  for (const balance of [
    {}, {is_available:false,balance_infos:[usdGrant]},
    {is_available:true,balance_infos:[]},
    ...[
      [{...usdGrant,currency:'other'}],
      [usdGrant,usdGrant],
      [usdGrant,{...usdGrant,currency:'CNY',topped_up_balance:'0.01'}],
      [{...usdGrant,total_balance:'100'}],
      [{...usdGrant,granted_balance:'',total_balance:''}],
      [{...usdGrant,currency:'CNY',granted_balance:'0.01',total_balance:'0.01'}],
      [{...usdGrant,topped_up_balance:'-1'}],
      [{...usdGrant,topped_up_balance:0}],
    ].map(rows=>({is_available:true,balance_infos:rows}))
  ]) {
    const {calls,fetcher} = requests([ok(balance)]);
    await assert.rejects(generate({provider:'deepseek',fetcher,keyLoader,output}),/No completion/);
    assert.equal(calls.length,1);
  }
  assert.equal(await readFile(output,'utf8'),'previous version');
});

test('refusal, rate limit, invalid choices, unapproved IDs and injected text preserve the previous file',async t=>{
  const output=await fixture(t);
  const invalidResponses = [
    new Response('private response body',{status:429}),
    ok({choices:[{finish_reason:'length',message:{content:'{}'}}]}),
    ok({choices:[{finish_reason:'stop',message:{content:'free text'}}]}),
    complete({}),
    complete({...rankings, privateText:'a free-form suggestion'}),
    complete({...rankings, crop_buyer:['uncatalogued','uncatalogued']})
  ];
  for(const response of invalidResponses) {
    const {calls,fetcher}=requests([ok({is_available:true,balance_infos:[usdGrant]}),response]);
    await assert.rejects(generate({provider:'deepseek',fetcher,keyLoader,output}),error=>
      !error.message.includes('private response body') && !error.message.includes('unit-test-value'));
    assert.equal(calls.length,2);
    assert.equal(await readFile(output,'utf8'),'previous version');
  }
});

function localCompletions(pairs,raw=false) {
  return pairs.map(pair => {
    const content=JSON.stringify({ask:pair.join('|')});
    return ok({done:true,done_reason:'stop',...(raw ? {response:content} : {message:{content}})});
  });
}

test('one capped prepaid request checks the V4.1 model and returns only allowlisted usage metadata',async t => {
  const output = await fixture(t);
  const paid = {currency:'USD',total_balance:'0.0045',granted_balance:'0',topped_up_balance:'0.0045'};
  const raw = {model:'deepseek-v4.1-flash-1017', choices:[{finish_reason:'stop',message:{content:JSON.stringify(rankings)}}],
    usage:{prompt_tokens:1200,completion_tokens:208,prompt_cache_hit_tokens:0,prompt_cache_miss_tokens:1200,other:'private provider info'}};
  const {calls,fetcher} = requests([ok({is_available:true,balance_infos:[paid]}),
    ok({data:[{id:'deepseek-flash',name:'DeepSeek V4.1 Flash'}]}),ok(raw)]);
  const receipts = [];
  assert.equal(await generate({provider:'deepseek',maxCostUsd:0.01,fetcher,keyLoader,output,onUsage:r=>receipts.push(r)}),true);
  assert.deepEqual(calls.map(c=>c.url.split('deepseek.com')[1]),['/user/balance','/models','/chat/completions']);
  assert.deepEqual(receipts,[{model:raw.model,prompt_tokens:1200,completion_tokens:208,prompt_cache_hit_tokens:0,prompt_cache_miss_tokens:1200}]);
  assert.ok(guide.validate(require(output)));
});

test('unaffordable budgets, unsupported models and insufficient prepaid credit preserve the guide',async t => {
  const output = await fixture(t);
  const funded = {is_available:true,balance_infos:[{currency:'CNY',total_balance:'0.05'}]};
  const models = {data:[{id:'deepseek-flash',name:'DeepSeek-V4.1-Flash-1017'}]};
  const wrongModel = {model:'deepseek-v4-pro', choices:[{finish_reason:'stop',message:{content:JSON.stringify(rankings)}}]};
  const cases = [
    [0.011,[]], [0.001,[]], [Number.NaN,[]],
    [0.01,[ok({is_available:true,balance_infos:[{currency:'USD',total_balance:'0.00001'}]})]],
    [0.01,[ok(funded),ok({data:[{id:'deepseek-flash',name:'V5 Flash'}]})]],
    [0.01,[ok(funded),ok(models),ok(wrongModel)]]
  ];
  for (const [maxCostUsd,responses] of cases) {
    const {calls,fetcher} = requests(responses);
    await assert.rejects(generate({provider:'deepseek',maxCostUsd,fetcher,keyLoader,output}));
    assert.equal(calls.length,responses.length);
  }
  await assert.rejects(generate({provider:'ollama',maxCostUsd:0.01,fetcher:()=>assert.fail(),output}),/--provider deepseek/);
  assert.equal(await readFile(output,'utf8'),'previous version');
});

test('local generation checks model weights and separately ranks each situation using vetted question text',async t=>{
  const output=await fixture(t);
  for(const info of [{}, {model_info:{'general.architecture':'test'},remote_model:'test'}]){
    const {calls,fetcher}=requests([ok(info)]);
    await assert.rejects(generate({provider:'ollama',model:'local-model',fetcher,output}),/local/);
    assert.equal(calls.length,1);
  }
  const {calls,fetcher}=requests([ok({model_info:{'general.architecture':'test'}}), ...localCompletions(Object.values(rankings))]);
  assert.equal(await generate({provider:'ollama',model:'local-model',fetcher,output,keyLoader:()=>assert.fail()}),true);
  assert.equal(calls[0].url,'http://127.0.0.1:11434/api/show');
  assert.equal(calls.length,1+Object.keys(rankings).length);
  const menus=Object.values(guide.catalog.scenarios);
  for(const [i,call] of calls.slice(1).entries()) {
    assert.equal(call.url,'http://127.0.0.1:11434/api/chat');
    const body=JSON.parse(call.init.body), user=JSON.parse(body.messages[1].content);
    const allowed=menus[i].allowed;
    assert.equal(user.situation,menus[i].description);
    assert.deepEqual(user.options.map(o=>o.id).sort(),[...allowed].sort());
    assert.ok(user.options.every(o=>o.question===guide.catalog.questions[o.id]));
    assert.equal(body.format.properties.ask.enum.length,allowed.length*(allowed.length-1));
    for (const pair of body.format.properties.ask.enum) {
      const [first,second]=pair.split('|');
      assert.ok(first!==second && allowed.includes(first) && allowed.includes(second));
    }
  }
  assert.ok(calls.every(c=>!c.init.headers.Authorization && c.init.redirect==='error'));
  assert.deepEqual(await readdir(join(output,'..')),['guide.cjs']);
});

test('a rejected later scenario preserves the complete existing file, including in the R1 raw generation path',async t=>{
  const output=await fixture(t), model='deepseek-r1:8b';
  const info={model_info:{'general.architecture':'qwen3','general.basename':'DeepSeek-R1'},
    template:'<｜User｜>…<｜Assistant｜>'};
  const first=Object.values(rankings).slice(0,-1);
  for (const bad of [{}, {ask:'terms|terms'}, {ask:'transport|unknown'}, {ask:'terms|timing',note:'private output'}]){
    const {calls,fetcher}=requests([ok(info), ...localCompletions(first,true),ok({done:true,done_reason:'stop',response:JSON.stringify(bad)})]);
    await assert.rejects(generate({provider:'ollama',model,fetcher,output}),/local model/);
    assert.equal(calls[1].url,'http://127.0.0.1:11434/api/generate');
    assert.equal(JSON.parse(calls[1].init.body).raw,true);
    assert.equal(await readFile(output,'utf8'),'previous version');
  }
  const {fetcher}=requests([ok(info), ...localCompletions([...first,['transport','terms']],true)]);
  assert.equal(await generate({provider:'ollama',model,fetcher,output}),true);
  const result=require(output);
  assert.equal(guide.validate(result),true);
  assert.deepEqual(result.rankings.general,['transport','terms']);
});
