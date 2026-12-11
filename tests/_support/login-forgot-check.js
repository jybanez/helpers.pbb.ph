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
 for(const kind of ['link','button'])for(const width of [375,1200]){
  await page.evaluate(kind=>mountRecovery(kind),kind);
  await page.setViewportSize({width,height:900});
  const selector='.ui-login-forgot-password '+(kind==='link'?'a':'button');
  const result=await page.evaluate(selector=>{
   const control=document.querySelector(selector),password=document.querySelector('.ui-password'),input=password.querySelector('input'),eye=password.querySelector('button');
   const a=password.getBoundingClientRect(),b=input.getBoundingClientRect(),c=eye.getBoundingClientRect(),d=control.getBoundingClientRect();
   return !password.contains(control)&&!control.closest('.ui-modal-footer')&&d.top>=b.bottom&&Math.abs(a.height-b.height)<2&&Math.abs((b.top+b.bottom)/2-(c.top+c.bottom)/2)<1;
  },selector);
  if(!result)throw Error('Recovery must be below password with centered eye: '+kind+' '+width);
  if(kind==='button')await page.screenshot({path:'output/playwright/preset-content-'+width+'.png',animations:'disabled'});
  await page.locator('input[type=email]').fill('typed@example.com');
  await page.locator('.ui-password button').focus();await page.keyboard.press('Tab');
  if(!await page.locator(selector).evaluate(el=>el===document.activeElement))throw Error('Tab order');
  for(const activation of kind==='button'?['Enter','Space','click']:['Enter','click']){
   if(activation==='click')await page.locator(selector).click();else await page.keyboard.press(activation);
   try{await page.getByRole('heading',{name:'Recovery',exact:true}).waitFor({timeout:4000});}catch{throw Error(JSON.stringify({kind,width,activation,state:await page.evaluate(()=>({calls:activationCalls,submits:loginSubmits,active:document.activeElement?.outerHTML,errors:document.querySelector('.ui-form-modal-form-error')?.textContent}))}));}
   if(await page.evaluate(()=>lastIdentifier)!=='typed@example.com')throw Error('Current email on activation');
   if(await page.evaluate(()=>loginSubmits)!==0)throw Error('Recovery must not submit login');
   await page.waitForFunction(()=>[...document.querySelectorAll('[role=dialog]')].some(el=>el.querySelector('.ui-modal-title')?.textContent==='Recovery'&&el.contains(document.activeElement)));
   await page.keyboard.press('Escape');
   await page.getByRole('heading',{name:'Recovery',exact:true,includeHidden:true}).waitFor({state:'detached'});
   await page.waitForFunction(selector=>document.activeElement===document.querySelector(selector),selector);
  }
  if(await page.evaluate(()=>activationCalls)!==(kind==='button'?3:2))throw Error('Exactly one callback per activation');
  await page.locator('.ui-password button').click();if(await page.locator('.ui-password input').getAttribute('type')!=='text')throw Error('Password toggle unaffected');
 }
 await page.evaluate(()=>login.destroy());
 console.log('PASS login recovery link and button, click/Enter/Space, no submit, alignment and focus');
}
