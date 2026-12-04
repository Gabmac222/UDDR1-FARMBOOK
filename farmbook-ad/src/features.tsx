import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Interactive, OffthreadVideo, Sequence, Track,
  interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timeline from './feature-timing.json';

const pine='#103d2c', ink='#153627', ivory='#fbf8ee', citrus='#e4f1a0';
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const ease={...clamp,easing:Easing.bezier(.18,.78,.22,1)};
const slant:React.CSSProperties={fontFamily:'Georgia, serif',fontWeight:400,fontStyle:'italic'};
const asset=(name:string)=>staticFile(name);
const usePortrait=()=>useVideoConfig().width<1200;

function Rise({at=0,style,children}:{at?:number;style:React.CSSProperties;children:React.ReactNode}){
  const f=useCurrentFrame();
  return <div style={{position:'absolute',...style,opacity:interpolate(f,[at,at+8],[0,1],ease),
    transform:'translateY('+interpolate(f,[at,at+13],[19,0],ease)+'px)'}}>{children}</div>;
}

function Brand({light=false,x,y}:{light?:boolean;x:number;y:number}){
  return <div style={{position:'absolute',left:x,top:y,display:'flex',alignItems:'center',gap:14,
    color:light?ivory:ink,fontSize:45,lineHeight:1,fontWeight:700,letterSpacing:-2.3}}>
    <Img name="Farmbook symbol" src={asset('mark.svg')} style={{width:59,height:59,borderRadius:16}}/>
    <span>Farmbook</span>
  </div>;
}

function Photo({file,style,position='50% 50%'}:{file:string;style:React.CSSProperties;position?:string}){
  const f=useCurrentFrame(),{durationInFrames}=useVideoConfig();
  return <div style={{position:'absolute',overflow:'hidden',...style}}>
    <Img name="Farmbook campaign photograph" src={asset(file)} style={{display:'block',width:'100%',height:'100%',
      objectFit:'cover',objectPosition:position,transform:'scale('+interpolate(f,[0,durationInFrames],[1.015,1.055],clamp)+')'}}/>
  </div>;
}

function Opening(){
  const v=usePortrait();
  return <AbsoluteFill style={{background:pine,color:ivory}}>
    <Photo file="demo/palay.webp" position="52% 50%" style={v?{left:0,top:0,width:1080,height:910}:{left:920,top:0,right:0,bottom:0}}/>
    <div style={{position:'absolute',background:pine,...(v?{left:0,right:0,top:832,bottom:0,borderTopRightRadius:106}:{left:0,top:0,bottom:0,width:995,borderTopRightRadius:114})}}/>
    <Brand x={v?80:105} y={v?905:83} light/>
    <Rise at={1} style={{left:v?79:103,top:v?1065:254,fontSize:v?198:198,fontWeight:700,lineHeight:.93,letterSpacing:-13}}>
      <Interactive.Div name="Quantity of the demo harvest">80 kg</Interactive.Div>
    </Rise>
    <Rise at={3} style={{left:v?84:109,top:v?1242:431,fontSize:v?115:115,color:citrus,lineHeight:1.1,letterSpacing:-6,...slant}}>
      <Interactive.Div name="Harvest">ng palay.</Interactive.Div>
    </Rise>
    <Rise at={7} style={{left:v?85:109,top:v?1486:693,right:v?75:1040,fontSize:v?76:72,fontWeight:700,letterSpacing:-3.3,lineHeight:1.02}}>
      <Interactive.Div name="Campaign question">Kanino mo ibebenta?</Interactive.Div>
    </Rise>
    <Rise at={8} style={{left:v?85:110,top:v?1736:951,width:v?900:810,paddingTop:19,
      borderTop:'2px solid #94ad83',fontSize:v?36:32,lineHeight:1.1,color:ivory}}>
      Farmbook app demo · Bayambang, Pangasinan
    </Rise>
  </AbsoluteFill>;
}

type Stage = 'post'|'price'|'chat'|'retail';
type Story={screen:Stage; audience:string; first:string; second:string; short:string; context:string;
  fact:string; note:string; field:string; accent:string; dark?:boolean; image:string};
const post:Story={screen:'post',audience:'Farmer',first:'I-post',second:'ang ani.',short:'I-post ang ani.',
  context:'John adds a photo, names his price and publishes his harvest.',
  fact:'₱24/kg',note:'80 kg of dry palay · Bayambang',field:'#f8f2df',accent:'#d8bc75',image:'demo/palay.webp'};
const price:Story={screen:'price',audience:'Farmer + transporter',first:'Tingnan',second:'ang presyo.',short:'Tingnan ang presyo.',
  context:'The sample offer is 72 centavos below the matching farmgate average.',
  fact:'₱24.72/kg',note:'PSA · Pangasinan · October 2026',field:'#e7edcb',accent:'#c0d492',image:'hero.webp'};
const chat:Story={screen:'chat',audience:'Transporter + farmer',first:'Usap',second:'sa Tawaran.',short:'Usap sa Tawaran.',
  context:'Bayan Hauling wants to buy palay. John confirms when and where to pick it up.',
  fact:'8:00 AM',note:'Proposed pickup · Bayambang',field:pine,accent:'#b2c2a6',dark:true,image:'features/market-hero.webp'};
const retail:Story={screen:'retail',audience:'Retail Place',first:'Bili',second:'nang tingi.',short:'Bili nang tingi.',
  context:'Buy by the jar. Sellers can offer supplies and investors can discuss farm funding.',
  fact:'₱120/jar',note:'Sample ube jam retail offer',field:'#442c40',accent:'#d0adbb',dark:true,image:'features/ubejam.webp'};

function Recording({id,vertical}:{id:Stage;vertical:boolean}){
  const f=useCurrentFrame();
  // Portrait retains the entire page. The wide cut moves from the full phone to
  // a larger vertical crop while keeping the complete width of the live UI.
  const zoom=vertical?1:interpolate(f,[0,24,42],[1,1,1.21],ease);
  const height=vertical?1392:934;
  const width=height*390/720*zoom;
  const contentHeight=height*zoom;
  const center=id==='post'?.54:id==='chat'?.64:.5;
  return <div style={{position:'absolute',left:vertical?540:1450,top:vertical?351:73,
    width,height,transform:'translateX(-50%)',overflow:'hidden',borderRadius:vertical?23:22,
    outline:'4px solid #fffaf0',boxShadow:'0 12px 44px #0b211c40',background:'#fff'}}>
    <OffthreadVideo name={id+' — recording of the Farmbook app'} src={asset('demo/'+id+'.mp4')} muted
      style={{position:'absolute',display:'block',left:0,top:-(contentHeight-height)*center,
        width,height:contentHeight,maxWidth:'none',objectFit:'fill'}}/>
  </div>;
}

function Demonstration({s}:{s:Story}){
  const v=usePortrait();
  const main=s.dark?ivory:ink,em=s.dark?citrus:pine;
  return <AbsoluteFill style={{background:s.field,color:main}}>
    {!v && <>
      <div style={{position:'absolute',top:0,bottom:0,left:977,right:0,background:s.accent}}/>
      <Photo file={s.image} style={{left:977,right:0,top:0,bottom:0}} position={s.screen==='chat'?'67% center':'52% center'}/>
      <div style={{position:'absolute',left:977,right:0,top:0,bottom:0,background:'linear-gradient(120deg,rgba(8,31,19,.57),rgba(15,28,19,.39))'}}/>
    </>}
    <Brand x={v?78:104} y={v?71:76} light={s.dark}/>
    <div style={{position:'absolute',left:v?'auto':105,right:v?78:'auto',top:v?91:220,
      fontSize:v?30:29,fontWeight:700,letterSpacing:.2,color:em}}>App demo · {s.audience}</div>
    <Rise at={0} style={{left:v?76:99,top:v?179:293,width:v?946:825,lineHeight:1.01,letterSpacing:v?-4.8:-6}}>
      {v?<Interactive.Div name="Screen action" style={{fontSize:s.screen==='price'?82:94,fontWeight:700}}>{s.short}</Interactive.Div>:
        <><Interactive.Div name="Action" style={{fontSize:128,fontWeight:700}}>{s.first}</Interactive.Div>
          <Interactive.Div name="Action continuation" style={{...slant,fontSize:s.screen==='chat'?111:120,lineHeight:1.06,color:em}}>{s.second}</Interactive.Div></>}
    </Rise>
    {!v && <Rise at={3} style={{left:106,top:630,width:755,fontSize:43,lineHeight:1.21,letterSpacing:-1.2}}>
      <Interactive.Div name="What is happening in the app">{s.context}</Interactive.Div>
    </Rise>}
    <Recording id={s.screen} vertical={v}/>
    {v?<div style={{position:'absolute',left:80,right:80,top:1793,fontSize:33,fontWeight:700,textAlign:'center',lineHeight:1.1}}>
      {s.screen==='price'?'₱24.72/kg · PSA · Pangasinan · Oct 2026':s.screen==='post'?'₱24/kg · 80 kg · Bayambang':s.screen==='chat'?'John Misa + Bayan Hauling · Demo conversation':'Ube jam · ₱120 per jar'}
    </div>:<Rise at={5} style={{left:107,top:823,width:762,borderTop:'2px solid '+(s.dark?'#9eb5a6':'#9da587'),paddingTop:20}}>
      <Interactive.Div name="Key number" style={{fontSize:83,fontWeight:700,lineHeight:1.02,color:em,letterSpacing:-4.5}}>{s.fact}</Interactive.Div>
      <Interactive.Div name="Number context" style={{fontSize:31,lineHeight:1.25,marginTop:9}}>{s.note}</Interactive.Div>
    </Rise>}
  </AbsoluteFill>;
}

function EndCard(){
  const v=usePortrait();
  return <AbsoluteFill style={{background:pine,color:ivory}}>
    <Photo file="features/market-hero.webp" position={v?'53% 49%':'62% center'}
      style={v?{left:0,right:0,top:0,height:402}:{left:990,right:0,top:0,bottom:0}}/>
    {!v && <div style={{position:'absolute',left:990,right:0,top:0,bottom:0,background:'#183e2b4a'}}/>}
    <Brand x={v?78:107} y={v?467:77} light/>
    <Rise style={{left:v?73:98,top:v?583:228,width:v?940:850,fontWeight:700,letterSpacing:-5.8,lineHeight:1.03}}>
      <Interactive.Div name="Invitation" style={{fontSize:v?102:107}}>Subukan ang</Interactive.Div>
      <Interactive.Div name="Brand" style={{fontSize:v?120:125,color:citrus,...slant}}>Farmbook.</Interactive.Div>
    </Rise>
    <div style={{position:'absolute',left:v?79:109,top:v?891:520,width:v?922:775,fontSize:v?42:41,lineHeight:1.22}}>
      Open the web market or install the Android pilot.
    </div>
    <div style={{position:'absolute',left:v?78:1106,top:v?1025:554,background:'#fff',
      padding:v?12:21,borderRadius:v?15:23,boxShadow:'0 10px 46px #16342733'}}>
      <Img name="QR code to the Farmbook landing page" src={asset('features/open-farmbook.png')} style={{display:'block',
        width:328,height:328,imageRendering:'pixelated'}}/>
      {!v && <div style={{fontSize:28,color:ink,fontWeight:700,textAlign:'center',paddingTop:6}}>Scan to open</div>}
    </div>
    {v && <div style={{position:'absolute',left:473,top:1156,width:510,fontSize:45,fontWeight:700,lineHeight:1.17}}>Scan for web<br/>or Android.</div>}
    <div style={{position:'absolute',left:v?79:109,top:v?1410:648,fontSize:v?44:44,fontWeight:700,color:citrus,letterSpacing:-1.4}}>uddr1-farmbook.web.app</div>
    <div style={{position:'absolute',left:v?79:109,top:v?1525:774,width:v?922:812,paddingTop:19,borderTop:'2px solid #95aa91'}}>
      <div style={{color:citrus,fontSize:v?33:29,fontWeight:700,marginBottom:12}}>App owners</div>
      <div style={{fontSize:v?37:32,lineHeight:1.4,letterSpacing:-.3,fontWeight:700}}>
        <div>ENGR. SEAN GABRIEL A. MACAPAGAL</div><div>MR. JOHN VINCENT A. MISA</div><div>MR. ARVIN LOUISE C. BIASBAS</div>
      </div>
    </div>
  </AbsoluteFill>;
}

function scene(id:string){
  const part=timeline.scenes.find(s=>s.id===id);
  if (!part) throw new Error('Unknown demo scene '+id);
  return {from:part.start,durationInFrames:part.frames};
}

export function FarmbookFeatures(){
  return <AbsoluteFill style={{fontFamily:'Farmbook Film, Arial, sans-serif',fontWeight:400}}>
    <style>{`@font-face{font-family:'Farmbook Film';src:url('${asset('dm-sans.woff2')}')}@font-face{font-family:'Farmbook Film';src:url('${asset('dm-sans-bold.woff2')}');font-weight:700}*{box-sizing:border-box}`}</style>
    <Track name="Kanino mo ibebenta?">
      <Sequence name="80 kg of dry palay" {...scene('opening')}><Opening/></Sequence>
      <Sequence name="Farmer creates a photo listing" {...scene('post')}><Demonstration s={post}/></Sequence>
      <Sequence name="Compare the official farmgate price" {...scene('price')}><Demonstration s={price}/></Sequence>
      <Sequence name="Transporter and farmer arrange pickup" {...scene('chat')}><Demonstration s={chat}/></Sequence>
      <Sequence name="Browse Retail Place" {...scene('retail')}><Demonstration s={retail}/></Sequence>
      <Sequence name="Scan to open Farmbook" {...scene('end')}><EndCard/></Sequence>
    </Track>
    <Track name="Narration"><Audio name="Demo narration" src={asset('features/voice.m4a')} volume={1.2}/></Track>
    <Track name="Music"><Audio name="Farmbook plucked-string score" src={asset('features/music.m4a')} volume={0.15}/></Track>
  </AbsoluteFill>;
}
