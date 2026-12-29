import {test, expect} from '@playwright/test';

test('Lab 3D invalidates chain results after editing and restores the selected reaction',async({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>localStorage.setItem('chemdex_lab_interactive_tour_v2',JSON.stringify({index:0,completed:false,done:[],vesselId:null})));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/shader error|WebGL.*INVALID_/i.test(m.text()))errors.push(m.text())});
  await page.goto('/lab-3d/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-tour=catalog-toggle]').click({timeout:60000});
  await page.locator('[data-tour=lessons-tab]').click();
  await page.getByRole('button',{name:'Kho mở rộng & chuỗi'}).click();
  const panel=page.getByRole('region',{name:'Kho phản ứng và chuỗi'});
  await panel.getByRole('button',{name:'Chuỗi phản ứng',exact:true}).click({timeout:30000});
  const analyze=panel.getByRole('button',{name:'Phân tích chuỗi',exact:true});
  await analyze.click();
  const result=panel.locator('div[aria-live="polite"]').first();
  await expect(result).toContainText('Bước 1');
  await panel.getByLabel('Chuỗi chất cần phân tích').fill('Fe -> FeCl2');
  await expect(result).toHaveCount(0,{timeout:3000});
  await panel.getByRole('button',{name:'Tìm chuỗi',exact:true}).click();
  await expect(result).toBeAttached();
  await panel.getByLabel('Chất đầu của chuỗi').fill('Zn');
  await expect(result).toHaveCount(0);
  await panel.getByRole('button',{name:'Tra cứu',exact:true}).click();
  const item=panel.locator('[data-reaction-id]').nth(14);
  await item.click();
  await panel.getByRole('button',{name:'← Kết quả tra cứu'}).click();
  await expect(item).toBeFocused();
  await expect(item).toBeInViewport();
  expect(errors).toEqual([]);
});

test('sample chains can retry after a network interruption without resetting the bench', async ({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>localStorage.setItem('chemdex_lab_interactive_tour_v2',JSON.stringify({index:0,completed:false,done:[],vesselId:null})));
  // The service worker can satisfy HTTP routes from its own cache. Reject
  // at the page fetch boundary to exercise both catalog URL fallbacks.
  await page.addInitScript(()=>{
    const original=window.fetch.bind(window);
    window.fetch=(input,options)=>{
      const url=new URL(input instanceof Request ? input.url : input,location.href);
      if(url.pathname.endsWith('/reaction-chains.generated.json') && !window.chainNetworkRestored)
        return Promise.reject(new TypeError('Simulated offline dataset'));
      return original(input,options);
    };
  });
  await page.goto('/lab-3d/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-tour=catalog-toggle]').click({timeout:60000});
  await page.locator('[data-tour=lessons-tab]').click();
  await page.getByRole('button',{name:'Kho mở rộng & chuỗi'}).click();
  const panel=page.getByRole('region',{name:'Kho phản ứng và chuỗi'});
  await panel.getByRole('button',{name:'Chuỗi phản ứng',exact:true}).click({timeout:30000});
  const input=panel.getByLabel('Chuỗi chất cần phân tích');
  await input.fill('Fe -> FeCl2');
  await panel.getByRole('button',{name:'Mở kho chuỗi mẫu 3 bước'}).click();
  const retry=panel.getByRole('button',{name:'Thử tải lại chuỗi mẫu'});
  await expect(retry).toBeVisible();
  await page.evaluate(()=>{window.chainNetworkRestored=true});
  await retry.click();
  await expect(panel.getByLabel('Lọc chuỗi mẫu theo chất')).toBeVisible({timeout:30000});
  await expect(input).toHaveValue('Fe -> FeCl2');
});
