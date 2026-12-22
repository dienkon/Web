import {sleighSound} from './sound.js';
import {illustration} from './memories.js';

function picture(item,i){
 if(!item.photo){
  const c=document.createElement('canvas');c.width=468;c.height=458;
  c.getContext('2d').drawImage(illustration(i%5),22,22,468,458,0,0,468,458);
  return c
 }
 const image=new Image();image.src=item.photo;
 return image.decode().then(()=>image)
}
function lines(ctx,text,width){
 const result=[];
 for(const paragraph of text.split('\n')){
  let row='';
  for(const token of paragraph.split(/(\s+)/)){
   if(ctx.measureText(row+token).width>width&&row){result.push(row.trim());row=''}
   for(const ch of token){
    if(ctx.measureText(row+ch).width>width){result.push(row);row=''}
    row+=ch
   }
  }
  if(row.trim())result.push(row.trim())
 }
 return result
}
function cardFrame(item,img){
 const c=document.createElement('canvas');c.width=900;c.height=1240;
 const g=c.getContext('2d');
 g.fillStyle='#fff4de';g.beginPath();g.roundRect(0,0,900,1240,24);g.fill();
 const scale=Math.min(830/img.width,680/img.height);
 g.drawImage(img,(900-img.width*scale)/2,365-img.height*scale/2,img.width*scale,img.height*scale);
 g.textAlign='center';g.fillStyle='#652746';
 g.font='italic 60px Times New Roman';g.fillText(item.title,450,789,830);
 let size=42,rows;
 do{g.font=size+'px Arial';rows=lines(g,item.wish,808);if(rows.length*size*1.31<385)break;size--}while(size>10);
 rows.forEach((row,i)=>g.fillText(row,450,1014+(i-(rows.length-1)/2)*size*1.31,810));
 return c
}
async function soundtrack(seconds){
 const rate=44100,ctx=new OfflineAudioContext(2,Math.ceil(seconds*rate),rate);
 const buffer=await ctx.decodeAudioData(await (await fetch('./christmas.mp3')).arrayBuffer());
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffer;source.loop=true;
 gain.gain.setValueAtTime(.8,0);gain.gain.setValueAtTime(.8,seconds-2);gain.gain.linearRampToValueAtTime(0,seconds);
 source.connect(gain).connect(ctx.destination);source.start();sleighSound(ctx,ctx.destination,.86);
 return ctx.startRendering()
}
export async function exportMovie({format,items,style,signal,report}){
 if(!window.VideoEncoder||!window.AudioEncoder)throw Error('Hãy mở bằng Chrome hoặc Edge trên máy tính để xuất MP4.');
 const [width,height]=format.split('x').map(Number),fps=24;
 const video={codec:'avc1.420028',width,height,framerate:fps,bitrate:width*height*5,avc:{format:'avc'}};
 const audio={codec:'mp4a.40.2',sampleRate:44100,numberOfChannels:2,bitrate:160000};
 if(!(await VideoEncoder.isConfigSupported(video)).supported||!(await AudioEncoder.isConfigSupported(audio)).supported)
  throw Error('Thiết bị cần bộ mã hóa H.264 và AAC. Thử Chrome hoặc Edge trên Windows.');
 const {Muxer,ArrayBufferTarget}=await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs');
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width,height,frameRate:fps},audio:{codec:'aac',numberOfChannels:2,sampleRate:44100},fastStart:'in-memory',firstTimestampBehavior:'offset'});
 const frame=document.createElement('iframe');
 frame.style.cssText='position:fixed;left:-5000px;top:0;width:'+width+'px;height:'+height+'px;border:0;pointer-events:none';
 frame.src='./?studio=1&film=1';
 document.body.append(frame);
 let failure;
 const error=e=>{failure=e};
 const ve=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error});
 const ae=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error});
 const pause=ms=>new Promise(done=>setTimeout(done,ms));
 function check(){signal.throwIfAborted();if(failure)throw failure}
 try{
  const cards=await Promise.all(items.map(async(item,i)=>cardFrame(item,await picture(item,i))));
  const schedule=[];let duration=17;
  for(const item of items){
   const length=1.5+Math.max(4,Math.ceil(item.wish.length/24));
   schedule.push({start:duration,end:duration+length});duration+=length
  }
  duration+=3;
  const music=await soundtrack(duration);
  for(let i=0;!frame.contentWindow.filmReady;i++){
   check();if(i>300)throw Error('Không thể tải cảnh 3D. Kiểm tra kết nối rồi thử lại.');
   await pause(100)
  }
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false});
  ve.configure(video);ae.configure(audio);
  for(let i=0;i<music.length;i+=4096){
   check();
   const n=Math.min(4096,music.length-i),data=new Float32Array(n*2);
   for(let ch=0;ch<2;ch++)music.copyFromChannel(data.subarray(ch*n,(ch+1)*n),ch,i);
   const sample=new AudioData({format:'f32-planar',sampleRate:44100,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i*1e6/44100),data});
   ae.encode(sample);sample.close();while(ae.encodeQueueSize>24){check();await pause(4)}
  }
  await ae.flush();
  const frames=duration*fps;
  for(let i=0;i<frames;i++){
   check();const time=i/fps,slot=schedule.findIndex(s=>time>=s.start&&time<s.end);
   ctx.drawImage(frame.contentWindow.renderMovieFrame(time,slot),0,0);
   if(slot>=0){
    const {start,end}=schedule[slot],a=Math.max(0,Math.min(1,(time-start-.48)*2.3,(end-time)*2.5));
    ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#080e26a8';ctx.fillRect(0,0,width,height);
    const scale=Math.min(width*.86/900,height*.89/1240)*(.6+.4*a);
    ctx.translate(width/2,height*(1-.5*a));ctx.scale(scale,scale);ctx.rotate((1-a)*-.12);
    ctx.drawImage(cards[slot],-450,-620);ctx.restore()
   }else if(time>10.5&&style.message){
    const size=Math.round(Math.min(width,height)*.039);
    ctx.font='600 '+size+'px Arial';ctx.textAlign='center';ctx.shadowColor='white';ctx.shadowBlur=10;ctx.fillStyle='#132240';
    ctx.fillText(style.message,width/2,height*.946,width*.92);ctx.shadowBlur=0
   }
   if(time>duration-2.8){
    ctx.save();ctx.globalAlpha=Math.min(1,(time-duration+2.8)*2);
    ctx.fillStyle='#041029cd';ctx.fillRect(0,height*.945,width,height*.055);
    ctx.fillStyle='#fff4df';ctx.textAlign='center';ctx.font=Math.round(Math.min(width,height)*.021)+'px Arial';
    ctx.fillText('We Wish You a Merry Christmas · Kevin MacLeod (incompetech.com) · CC BY 4.0 · Music excerpt',width/2,height*.981,width*.94);
    ctx.restore()
   }
   const sample=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
   ve.encode(sample,{keyFrame:i%(fps*2)===0});sample.close();
   while(ve.encodeQueueSize>5){check();await pause(5)}
   if(i%6===0){report(i/frames);await pause(0)}
  }
  await ve.flush();check();mux.finalize();report(1);
  return new Blob([mux.target.buffer],{type:'video/mp4'})
 }finally{
  frame.remove();if(ve.state!=='closed')ve.close();if(ae.state!=='closed')ae.close()
 }
}
