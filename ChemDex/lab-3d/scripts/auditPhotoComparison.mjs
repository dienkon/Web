import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const origin = process.env.LAB_AUDIT_ORIGIN || 'http://127.0.0.1:29836/';
const output = process.env.LAB_AUDIT_OUTPUT || 'coverage/photoAudit';
mkdirSync(output, {recursive:true});
const cases = process.argv.slice(2);
const browser = await chromium.launch({ channel:'chrome', headless:true, args:['--enable-webgl','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport:{width:1366,height:820} });
  page.setDefaultTimeout(90000);
  const errors = [];
  // Inspect the very blob sent to the download, including when the browser's
  // temporary folder is on a different Windows volume.
  await page.addInitScript(()=>{
    const create=URL.createObjectURL.bind(URL);
    URL.createObjectURL=blob=>{
      if(blob.type==='image/png')window.lastPNG=blob;
      return create(blob);
    };
  });
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{if(m.type()==='error' && /WebGL|shader/.test(m.text()))errors.push(m.text())});
  await page.addInitScript(()=>localStorage.setItem('chemdex_lab_interactive_tour_v2',
    JSON.stringify({index:0,completed:true,done:[],vesselId:null})));
  await page.goto(origin+'?mode=auto',{waitUntil:'domcontentloaded'});
  const button = name => page.getByRole('button',{name,exact:true});
  const compare = button('So sánh hiện tượng'), bar = page.locator('[data-auto-phase]');
  const dialog = page.getByRole('dialog',{name:'So sánh hiện tượng'});
  const a = page.getByLabel('Mốc A',{exact:true}), b = page.getByLabel('Mốc B',{exact:true});
  let first = true;
  for (const id of cases.length ? cases : ['cuso4_naoh','fe_cl2_burn','cuso4_hydration']) {
    await button(first?'Chọn phản ứng':'Hiện danh mục tự động').click();
    await page.locator('[data-tour-reaction="'+id+'"]').click();
    await page.getByLabel('Tốc độ tự động').selectOption('4');
    if(first){
      first=false;
      await page.waitForSelector('[data-photo-count]:not(:disabled)');
      await compare.click();
      await page.locator('[data-auto-paused="true"]').waitFor();
      const t=await bar.getAttribute('data-auto-elapsed');
      await page.waitForTimeout(550);
      assert.equal(await bar.getAttribute('data-auto-elapsed'),t);
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'detached'});
      await page.locator('[data-auto-paused="false"]').waitFor();
    }
    await page.locator('[data-auto-phase="complete"],[data-auto-phase="error"]').waitFor();
    assert.equal(await bar.getAttribute('data-auto-phase'),'complete',await page.getByTestId('auto-caption').textContent());
    await button('Tạm dừng tự động').click();
    await page.locator('[data-auto-paused="true"]').waitFor();
    await page.screenshot({path:output+'/'+id+'-playback.jpg'});
    await compare.click();
    await dialog.waitFor();
    const count = Number(await page.locator('[data-photo-count]').getAttribute('data-photo-count'));
    assert.ok(count>=2 && count<=11);
    const labels = await a.locator('option').allTextContents();
    assert.equal(labels.length,count);
    assert.match(labels.at(-1),/Kết quả/);
    const defaultA = await a.inputValue(), defaultB = await b.inputValue();
    assert.ok(+defaultA < +defaultB);
    const slider=page.getByRole('slider',{name:'Vạch so sánh'});
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'51');
    const area=await slider.boundingBox();
    await page.mouse.move(area.x+area.width*.51,area.y+area.height/2);
    await page.mouse.down();
    await page.mouse.move(area.x+area.width*.28,area.y+area.height/2,{steps:5});
    await page.mouse.up();
    assert.ok(Number(await slider.inputValue())<32);
    await slider.press('Home');
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'1');
    await page.mouse.click(area.x+area.width*.5,area.y+area.height/2);
    assert.ok(Math.abs(Number(await slider.inputValue())-50)<2);
    await dialog.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    assert.ok(await dialog.locator('img').evaluateAll(imgs=>imgs[0].src!==imgs[1].src));
    const text=await dialog.innerText();
    console.log(id,labels,defaultA,defaultB,text.split('\n').filter(t=>/Đã lắng|Mô phỏng|tua nhanh/.test(t)));
    if(id==='cuso4_naoh') {
      assert.match(labels[+defaultA],/Bắt đầu lắng/);
      assert.match(text,/Đã lắng 9[0-9]/);
      assert.match(text,/tua nhanh/);
    }
    if(id==='fe_cl2_burn'||id==='cuso4_hydration') assert.doesNotMatch(text,/Đã lắng/);
    if(id==='cuso4_hydration') {
      assert.match(labels[+defaultA],/Trước khi thêm/);
      const colors = await dialog.locator('img').evaluateAll(images=>images.map(image=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=16;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,430,235,100,70,0,0,16,16);
        const bytes=ctx.getImageData(0,0,16,16).data;
        let blue=0;
        for(let i=0;i<bytes.length;i+=4)blue+=(bytes[i+2]-bytes[i])/256;
        return blue;
      }));
      console.log('blue minus red, final and initial',colors);
      assert.ok(colors[0]>colors[1]+35);
    }
    await page.screenshot({path:output+'/'+id+'-compare.jpg'});
    const pending=page.waitForEvent('download');
    await button('Lưu ảnh PNG').click();
    const download=await pending;
    const path=output+'/'+id+'.png';
    assert.equal(await download.failure(),null);
    assert.ok(download.suggestedFilename().startsWith('ChemDex-'+id+'-'));
    const png=Buffer.from(await page.evaluate(()=>new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=reject;
      reader.readAsDataURL(window.lastPNG);
    })),'base64');
    writeFileSync(path,png);
    assert.equal(png.readUInt32BE(16),2048);
    assert.equal(png.readUInt32BE(20),924);
    assert.ok(png.length>50000);
    await a.selectOption('0');
    await b.selectOption('1');
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(450);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await page.screenshot({path:output+'/'+id+'-phone.jpg'});
    await button('Đóng so sánh').click();
    await dialog.waitFor({state:'detached'});
    await page.waitForTimeout(350);
    assert.equal(await bar.getAttribute('data-auto-paused'),'true');
    await button('Làm lại thí nghiệm').click();
    await page.locator('[data-photo-count="0"]').waitFor();
    assert.ok(await compare.isDisabled());
    await page.setViewportSize({width:1366,height:820});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS');
} finally { await browser.close(); }
