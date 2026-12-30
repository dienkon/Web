import {test,expect} from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('photo retry works when the local language model cannot be fetched',async({page,context})=>{
  const photos=[];
  await context.route('**/ocr/*.traineddata.gz', route=>route.abort());
  await context.route('**/api/gemini/verify/**', async route=>{
    const body=route.request().postDataJSON();
    if(body.action==='read-image'){
      photos.push(body.image);
      await route.fulfill({json:{text:'Fe + O2 -> Fe2O3'}});
    } else {
      await route.fulfill({status:503,json:{error:'Test offline'}});
    }
  });
  await page.goto('/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/');
  const src=await page.evaluate(()=>{
    const c=document.createElement('canvas');
    c.width=600; c.height=120;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,600,120);
    ctx.fillStyle='#111'; ctx.font='40px Arial'; ctx.fillText('Fe + O2 -> Fe2O3',22,76);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#image-drop-zone input[type=file]').setInputFiles({
    name:'iron.png',mimeType:'image/png',buffer:Buffer.from(src,'base64')
  });
  await expect(page.getByText(/Chưa đọc được ảnh trên thiết bị/)).toBeVisible();
  expect(photos).toHaveLength(0);
  await page.getByRole('button',{name:/Gửi ảnh cho ChemAI/}).click();
  await expect(page.locator('#raw-ocr-textarea')).toHaveValue('Fe + O2 -> Fe2O3');
  expect(photos).toHaveLength(1);
  expect(photos[0]).toMatch(/^\/9j\//);
});
