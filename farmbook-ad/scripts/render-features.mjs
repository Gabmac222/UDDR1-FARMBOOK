import {spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicMedia = resolve(root,'../public-media');
const requested = process.argv[2] || 'both';
if (!['landscape','portrait','both'].includes(requested)) throw new Error('Choose landscape, portrait, or both.');
const orientations = requested === 'both' ? ['landscape','portrait'] : [requested];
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
      run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',rendered,'-i',join(publicMedia,'farmbook-features.vtt'),
        '-map','0:v:0','-map','0:a:0','-map','1:0','-c:v','copy','-c:a','copy','-c:s','mov_text',
        '-metadata:s:s:0','language=eng','-metadata:s:s:0','handler_name=English','-disposition:s:0','0',
        '-metadata','title=Farmbook — From harvest to pickup','-movflags','+faststart',staged]);
      await rename(staged,destination);
      console.log('Rendered '+destination);
    } finally { await rm(staged,{force:true}); }
  }
} finally { await rm(temp,{recursive:true,force:true}); }
