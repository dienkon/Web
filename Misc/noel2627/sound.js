export function sleighSound(synth,output,now){
 for(let i=0;i<3;i++){
  const t=now+i*.405,d=i===2?.55:.34;
  const voice=synth.createOscillator();voice.type='sawtooth';
  voice.frequency.setValueAtTime(86,t);voice.frequency.linearRampToValueAtTime(139-i*9,t+.076);
  voice.frequency.exponentialRampToValueAtTime(74,t+d);
  for(const [freq,level] of [[480,.23],[855,.116],[2340,.05]]){
   const filter=synth.createBiquadFilter(),amp=synth.createGain();
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=6;
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(level,t+.06);
   amp.gain.exponentialRampToValueAtTime(.0001,t+d);
   voice.connect(filter).connect(amp).connect(output)
  }
  voice.start(t);voice.stop(t+d)
 }
 for(let j=0;j<7;j++){
  const t=now+.16*j+.78;
  for(const ratio of [1,2.72,4.08]){
   const osc=synth.createOscillator(),a=synth.createGain();
   osc.frequency.value=[988,1318,1568,1976][j%4]*ratio;
   a.gain.setValueAtTime(.037/ratio,t);a.gain.exponentialRampToValueAtTime(.0001,t+.57);
   osc.connect(a).connect(output);osc.start(t);osc.stop(t+.6)
  }
 }
}
