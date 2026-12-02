import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import guide from '../farmbook/trade-guide.js';

const outputPath = fileURLToPath(new URL('../farmbook/trade-snapshot.js', import.meta.url));
const envPath = fileURLToPath(new URL('../.env', import.meta.url));
const deepSeek = 'https://api.deepseek.com';
const ollama = 'http://127.0.0.1:11434';
const flashModel = 'deepseek-flash';
const isV41Flash = name => typeof name === 'string' && /^deepseek[- ]v4\.1[- ]flash(?:[- ]\d{4,8})?$/i.test(name);
const outputTokens = 2048;
class GuideError extends Error {}

const editorialRole = [
  'You are a respectful, brief Taglish trading aide for Filipino smallholders, buyers, suppliers and investors.',
  'Favor fair negotiation and farmer agency. Help both parties clarify the deal before they commit.',
  'Never invent live prices, make promises, pressure a party, approve a loan or execute a trade.'
].join(' ');

function hostedPrompt() {
  const instructions = 'Rank exactly two distinct approved question IDs for each situation, most useful first. Return a JSON object keyed by every scenario ID, each value an array of two allowed IDs. Format example: {"scenario":["first_id","second_id"]}.';
  return [{role:'system',content:editorialRole+' '+instructions}, {role:'user',content:JSON.stringify(guide.catalog)}];
}

// Present the scenarios separately. Shuffle each menu in a stable order independent
// of editorial ranking so that a shared example cannot supply the answer.
function scenarioTask(id, scenario) {
  const order = value => createHash('sha256').update(id+' '+value).digest('hex');
  const ids = scenario.allowed.toSorted((a,b) => order(a).localeCompare(order(b)));
  const pairs = ids.flatMap(first => ids.filter(second => second !== first).map(second => first+'|'+second));
  const options = ids.map(key=>({id:key, question:guide.catalog.questions[key]}));
  const instructions = [
    'Read the situation, including who is asking whom. Consider what must be settled to decide if the deal is workable.',
    'Pick the first question that would resolve its most consequential uncertainty, and the next distinct question that helps decide next steps.',
    'Use the substance of the questions, regardless of their display order. Output JSON with one key "ask".',
    'Its value must contain the two chosen IDs joined with |, most useful first.'
  ].join(' ');
  const messages = [{role:'system',content:editorialRole+' '+instructions},
    {role:'user',content:JSON.stringify({situation:scenario.description, options})}];
  const format = {type:'object',properties:{ask:{type:'string',enum:pairs}},required:['ask'],additionalProperties:false};
  return {messages, format, pairs};
}

// At the documented peak Flash rates, 24 KiB of input plus 2,048 output tokens
// fit comfortably within these grant reserves. Refuse every topped-up or unknown bucket.
function canUseGrant(balance) {
  if (balance?.is_available !== true || !Array.isArray(balance.balance_infos)) return false;
  const reserves = {USD:0.02, CNY:0.15};
  const currencies = new Set();
  let adequate = false;
  for (const row of balance.balance_infos) {
    if (!row || !Object.hasOwn(reserves, row.currency) || currencies.has(row.currency)) return false;
    currencies.add(row.currency);
    const amounts = [row.granted_balance, row.total_balance, row.topped_up_balance];
    if (!amounts.every(value => typeof value === 'string' && /^\d{1,12}(?:\.\d{1,12})?$/.test(value))) return false;
    if (!/^0+(?:\.0+)?$/.test(row.topped_up_balance)) return false;
    const granted = Number(row.granted_balance);
    if (Number(row.total_balance) !== granted) return false;
    if (granted >= reserves[row.currency]) adequate = true;
  }
  return adequate;
}

async function readKey() {
  if (process.env.DEEPSEEK_API_KEY?.trim()) return process.env.DEEPSEEK_API_KEY.trim();
  // Read only an exact credential assignment. The local file is never sourced as a shell script.
  const source = await readFile(envPath, 'utf8').catch(() => '');
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?(?:DEEPSEEK_API_KEY|AI DEEPSEEK)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))\s*(?:#.*)?$/);
    if (match) return match[1] ?? match[2] ?? match[3];
  }
  throw new GuideError('DeepSeek credential unavailable. The existing guide is preserved.');
}

async function request(fetcher, url, config, timeout) {
  let result;
  try {
    result = await fetcher(url, {...config, redirect:'error', signal:AbortSignal.timeout(timeout)});
  } catch {
    throw new GuideError('The provider could not be reached. The existing guide is preserved.');
  }
  if (!result.ok) throw new GuideError('Provider returned HTTP ' + result.status + '. The existing guide is preserved.');
  try { return await result.json(); }
  catch { throw new GuideError('Provider returned an unreadable response. The existing guide is preserved.'); }
}

// Published V4.1 Flash peak, cache-miss rates per million tokens (2026-12-03).
// Count each UTF-8 byte as one input token and reserve extra for chat framing.
function costCeiling(messages) {
  const input = Buffer.byteLength(JSON.stringify(messages)) + 256;
  return {USD:(input * 0.30 + outputTokens * 1.20) / 1e6, CNY:(input * 2 + outputTokens * 8) / 1e6};
}

async function deepSeekResponse(messages, key, fetcher, maxCostUsd, onUsage) {
  const headers = {Authorization:'Bearer ' + key, 'Content-Type':'application/json'};
  const prepaid = maxCostUsd !== undefined;
  const cost = costCeiling(messages);
  if (prepaid && !(maxCostUsd >= cost.USD && maxCostUsd <= 0.01)) {
    throw new GuideError('The prepaid allowance must cover the estimated request and cannot exceed US$0.01.');
  }
  const balance = await request(fetcher, deepSeek + '/user/balance', {headers}, 15000);
  if (prepaid) {
    const funded = balance?.is_available === true && Array.isArray(balance.balance_infos) &&
      balance.balance_infos.some(row => row && Object.hasOwn(cost,row.currency) &&
        typeof row.total_balance === 'string' && /^\d+(?:\.\d+)?$/.test(row.total_balance) &&
        Number(row.total_balance) >= cost[row.currency]);
    if (!funded) throw new GuideError('Insufficient available credit for the capped request.');
    const models = await request(fetcher, deepSeek + '/models', {headers}, 15000);
    if (!Array.isArray(models?.data) || !models.data.some(m => m?.id === flashModel && isV41Flash(m.name))) {
      throw new GuideError('DeepSeek did not confirm V4.1 Flash for this account.');
    }
  } else if (!canUseGrant(balance)) {
    throw new GuideError('Free-only check could not confirm sufficient grant-only credit. No completion was requested.');
  }
  const body = {model:flashModel, messages, max_tokens:outputTokens, thinking:{type:'disabled'},
    response_format:{type:'json_object'}, tool_choice:'none', stream:false};
  const result = await request(fetcher, deepSeek + '/chat/completions', {method:'POST', headers, body:JSON.stringify(body)}, 90000);
  if (prepaid) {
    if (result?.model !== flashModel && !isV41Flash(result?.model)) {
      throw new GuideError('The completion did not identify the expected Flash model. Verify usage before retrying.');
    }
    const receipt = {model:result.model};
    for (const field of ['prompt_tokens','completion_tokens','prompt_cache_hit_tokens','prompt_cache_miss_tokens']) {
      const count = result.usage?.[field];
      if (Number.isSafeInteger(count) && count >= 0) receipt[field] = count;
    }
    onUsage?.(receipt);
  }
  const choice = result?.choices?.[0];
  if (choice?.finish_reason !== 'stop') throw new GuideError('DeepSeek returned an incomplete ranking.');
  return choice.message?.content;
}

async function localRankings(model, fetcher) {
  if (typeof model !== 'string' || !/^[\w./:-]{1,96}$/.test(model) || /cloud/i.test(model)) {
    throw new GuideError('Choose an installed local Ollama model with --model.');
  }
  const post = body => ({method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  const info = await request(fetcher, ollama + '/api/show', post({model}), 15000);
  if (!info?.model_info?.['general.architecture'] || info.remote_model || info.remote_host) {
    throw new GuideError('Ollama must identify locally installed model weights before generation.');
  }
  // R1's chat template can spend its output budget on reasoning even with think:false.
  // Its native assistant prefix starts the structured answer after the reasoning segment.
  const r1Template = info.template?.includes('<｜User｜>') && info.template.includes('<｜Assistant｜>') &&
    /deepseek-r1/i.test(String(info.model_info['general.basename'] || model));
  const rankings = {};
  for (const [id,scenario] of Object.entries(guide.catalog.scenarios)) {
    const {messages,format,pairs} = scenarioTask(id,scenario);
    const common = {model, format, think:false, stream:false, keep_alive:'5m', options:{num_predict:128, num_ctx:2048, temperature:0}};
    let body = {...common,messages};
    if (r1Template) {
      body = {...common,raw:true,prompt:'<｜begin▁of▁sentence｜>'+messages[0].content+'<｜User｜>'+
        messages[1].content+'<｜Assistant｜><think>\n\n</think>\n\n'};
    }
    const endpoint = r1Template ? '/api/generate' : '/api/chat';
    const result = await request(fetcher, ollama+endpoint, post(body), 120000);
    if (result?.done !== true || result.done_reason !== 'stop' || result.remote_host || result.remote_model) {
      throw new GuideError('The local model returned an incomplete ranking.');
    }
    let selection;
    try { selection = JSON.parse(r1Template ? result.response : result.message?.content); }
    catch { throw new GuideError('The local model returned invalid JSON.'); }
    if (!selection || Object.keys(selection).length !== 1 || !pairs.includes(selection.ask)) {
      throw new GuideError('The local model returned an invalid choice.');
    }
    rankings[id] = selection.ask.split('|');
  }
  return rankings;
}

async function save(snapshot, file) {
  // Only validated IDs and metadata reach the downloadable app or public API.
  const content = "'use strict';\n(() => {\n  const snapshot = " + JSON.stringify(snapshot) + ";\n" +
    "  if (typeof module === 'object' && module.exports) module.exports = snapshot;\n" +
    "  else window.FarmbookTradeSnapshot = snapshot;\n})();\n";
  let previous;
  try { previous = await readFile(file, 'utf8'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (previous === content) return false;
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, content, {flag:'wx'});
    await rename(temporary, file);
  } finally { await rm(temporary, {force:true}); }
  return true;
}

export async function generate({provider, model, maxCostUsd, onUsage, fetcher = fetch, keyLoader = readKey, output = outputPath}) {
  if (!['deepseek', 'ollama'].includes(provider)) throw new GuideError('Choose --provider deepseek or --provider ollama --model NAME.');
  if (maxCostUsd !== undefined && (provider !== 'deepseek' || !Number.isFinite(maxCostUsd))) {
    throw new GuideError('--max-cost-usd requires a numeric allowance and --provider deepseek.');
  }
  let rankings;
  if (provider === 'deepseek') {
    const messages = hostedPrompt();
    if (Buffer.byteLength(JSON.stringify(messages)) > 24576) throw new GuideError('The guide exceeds the single-request budget.');
    const raw = await deepSeekResponse(messages, await keyLoader(), fetcher, maxCostUsd, onUsage);
    try { rankings = JSON.parse(raw); }
    catch { throw new GuideError('The model response was invalid. The existing guide is preserved.'); }
  } else {
    rankings = await localRankings(model,fetcher);
  }
  const candidate = {version:1, source:'model', rankings};
  if (!guide.validate(candidate)) throw new GuideError('The model ranking failed catalog validation. The existing guide is preserved.');
  // Normalize scenario order so repeat runs with the same selections keep identical bytes.
  candidate.rankings = Object.fromEntries(Object.keys(guide.catalog.scenarios).map(id => [id, rankings[id]]));
  return save(candidate, output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const {values} = parseArgs({options:{provider:{type:'string'}, model:{type:'string'}, 'max-cost-usd':{type:'string'}}});
    const maxCostUsd = values['max-cost-usd'] === undefined ? undefined : Number(values['max-cost-usd']);
    const changed = await generate({...values,maxCostUsd,onUsage:receipt=>console.log('DeepSeek usage',JSON.stringify(receipt))});
    console.log(changed ? 'Saved validated trade guide.' : 'Validated trade guide already matches.');
  } catch (error) {
    console.error(error instanceof GuideError ? error.message : 'Could not generate trade guide. Check the command and local files.');
    process.exitCode = 1;
  }
}
