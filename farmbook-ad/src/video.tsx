import React from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, Interactive, Sequence, Track, interpolate,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

const dark = '#143e2b';
const cream = '#faf8eb';
const lime = '#dfefa4';
const enter = {extrapolateLeft:'clamp', extrapolateRight:'clamp', easing:Easing.bezier(.16,1,.3,1)} as const;

function Brand({light=false}:{light?:boolean}) {
  return <div style={{position:'absolute',left:86,top:114,display:'flex',alignItems:'center',gap:21,color:light?cream:dark,fontSize:54,fontWeight:700,letterSpacing:-3}}>
    <Img src={staticFile('mark.svg')} style={{width:76,height:76,borderRadius:19}}/>Farmbook
  </div>;
}

function Rise({delay=0,children,style}:{delay?:number;children:React.ReactNode;style:React.CSSProperties}) {
  const frame=useCurrentFrame();
  return <div style={{...style,translate:`0 ${interpolate(frame,[delay,delay+18],[53,0],enter)}px`,opacity:interpolate(frame,[delay,delay+10],[0,1],enter)}}>{children}</div>;
}

function Photo({name,file,position='50% 50%',style}:{name:string;file:string;position?:string;style:React.CSSProperties}) {
  const f=useCurrentFrame(); const {durationInFrames}=useVideoConfig();
  return <div style={{...style,overflow:'hidden'}}>
    <Img name={name} src={staticFile(file)} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:position,scale:interpolate(f,[0,durationInFrames],[1.015,1.11],{extrapolateRight:'clamp'})}}/>
  </div>;
}

function Hook() {
  return <AbsoluteFill style={{background:dark}}>
    <Photo name="Fresh tomato harvest" file="tomatoes.webp" position="46% center" style={{position:'absolute',inset:'0 0 805px 0',borderRadius:'0 0 190px 0'}}/>
    <div style={{position:'absolute',inset:'0 0 805px 0',background:'linear-gradient(180deg,rgba(5,22,12,.55),transparent 48%)',borderRadius:'0 0 190px 0'}}/>
    <Brand light/>
    <Rise style={{position:'absolute',top:1020,left:85,background:lime,color:dark,fontSize:39,fontWeight:700,padding:'16px 30px',borderRadius:16}}>
      <Interactive.Span name="Opening story">80 kg ng kamatis</Interactive.Span>
    </Rise>
    <Rise delay={4} style={{position:'absolute',top:1170,left:85,right:65,color:cream,fontSize:116,fontWeight:700,letterSpacing:-7,lineHeight:1.02}}>
      <Interactive.Div name="Opening question">Saan mo</Interactive.Div>
      <Interactive.Div name="Opening question continuation">ibebenta</Interactive.Div>
      <Interactive.Div name="Harvest emphasis" style={{fontFamily:'Georgia',fontStyle:'italic',fontWeight:400,color:lime}}>ang ani?</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

function Listing() {
  return <AbsoluteFill style={{background:cream,color:dark}}>
    <Brand/>
    <Rise style={{position:'absolute',top:305,left:84,right:80,fontSize:114,fontWeight:700,lineHeight:1.03,letterSpacing:-7}}>
      <Interactive.Div name="Post instruction">I-post ang</Interactive.Div>
      <Interactive.Div name="Harvest">iyong ani.</Interactive.Div>
    </Rise>
    <Rise delay={8} style={{position:'absolute',left:83,top:692,width:914,overflow:'hidden',borderRadius:39,boxShadow:'0 28px 65px #21462b1a',border:'2px solid #d6dbca'}}>
      <Img name="Farmbook tomato listing" src={staticFile('listing.png')} style={{display:'block',width:'100%'}}/>
    </Rise>
    <Rise delay={15} style={{position:'absolute',left:84,right:94,top:1520,fontSize:49,lineHeight:1.25,letterSpacing:-1}}>
      <Interactive.Div name="Listing details">Ilagay ang presyo, dami, at lugar ng pickup.</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

function Price() {
  return <AbsoluteFill style={{background:lime,color:dark}}>
    <Brand/>
    <Rise style={{position:'absolute',top:310,left:84,right:65,fontSize:110,fontWeight:700,letterSpacing:-6,lineHeight:1.02}}>
      <Interactive.Div name="Price headline">Ikumpara</Interactive.Div>
      <Interactive.Div name="Price headline continuation">ang presyo.</Interactive.Div>
    </Rise>
    <Rise delay={5} style={{position:'absolute',left:84,right:80,top:668,color:'#254e33',fontSize:43,lineHeight:1.25}}>
      <Interactive.Div name="Crop">Kamatis · Presyo kada kilo</Interactive.Div>
    </Rise>
    <Rise delay={9} style={{position:'absolute',left:84,right:84,top:804,padding:'42px 56px 45px',background:cream,borderRadius:42}}>
      <Interactive.Div name="Listing label" style={{fontSize:43}}>Presyo sa post</Interactive.Div>
      <Interactive.Div name="Posted price" style={{fontSize:138,fontWeight:700,lineHeight:1.1,letterSpacing:-8}}>₱20</Interactive.Div>
    </Rise>
    <Rise delay={17} style={{position:'absolute',left:84,right:84,top:1133,padding:'42px 56px 46px',background:dark,color:cream,borderRadius:42}}>
      <Interactive.Div name="Farmgate benchmark label" style={{fontSize:43}}>Pambansang farmgate average</Interactive.Div>
      <Interactive.Div name="Benchmark price" style={{fontSize:129,fontWeight:700,letterSpacing:-8,color:lime,lineHeight:1.18}}>₱38.19</Interactive.Div>
      <Interactive.Div name="Reference period" style={{fontSize:36,marginTop:12}}>PSA · Hulyo–Setyembre 2026</Interactive.Div>
    </Rise>
    <Rise delay={24} style={{position:'absolute',left:86,right:100,top:1590,fontSize:43,lineHeight:1.22}}>
      <Interactive.Div name="Pricing context">Gabay sa tawaran ang benchmark. Iba-iba ang presyo sa bawat lugar.</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

function Negotiate() {
  return <AbsoluteFill style={{background:dark,color:cream}}>
    <Brand light/>
    <Rise style={{position:'absolute',left:84,top:278,right:70,fontSize:105,letterSpacing:-6,fontWeight:700,lineHeight:1.05}}>
      <Interactive.Div name="Chat headline">Diretsong usap</Interactive.Div>
      <Interactive.Div name="Buyer emphasis" style={{fontFamily:'Georgia',fontStyle:'italic',fontWeight:400,color:lime}}>sa buyer.</Interactive.Div>
    </Rise>
    <Rise delay={8} style={{position:'absolute',left:160,top:558,width:760,height:1146,overflow:'hidden',borderRadius:46,background:'#fff'}}>
      <Img name="Pickup negotiation in Tawaran" src={staticFile('tawaran.png')} style={{width:'100%',display:'block'}}/>
    </Rise>
    <Rise delay={16} style={{position:'absolute',left:88,top:1750,right:86,textAlign:'center',fontSize:42,lineHeight:1.22}}>
      <Interactive.Div name="Pickup instruction">Pag-usapan ang presyo at pickup.</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

function Support() {
  return <AbsoluteFill style={{background:cream,color:dark}}>
    <Brand/>
    <Rise style={{position:'absolute',top:305,left:84,right:75,fontSize:101,lineHeight:1.05,fontWeight:700,letterSpacing:-6}}>
      <Interactive.Div name="Support headline">May kailangan</Interactive.Div>
      <Interactive.Div name="Support headline continuation">sa bukid?</Interactive.Div>
    </Rise>
    <Rise delay={5} style={{position:'absolute',top:645,left:84,right:84,height:467,borderRadius:42,overflow:'hidden',background:dark}}>
      <Photo name="Tractor" file="tractor.webp" position="center 55%" style={{position:'absolute',inset:0}}/>
      <div style={{position:'absolute',inset:0,background:'linear-gradient(0deg,rgba(9,29,18,.91),transparent 85%)'}}/>
      <Interactive.Div name="Equipment request" style={{position:'absolute',left:43,bottom:41,color:cream,fontWeight:700,fontSize:68,letterSpacing:-3}}>Maghanap ng traktor.</Interactive.Div>
    </Rise>
    <Rise delay={13} style={{position:'absolute',top:1160,left:84,right:84,height:467,borderRadius:42,overflow:'hidden',background:dark}}>
      <Photo name="Ube harvest" file="ube.webp" style={{position:'absolute',inset:0}}/>
      <div style={{position:'absolute',inset:0,background:'linear-gradient(0deg,rgba(9,29,18,.93),transparent 85%)'}}/>
      <Interactive.Div name="Capital request" style={{position:'absolute',left:43,bottom:41,color:cream,fontWeight:700,fontSize:68,letterSpacing:-3}}>Humiling ng puhunan.</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

function End() {
  return <AbsoluteFill style={{background:dark,color:cream}}>
    <Photo name="Philippine terraces" file="hero.webp" position="80% center" style={{position:'absolute',inset:0}}/>
    <div style={{position:'absolute',inset:0,background:'linear-gradient(180deg,rgba(7,31,18,.13),rgba(10,42,25,.31) 25%,rgba(8,37,22,.9) 82%)'}}/>
    <Rise style={{position:'absolute',left:84,top:612}}>
      <Img name="Farmbook mark" src={staticFile('mark.svg')} style={{width:164,height:164,border:'3px solid #dadfa199',borderRadius:44}}/>
    </Rise>
    <Rise delay={3} style={{position:'absolute',top:856,left:81,right:55,fontSize:148,letterSpacing:-10,fontWeight:700}}>
      <Interactive.Div name="Farmbook wordmark">Farmbook</Interactive.Div>
    </Rise>
    <Rise delay={8} style={{position:'absolute',top:1072,left:87,right:90,fontSize:79,letterSpacing:-3,lineHeight:1.12,color:lime}}>
      <Interactive.Div name="Final call to action">I-post ang unang ani mo.</Interactive.Div>
    </Rise>
  </AbsoluteFill>;
}

export function FarmbookAd() {
  return <AbsoluteFill style={{fontFamily:'Farmbook Sans, sans-serif'}}>
    <style>{`@font-face{font-family:'Farmbook Sans';src:url('${staticFile('dm-sans.woff2')}')}@font-face{font-family:'Farmbook Sans';src:url('${staticFile('dm-sans-bold.woff2')}');font-weight:700}*{box-sizing:border-box}`}</style>
    <Track name="Ad scenes">
      <Sequence name="The harvest" from={0} durationInFrames={120}><Hook/></Sequence>
      <Sequence name="Post to the market" from={120} durationInFrames={150}><Listing/></Sequence>
      <Sequence name="Compare a benchmark" from={270} durationInFrames={150}><Price/></Sequence>
      <Sequence name="Direct negotiation" from={420} durationInFrames={180}><Negotiate/></Sequence>
      <Sequence name="Equipment and capital" from={600} durationInFrames={120}><Support/></Sequence>
      <Sequence name="Farmbook end card" from={720} durationInFrames={120}><End/></Sequence>
    </Track>
    <Audio name="Original plucked-string score" src={staticFile('score.m4a')}/>
  </AbsoluteFill>;
}
