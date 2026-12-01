// Consent is handled only on Khan pages and inside recognized consent dialogs.
async function acceptKhanCookies(page){
 let host;try{host=new URL(page.url()).hostname;}catch{return false;}
 if(host!=='khanacademy.org'&&!host.endsWith('.khanacademy.org'))return false;
 const selectors=['#onetrust-accept-btn-handler','#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll','[data-testid="cookie-banner"] button','[role="dialog"] button','#onetrust-banner-sdk button'];
 for(const frame of page.frames())for(const selector of selectors){
  const buttons=frame.locator(selector);const count=Math.min(await buttons.count().catch(()=>0),15);
  for(let i=0;i<count;i++){const button=buttons.nth(i);if(!await button.isVisible().catch(()=>false))continue;
   const label=(await button.innerText().catch(()=>'')).trim();
   if(selector.startsWith('#onetrust-accept')||selector.startsWith('#Cybot')||/^(accept (all|cookies|all cookies)|allow all|chấp nhận( tất cả)?|đồng ý( tất cả)?)$/i.test(label)){
    if(selector.includes('dialog')){const content=await button.evaluate(el=>{const dialog=el.closest('[role="dialog"]')?.cloneNode(true);if(!dialog)return '';for(const child of dialog.querySelectorAll('button,[role="button"]'))child.remove();return dialog.textContent||'';}).catch(()=>'');if(!/cookie|quyền riêng tư|privacy/i.test(content))continue;}
    await button.click({timeout:2000}).catch(()=>{});return true;
   }
  }
 }
 return false;
}
module.exports={acceptKhanCookies};
