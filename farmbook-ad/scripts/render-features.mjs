import {execFileSync, spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicMedia = resolve(root,'../public-media');
const requested = process.argv[2] || 'both';
if (!['landscape','portrait','both'].includes(requested)) throw new Error('Choose landscape, portrait, or both.');
const orientations = requested === 'both' ? ['landscape','portrait'] : [requested];
const timeline = JSON.parse(await readFile(join(root,'src','feature-timing.json'),'utf8'));
const duration = timeline.frames/timeline.fps;
const captionsPath = join(publicMedia,'farmbook-features.vtt');
const filipinoCaptionsPath = join(publicMedia,'farmbook-features-fil.vtt');
function stream(path, selector) {
  const json=execFileSync('ffprobe',['-v','error','-select_streams',selector,'-show_entries',
    'stream=codec_name,width,height,duration','-of','json',path],{encoding:'utf8'});
  return JSON.parse(json).streams[0];
}
for (const scene of timeline.scenes.filter(s=>['post','price','chat','retail'].includes(s.id))) {
  const capture=stream(join(root,'public','demo',scene.id+'.mp4'),'v:0');
  if (capture?.codec_name!=='h264' || capture.width!==780 || capture.height!==1440 ||
      Math.abs(Number(capture.duration)-scene.frames/timeline.fps)>.08) {
    throw new Error('Recording is missing or does not match the demo timeline: '+scene.id);
  }
}
for (const file of ['voice.m4a','music.m4a']) {
  const audio=stream(join(root,'public','features',file),'a:0');
  if (!audio?.duration || Math.abs(Number(audio.duration)-duration)>.15) throw new Error('Check soundtrack length: '+file);
}
for (const path of [captionsPath,filipinoCaptionsPath]) {
  const captions = await readFile(path,'utf8');
  const times = [...captions.matchAll(/^(\d{2}):(\d{2}):(\d{2}\.\d{3}) --> (\d{2}):(\d{2}):(\d{2}\.\d{3})/gm)];
  const toSeconds = (h,m,s) => Number(h)*3600+Number(m)*60+Number(s);
  let previousEnd=0;
  for (const [,h,m,s,endH,endM,endS] of times) {
    const start=toSeconds(h,m,s),end=toSeconds(endH,endM,endS);
    if (start<previousEnd || end<=start || end>duration+.02) throw new Error('Caption cue outside the demo timeline: '+path);
    previousEnd=end;
  }
  if (!captions.startsWith('WEBVTT') || !times.length || previousEnd<duration-5) {
    throw new Error('Expected a full caption track for the palay demo: '+path);
  }
}
await mkdir(publicMedia,{recursive:true});
const temp = await mkdtemp(join(tmpdir(),'farmbook-ad-'));
function run(program, args, env=process.env) {
  const result = spawnSync(program,args,{cwd:root,env,stdio:'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(program+' exited with '+(result.status ?? result.signal));
}
try {
  for (const orientation of orientations) {
    const comp = orientation === 'landscape' ? 'FarmbookFeaturesLandscape' : 'FarmbookFeaturesPortrait';
    const rendered = join(temp,orientation+'.mp4');
    const destination = join(publicMedia,'farmbook-features-'+orientation+'.mp4');
    // Stage the final mux on the destination filesystem so replacement is atomic.
    const staged = destination+'.'+process.pid+'.part.mp4';
    try {
      run(join(root,'node_modules','.bin','remotion'),['render','src/index.tsx',comp,rendered,
        '--codec=h264','--pixel-format=yuv420p','--crf=19','--concurrency=3','--audio-codec=aac','--log=warn'],
        {...process.env,NODE_OPTIONS:[process.env.NODE_OPTIONS,'--require=./loopback.cjs'].filter(Boolean).join(' ')});
      run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',rendered,'-i',captionsPath,'-i',filipinoCaptionsPath,
        '-map','0:v:0','-map','0:a:0','-map','1:0','-map','2:0','-c:v','copy','-c:a','copy','-c:s','mov_text',
        '-metadata:s:a:0','language=fil',
        '-metadata:s:s:0','language=eng','-metadata:s:s:0','handler_name=English','-disposition:s:0','0',
        '-metadata:s:s:1','language=fil','-metadata:s:s:1','handler_name=Filipino / Taglish','-disposition:s:1','0',
        '-metadata','title=Farmbook — Kanino mo ibebenta?','-movflags','+faststart',staged]);
      await rename(staged,destination);
      console.log('Rendered '+destination);
    } finally { await rm(staged,{force:true}); }
  }
} finally { await rm(temp,{recursive:true,force:true}); }
