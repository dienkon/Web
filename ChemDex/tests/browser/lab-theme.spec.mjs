import { test, expect } from '@playwright/test';

test('lesson labels stay readable across theme changes without resetting the bench',async ({page},info)=>{
  test.setTimeout(150000);
  await page.addInitScript(()=>{
    localStorage.setItem('chemdex_lab_interactive_tour_v2', JSON.stringify({index:0,completed:false,done:[],vesselId:null}));
  });
  await page.setViewportSize({width:1440,height:900});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|WebGL.*INVALID_|THREE.*ERROR/i.test(m.text()))errors.push(m.text())});
  await page.goto('/lab-3d/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-tour=catalog-toggle]').click({timeout:60000});
  const lessons=page.locator('[data-tour=lessons-tab]');
  await lessons.click();
  const left=page.locator('.lab-lessons');
  const query=left.getByPlaceholder('Tìm công thức, hiện tượng, chủ đề…');
  await query.fill('NaOH');
  await expect(left.getByText('HCl + NaOH',{exact:true}).first()).toBeVisible();
  await left.getByRole('button',{name:'Mẫu nhanh',exact:true}).click();
  const example=left.getByRole('button',{name:'Đồng bám trên sắt',exact:true});
  await example.click();
  await page.mouse.move(500,500);
  const toggle=page.locator('#cd-theme-toggle');
  for(const theme of ['dark','light','dark']){
    if(await page.locator('html').getAttribute('data-theme')!==theme)await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    await expect(example).toHaveAttribute('aria-pressed','true');
    await expect(lessons).toHaveAttribute('aria-pressed','true');
    await page.waitForFunction(()=>!document.documentElement.dataset.themeTransition);
    const ratios=await page.locator('.lab-inventory-tabs button[aria-pressed],.lab-measurement-palette summary,.lab-lessons section[aria-label="Phản ứng chạy ngay"] :is(h3,h3+p)').evaluateAll(nodes=>nodes.map(node=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      function paint(color){
        ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
        const rgb=Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);
        return rgb.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+.055)/1.055)**2.4)
          .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],.05);
      }
      const backgrounds=['white'];
      for(let e=node;e;e=e.parentElement)backgrounds.unshift(getComputedStyle(e).backgroundColor);
      backgrounds.pop();paint('white');
      const bg=backgrounds.map(paint).at(-1),fg=paint(getComputedStyle(node).color);
      return [node.innerText,Math.max(fg/bg,bg/fg)];
    }));
    expect(ratios.length).toBeGreaterThanOrEqual(7);
    for(const [label,ratio] of ratios)expect(ratio,label).toBeGreaterThanOrEqual(4.5);
    await info.attach(theme,{body:await page.screenshot(),contentType:'image/png'});
  }
  await left.getByRole('button',{name:'Bài thực hành',exact:true}).click();
  await expect(query).toHaveValue('NaOH');
  await page.locator('.lab-measurement-palette summary').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lab-measurement-palette summary')).toBeFocused();
  expect(errors).toEqual([]);
});
