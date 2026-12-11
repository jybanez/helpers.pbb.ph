async page=>{
 await page.waitForFunction(()=>['ready','fail'].includes(document.body.dataset.status));
 if(await page.locator('body').getAttribute('data-status')==='fail')throw Error(await page.locator('#results').textContent());
 const bridge=await page.evaluate(()=>new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),url=new URL(location.href);url.hostname='localhost';url.searchParams.set('bridge-probe','1');
  const timer=setTimeout(()=>{frame.remove();reject(Error('Bridge probe timeout'));},8000);
  const receive=e=>{if(e.source!==frame.contentWindow||e.data?.type!=='login-bridge-probe')return;clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();resolve(e.data);};
  window.addEventListener('message',receive);frame.src=url.href;document.body.appendChild(frame);
 }));
 if(!bridge.guarded||!bridge.local)throw Error('Cross-origin guard and explicit local rendering');
 for(const width of [375,1200]){
  await page.setViewportSize({width,height:900});
  const result=await page.evaluate(()=>{
   const link=document.querySelector('.ui-login-forgot-password a'),password=document.querySelector('.ui-password'),input=password.querySelector('input'),eye=password.querySelector('button');
   const a=password.getBoundingClientRect(),b=input.getBoundingClientRect(),c=eye.getBoundingClientRect(),d=link.getBoundingClientRect();
   return !password.contains(link)&&!link.closest('.ui-modal-footer')&&d.top>=b.bottom&&Math.abs(a.height-b.height)<2&&Math.abs((b.top+b.bottom)/2-(c.top+c.bottom)/2)<1;
  });
  if(!result)throw Error('Recovery must be below password with centered eye at '+width);
 }
 await page.locator('input[type=email]').fill('typed@example.com');
 await page.locator('.ui-password button').focus();await page.keyboard.press('Tab');
 if(!await page.locator('.ui-login-forgot-password a').evaluate(el=>el===document.activeElement))throw Error('Tab order');
 await page.keyboard.press('Enter');
 await page.getByRole('heading',{name:'Recovery',exact:true}).waitFor();
 if(await page.evaluate(()=>lastIdentifier)!=='typed@example.com')throw Error('Current email on keyboard activation');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>document.activeElement===document.querySelector('.ui-login-forgot-password a'));
 await page.locator('.ui-password button').click();if(await page.locator('.ui-password input').getAttribute('type')!=='text')throw Error('Password keyboard/toggle unaffected');
 await page.evaluate(()=>login.destroy());
 console.log('PASS login recovery body link, alignment and keyboard focus');
}
