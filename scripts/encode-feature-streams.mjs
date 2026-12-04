import { execFileSync } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const directory = new URL('../public-media/', import.meta.url);
for (const format of ['landscape', 'portrait']) {
  const base = 'farmbook-features-' + format;
  const path = name => fileURLToPath(new URL(name,directory));
  const temporary = path(base+'-web.tmp.mp4');
  const scale = format === 'landscape' ? 'scale=1280:720' : 'scale=720:1280';
  try {
    execFileSync('ffmpeg', [
      '-hide_banner','-loglevel','error','-nostdin','-y','-i',path(base+'.mp4'),
      '-map','0:v:0','-map','0:a:0','-vf',scale,'-c:v','libx264','-pix_fmt','yuv420p',
      '-crf','24','-maxrate','1100k','-bufsize','2200k','-preset','medium',
      '-c:a','aac','-b:a','96k','-ar','48000','-movflags','+faststart',temporary
    ],{stdio:'inherit'});
    await rename(temporary,path(base+'-web.mp4'));
  } finally {
    await rm(temporary,{force:true});
  }
}
