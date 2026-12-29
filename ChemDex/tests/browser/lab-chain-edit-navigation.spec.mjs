import {test, expect} from '@playwright/test';

test('lesson search accepts subscripts and retains the chosen row and chain across tabs',async({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>localStorage.setItem('chemdex_lab_interactive_tour_v2',JSON.stringify({index:0,completed:false,done:[],vesselId:null})));
  await page.goto('/lab-3d/',{waitUntil:'domcontentloaded'});
  const palette=page.locator('.lab-measurement-palette');
  await palette.locator('summary').click({timeout:60000});
  for(const [key,label] of [['temperature','Nhiệt độ mẫu'],['ph','pH của mẫu'],['mass','Tổng khối lượng bình và mẫu']]){
    const meter=palette.locator('[data-reading='+key+']');
    await expect(meter).toHaveAccessibleName(new RegExp(label));
    await expect(meter).toHaveAccessibleDescription(/.+/);
  }
  await palette.locator('summary').click();
  await page.locator('[data-tour=catalog-toggle]').click({timeout:60000});
  await page.locator('[data-tour=lessons-tab]').click();
  const lessons=page.locator('.lab-lessons');
  const search=lessons.getByLabel('Tìm phản ứng',{exact:true});
  await search.fill(' CuSO₄ ');
  const iron=lessons.locator('[data-lesson-id="fe_cuso4"]');
  await expect(iron).toContainText('nâu đỏ');
  await iron.click();
  const back=lessons.getByRole('button',{name:'← Danh mục'});
  await expect(back).toBeFocused();
  await back.click();
  await expect(iron).toBeFocused();
  await search.fill('không-có-phản-ứng-này');
  await lessons.getByRole('button',{name:'Xóa bộ lọc'}).click();
  await expect(search).toHaveValue('');
  const later=lessons.locator('[data-lesson-id]').nth(35);
  await later.click();
  await back.click();
  await expect(later).toBeFocused();
  await expect(later).toBeInViewport();
  const catalog=lessons.getByRole('button',{name:'Kho mở rộng & chuỗi'});
  await catalog.click();
  await lessons.getByRole('button',{name:'Chuỗi phản ứng',exact:true}).click({timeout:30000});
  const chain=lessons.getByLabel('Chuỗi chất cần phân tích');
  await chain.fill('Fe -> FeCl2');
  await lessons.getByRole('button',{name:'Mẫu nhanh',exact:true}).click();
  await catalog.click();
  await expect(chain).toBeVisible();
  await expect(chain).toHaveValue('Fe -> FeCl2');
});
