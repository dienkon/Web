import {test} from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {createCatalogIndex,findChain,analyzeChain} from "../shared/chemistry/reaction-catalog.mjs";
import {loadSharedReactionCatalog} from "../shared/chemistry/catalog-loader.mjs";
const bundle=await build({entryPoints:["dau-truong/src/features/gameplay/roundEngine.ts"],bundle:true,write:false,format:"esm"});
const {scoreRound,judge}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
test("classroom scoring uses submission order and halves unsimplified ratios",()=>{
 const q={mode:"balance",answers:[4,5,4,6],timeLimitSec:20};
 const r={totalRounds:5,currentRound:1,roundEndTime:21000,players:{a:{score:0,streak:4},b:{score:0},c:{score:0}}};
 const score=(s)=>scoreRound(r,"a",q,s,1000);
 assert.equal(score("4 5 4 6").score,2.6);
 assert.equal(score("8 10 8 12").score,1.3);
 assert.equal(score("8 10 8 12").streak,0);
 for(const s of ["","0 0 0 0","-4 -5 -4 -6","4.0 5 4 6","4 5 4"])assert.equal(judge(q,s).correct,false);
 r.roundEndTime=0;assert.equal(score("4 5 4 6").score,2);
 r.roundEndTime=21000;r.players.b.submittedRound=1;assert.equal(score("4 5 4 6").score,2);
 r.players.c.submittedRound=1;assert.equal(score("4 5 4 6").score,1.6);
});
test("water may start a synthesis without introducing a generic water bridge",async()=>{
 const idx=createCatalogIndex(await loadSharedReactionCatalog());
 for(const start of ["H2O"," H₂O ","H 2 O"]){
 const result=findChain(idx,start,"NaOH");
 assert.equal(result.steps.length,1);
 assert.deepEqual(result.steps[0].reagents,["Na2O"]);
 }
 assert.equal(analyzeChain(idx,"H₂O → NaOH").status,"found");
 assert.equal(analyzeChain(idx,"Fe → FeCl3 → Fe(OH)3 → Fe2O3").status,"found");
 assert.equal(findChain(idx,"S","H2SO4",{minSteps:3}).steps.length,3);
 assert.equal(findChain(idx,"CH4","CH3COOC2H5",{minSteps:5}).steps.length,5);
});
