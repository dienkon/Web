import {create} from 'zustand';
import type {Point,PracticalWork} from '../../../data/practicalWork';

export type HandPose = 'idle' | 'pinch' | 'power' | 'cuff' | 'wash';

export type Station={
 work:PracticalWork; index:number; positions:Record<string,Point>; aim:Point; held:string;
 target?:Point; focus:string; guide:boolean; value:number; turn:number; running:boolean;
 soapPressed:boolean; foamLevel:number; wetLevel:number; handPose:HandPose;
 checkpoint:number; totalCheckpoints:number;
 pointer:(x:number,y:number,id?:string)=>void;
};
export const useStation=create<{active:Station|null}>(()=>({active:null}));
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function objectPositions(work:PracticalWork,index:number,placed:string[]){
 const at:Record<string,Point>=Object.fromEntries(work.objects.map(o=>[o.id,o.at]));
 for(const step of work.steps.slice(0,index)){
   if(step.mode==='drag'||step.mode==='stir')at[step.object]=step.target;
   if(step.mode==='trace'&&step.path)at[step.object]=step.path.at(-1)!;
   for(const p of step.placements||[])at[p.object]=p.target;
 }
 for(const p of work.steps[index]?.placements||[])if(placed.includes(p.object))at[p.object]=p.target;
 for(const o of work.objects)if(o.follow&&index>=o.follow.fromStep){
   const [x,y]=at[o.follow.object];at[o.id]=[x+o.follow.offset[0],y+o.follow.offset[1]];
 }
 if(work.visualId==='instrument-wash')at.hands=index===0?[310,390]:[450,265];
 return at;
}
