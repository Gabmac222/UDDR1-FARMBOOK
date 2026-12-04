import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Interactive, Sequence, Track, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timeline from './feature-timing.json';

const forest = '#113f31';
const ink = '#15372c';
const cream = '#fbf6e9';
const leaf = '#d4ed97';
const enter = {extrapolateLeft:'clamp', extrapolateRight:'clamp', easing:Easing.bezier(.16,1,.3,1)} as const;
const lock = {extrapolateLeft:'clamp', extrapolateRight:'clamp'} as const;
const asset = (file:string) => staticFile(file);
type Style = React.CSSProperties;
type Box = {left:number; top:number; width:number; height:number};
const rect = (left:number,top:number,width:number,height:number):Box => ({left,top,width,height});

function Arrive({delay=0,style={},children}:{delay?:number;style?:Style;children:React.ReactNode}) {
  const frame=useCurrentFrame();
  return <div style={{position:'absolute',...style,opacity:interpolate(frame,[delay,delay+9],[0,1],enter),
    translate:`0 ${interpolate(frame,[delay,delay+16],[24,0],enter)}px`}}>{children}</div>;
}

function Photograph({file,box,position='50% 50%',shade,zoom=true}:{file:string;box:Box;position?:string;shade?:string;zoom?:boolean}) {
  const f=useCurrentFrame();
  const {durationInFrames}=useVideoConfig();
  return <div style={{position:'absolute',...box,overflow:'hidden'}}>
    <Img src={asset(file)} name="Farm market photograph" style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:position,
      scale:zoom?interpolate(f,[0,durationInFrames],[1.015,1.065],lock):1}}/>
    {shade && <div style={{position:'absolute',inset:0,background:shade}}/>}
  </div>;
}

function Brand({left,top,light=false}:{left:number;top:number;light?:boolean}) {
  return <div style={{position:'absolute',left,top,display:'flex',alignItems:'center',gap:14,color:light?cream:forest}}>
    <Img src={asset('mark.svg')} name="Farmbook mark" style={{width:58,height:58,borderRadius:15}}/>
    <span style={{fontSize:44,fontWeight:700,letterSpacing:-2.4,lineHeight:1}}>Farmbook</span>
  </div>;
}

function Opening() {
  const tall=useVideoConfig().width<1200;
  const subjects=tall?rect(0,0,1080,980):rect(835,0,1085,1080);
  return <AbsoluteFill style={{background:forest,color:cream}}>
    <Photograph file="features/market-hero.webp" box={subjects} position={tall?'66% 45%':'66% 52%'}/>
    {tall ? <div style={{position:'absolute',left:0,top:914,width:1080,bottom:0,background:forest,borderTopRightRadius:112}}/> :
      <div style={{position:'absolute',inset:'0 auto 0 0',width:910,background:forest,clipPath:'polygon(0 0,100% 0,92% 100%,0 100%)'}}/>}
    <Brand light left={tall?77:110} top={tall?1000:82}/>
    <Arrive delay={2} style={{left:tall?76:101,top:tall?1142:330,width:tall?950:786}}>
      <Interactive.Div name="Campaign headline" style={{fontSize:tall?113:108,letterSpacing:-6.2,fontWeight:700,lineHeight:1.03}}>From harvest</Interactive.Div>
      <Interactive.Div name="Campaign destination" style={{fontSize:tall?147:133,lineHeight:1.09,fontFamily:'Georgia,serif',fontStyle:'italic',color:leaf,letterSpacing:-7}}>to pickup.</Interactive.Div>
    </Arrive>
    <Arrive delay={11} style={{left:tall?82:110,top:tall?1534:730,width:tall?876:620,borderTop:'2px solid #9bb7a3',paddingTop:28,color:cream,fontSize:tall?46:39,lineHeight:1.28}}>
      A Philippine market for <b>farmers, buyers, sellers</b> and <b>investors.</b>
    </Arrive>
  </AbsoluteFill>;
}

type Shot={image:string;y:number;height:number;x?:number;width?:number};
type Story={
  audience:string;line:string;emphasis:string;description:string;fact:string;context:string;
  color:string;textColor?:string;accent?:string;photo:string;shot:Shot;nextShot?:Shot;position?:string;
};
const farmer:Story={audience:'For farmers',line:'Name your',emphasis:'price.',description:'Post a harvest. Compare the dated farmgate benchmark.',
  fact:'₱20/kg',context:'Sample kamatis offer in Bayambang',color:cream,photo:'tomatoes.webp',shot:{image:'market',x:20,y:32,width:740,height:902}};
const buyer:Story={audience:'For buyers',line:'Ask for what',emphasis:'you need.',description:'Quick fill turns a Taglish request into a draft you can review.',
  fact:'100 kg',context:'Bigas · ₱60 per kilo · Quezon City',color:'#e4ebbb',photo:'features/rice.webp',shot:{image:'buyer',x:25,y:12,width:730,height:553},nextShot:{image:'buyer',x:25,y:466,width:730,height:705}};
const retail:Story={audience:'For shoppers and stallholders',line:'Just one',emphasis:'jar?',description:'Open Retail Place for small lots, stall stock and pickup details.',
  fact:'₱120/jar',context:'Ube jam · Coco Harvest Stall',color:'#402844',textColor:cream,accent:'#f8dba6',photo:'features/ubejam.webp',shot:{image:'retail',x:14,y:0,width:750,height:900}};
const seller:Story={audience:'For equipment and input sellers',line:'Put a tractor',emphasis:'to work.',description:'Offer equipment by the day, or list your farm supplies.',
  fact:'₱8,000/day',context:'Sample tractor rental in Urdaneta',color:cream,photo:'tractor.webp',shot:{image:'seller',x:18,y:220,width:744,height:900}};
const investor:Story={audience:'For investors and growers',line:'Discuss farm',emphasis:'funding.',description:'Review the amount, term and total interest with the grower.',
  fact:'₱50,000',context:'Sample financing · 6% total over 5 months',color:'#e1eabc',photo:'features/piggery.webp',shot:{image:'investor',x:36,y:340,width:707,height:833}};
const deal:Story={audience:'Tulong sa deal + Tawaran',line:'Work out',emphasis:'the deal.',description:'AI-selected questions are yours to edit before sending.',
  fact:'₱6,000',context:'100 kg of bigas at ₱60/kg',color:forest,textColor:cream,accent:leaf,photo:'features/rice.webp',
  shot:{image:'guide',x:38,y:174,width:704,height:1170},nextShot:{image:'chat',x:38,y:145,width:704,height:1190}};
const advisory:Story={audience:'For everyone on the farm',line:'Read the',emphasis:'advisory.',description:'Check the date and open the original government source.',
  fact:'PAGASA',context:'Weather outlooks and agency notices',color:'#dce9e6',photo:'hero.webp',position:'70% center',shot:{image:'advisory',x:20,y:258,width:740,height:870}};
const account:Story={audience:'Your Farmbook account',line:'Keep your',emphasis:'conversations.',description:'Register in the shared market. Sign in again on another device.',
  fact:'Web + Android',context:'Same account, listings and chats',color:cream,photo:'features/market-hero.webp',position:'65% center',shot:{image:'account',x:36,y:174,width:707,height:1120}};

function ScreenCrop({shot,area}:{shot:Shot;area:Box}) {
  const frame=useCurrentFrame();
  const span=shot.width??780;
  const maxScale=Math.min(area.width/span,area.height/shot.height);
  const w=Math.round(span*maxScale);
  const h=Math.round(shot.height*maxScale);
  return <div style={{position:'absolute',left:area.left+(area.width-w)/2,top:area.top+(area.height-h)/2,width:w,height:h,
    overflow:'hidden',borderRadius:28,outline:'6px solid #fffcf2',boxShadow:'0 20px 65px #0c251a59',background:'#fff',
    translate:`0 ${interpolate(frame,[0,13],[18,0],enter)}px`}}>
    <Img name={'In-app '+shot.image+' screen'} src={asset('features/'+shot.image+'.png')} style={{position:'absolute',display:'block',
      width:780*maxScale,height:1560*maxScale,maxWidth:'none',left:-(shot.x??0)*maxScale,top:-shot.y*maxScale}}/>
  </div>;
}

function Evidence({story,area}:{story:Story;area:Box}) {
  const {durationInFrames}=useVideoConfig();
  if (!story.nextShot) return <ScreenCrop shot={story.shot} area={area}/>;
  const change=Math.round(durationInFrames*.51);
  return <>
    <Sequence name={story===buyer?'Taglish quick fill':'Tulong sa deal calculation'} durationInFrames={change}><ScreenCrop shot={story.shot} area={area}/></Sequence>
    <Sequence name={story===buyer?'Filled buying request':'Tawaran conversation'} from={change}><ScreenCrop shot={story.nextShot} area={area}/></Sequence>
  </>;
}

function MarketStory({story}:{story:Story}) {
  const tall=useVideoConfig().width<1200;
  const dark=Boolean(story.textColor),foreground=story.textColor??ink;
  const reverse=!tall && (story===buyer || story===seller || story===advisory);
  const left=tall?77:reverse?1043:104;
  const stage=tall?rect(0,672,1080,850):rect(reverse?0:987,0,933,1080);
  const screen=tall?rect(79,713,922,770):rect(reverse?73:1060,91,786,898);
  const longTitle=story.emphasis.length>11;
  return <AbsoluteFill style={{background:story.color,color:foreground}}>
    <Photograph file={story.photo} box={stage} position={story.position} shade="linear-gradient(125deg,rgba(5,26,17,.27),rgba(18,30,19,.1))"/>
    <Evidence story={story} area={screen}/>
    <Brand left={left} top={tall?81:78} light={dark}/>
    <Arrive style={{left,top:tall?184:212,fontWeight:700,fontSize:tall?34:31,letterSpacing:.1,color:story.accent??forest}}>
      <Interactive.Span name="Audience or feature">{story.audience}</Interactive.Span>
    </Arrive>
    <Arrive delay={2} style={{left:left-5,top:tall?251:280,width:tall?944:840}}>
      <Interactive.Div name="Feature headline" style={{fontSize:tall?111:107,fontWeight:700,letterSpacing:-6.1,lineHeight:.99}}>{story.line}</Interactive.Div>
      <Interactive.Div name="Feature emphasis" style={{fontSize:longTitle?(tall?103:93):(tall?120:114),fontWeight:400,fontStyle:'italic',fontFamily:'Georgia,serif',
        letterSpacing:-4.7,lineHeight:1.1,color:story.accent??forest}}>{story.emphasis}</Interactive.Div>
    </Arrive>
    <Arrive delay={5} style={{left,top:tall?528:591,width:tall?922:730,fontSize:tall?43:41,letterSpacing:-.8,lineHeight:1.2}}>
      <Interactive.Div name="What to do">{story.description}</Interactive.Div>
    </Arrive>
    <Arrive delay={8} style={{left,top:tall?1575:783,width:tall?920:741,borderTop:'2px solid '+(dark?'#9ab7a3':'#89a58a'),paddingTop:tall?26:20}}>
      <Interactive.Div name="Offer or service" style={{fontSize:story.fact.length>10?(tall?74:71):(tall?104:93),fontWeight:700,
        letterSpacing:-4.5,lineHeight:1.07,color:story.accent??forest}}>{story.fact}</Interactive.Div>
      <Interactive.Div name="Offer context" style={{fontSize:tall?38:31,lineHeight:1.24,marginTop:10,letterSpacing:-.3}}>{story.context}</Interactive.Div>
    </Arrive>
  </AbsoluteFill>;
}

function EndCard(){
  const tall=useVideoConfig().width<1200;
  const q=tall?320:374;
  return <AbsoluteFill style={{background:forest,color:cream}}>
    <Photograph file="hero.webp" box={tall?rect(0,0,1080,352):rect(1032,0,888,1080)} position="68% center" shade="linear-gradient(0deg,#113f3166,#062a221e)"/>
    <Brand left={tall?77:112} top={tall?417:72} light/>
    <Arrive delay={1} style={{left:tall?73:102,top:tall?540:202,width:tall?938:868}}>
      <Interactive.Div name="End card headline" style={{fontSize:tall?85:88,fontWeight:700,lineHeight:1.02,letterSpacing:-5}}>Open</Interactive.Div>
      <Interactive.Div name="Farmbook wordmark" style={{fontSize:tall?115:112,fontStyle:'italic',fontFamily:'Georgia,serif',color:leaf,letterSpacing:-6,lineHeight:1.08}}>Farmbook.</Interactive.Div>
    </Arrive>
    <Arrive delay={4} style={{left:tall?79:113,top:tall?801:463,width:tall?910:735,fontSize:tall?43:39,lineHeight:1.22}}>
      Use the web market or install the Android pilot.
    </Arrive>
    <Arrive delay={5} style={{left:tall?79:113,top:tall?1320:602,fontSize:tall?43:39,letterSpacing:-1,fontWeight:700,color:leaf}}>
      uddr1-farmbook.web.app
    </Arrive>
    <Arrive delay={3} style={{left:tall?83:1230,top:tall?952:283,width:q+(tall?0:100),background:'#fffdf2',padding:tall?0:48,
      borderRadius:tall?18:35,overflow:'hidden',color:ink,textAlign:'center',boxShadow:tall?'none':'0 16px 65px #0b291b4d'}}>
      <Img name="QR code to the Farmbook landing and downloads page" src={asset('features/open-farmbook.png')} style={{width:q,height:q,display:'block',imageRendering:'pixelated'}}/>
      {!tall && <div style={{fontSize:33,fontWeight:700,marginTop:19}}>Scan to open</div>}
    </Arrive>
    {tall && <Arrive delay={4} style={{left:463,top:1046,width:535,fontSize:44,fontWeight:700,lineHeight:1.15}}>Scan for<br/>web or Android.</Arrive>}
    <div style={{position:'absolute',left:tall?79:113,top:tall?1437:704,width:tall?922:820,borderTop:'2px solid #97b29a',paddingTop:tall?25:23}}>
      <Interactive.Div name="Ownership credit" style={{fontSize:tall?39:34,fontWeight:700,color:leaf,marginBottom:tall?19:13}}>App owners</Interactive.Div>
      <div style={{fontSize:tall?45:40,lineHeight:1.4,fontWeight:700,letterSpacing:-.7}}>
        <Interactive.Div name="App owner Sean Macapagal">ENGR. SEAN GABRIEL A. MACAPAGAL</Interactive.Div>
        <Interactive.Div name="App owner John Misa">MR. JOHN VINCENT A. MISA</Interactive.Div>
        <Interactive.Div name="App owner Arvin Biasbas">MR. ARVIN LOUISE C. BIASBAS</Interactive.Div>
      </div>
    </div>
  </AbsoluteFill>;
}

const scene = (id:string) => {
  const item=timeline.scenes.find(s=>s.id===id);
  if(!item) throw new Error('Unknown scene '+id);
  return {from:item.start,durationInFrames:item.frames};
};
export function FarmbookFeatures(){
  return <AbsoluteFill style={{fontFamily:'Farmbook Film, Arial, sans-serif',fontWeight:400}}>
    <style>{`@font-face{font-family:'Farmbook Film';src:url('${asset('dm-sans.woff2')}')}@font-face{font-family:'Farmbook Film';src:url('${asset('dm-sans-bold.woff2')}');font-weight:700}*{box-sizing:border-box}`}</style>
    <Track name="From harvest to pickup">
      <Sequence name="Farmbook and its market" {...scene('opening')}><Opening/></Sequence>
      <Sequence name="Farmer posts and compares prices" {...scene('farmer')}><MarketStory story={farmer}/></Sequence>
      <Sequence name="Buyer quick fill" {...scene('buyer')}><MarketStory story={buyer}/></Sequence>
      <Sequence name="Retail Place stock and pickup" {...scene('retail')}><MarketStory story={retail}/></Sequence>
      <Sequence name="Equipment and input sellers" {...scene('seller')}><MarketStory story={seller}/></Sequence>
      <Sequence name="Farm funding terms" {...scene('investor')}><MarketStory story={investor}/></Sequence>
      <Sequence name="Deal guide and Tawaran" {...scene('deal')}><MarketStory story={deal}/></Sequence>
      <Sequence name="Agency advisories" {...scene('advisory')}><MarketStory story={advisory}/></Sequence>
      <Sequence name="Registered account" {...scene('account')}><MarketStory story={account}/></Sequence>
      <Sequence name="Open Farmbook" {...scene('end')}><EndCard/></Sequence>
    </Track>
    <Track name="Voiceover"><Audio name="English narration" src={asset('features/voice.m4a')}/></Track>
    <Track name="Original music"><Audio name="Original Farmbook plucked-string score" src={asset('features/music.m4a')}/></Track>
  </AbsoluteFill>;
}
