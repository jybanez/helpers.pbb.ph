async page => {
 await page.waitForFunction(()=>document.body.dataset.status==='ready');
 for (const width of [320,375]) for (const theme of ['light','dark']) {
  await page.setViewportSize({width,height:812});
  await page.evaluate(({theme})=>{
   document.documentElement.dataset.theme=theme;
   const sample=create(h,{}, {brandText:'Quotes Library',brandMedia:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>',mobileLayout:'collapse',mobileMenuTrigger:'brand',items:[{id:'discover',label:'Discover'}]});
   const brand=sample.getMobileMenuTrigger(),wrap=brand.querySelector('.ui-navbar-brand-chevron'),svg=wrap.querySelector('svg'),label=brand.querySelector('.ui-navbar-brand-text');
   if(svg.outerHTML!==icons.createIcon('navigation.chevron-down',{size:16,decorative:true}).outerHTML)throw Error('Exact catalog chevron');
   const a=wrap.getBoundingClientRect(),b=label.getBoundingClientRect();
   if(Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)>1||a.width!==16||a.height!==16)throw Error('Chevron vertical alignment');
   if(getComputedStyle(svg).stroke!==getComputedStyle(brand).color)throw Error('Chevron current text color');
   brand.click();if(brand.getAttribute('aria-expanded')!=='true'||getComputedStyle(wrap).transform==='none')throw Error('Expanded rotation');
   sample.destroy();
  },{theme});
 }
 await page.setViewportSize({width:375,height:812});
 await page.evaluate(async()=>{
  const assert=(v,m)=>{if(!v)throw Error(m);out.textContent+=`PASS ${m}\n`;};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));let home=0,selected='',takeover;
  const nav=create(h,{}, {brandText:'Quotes Library',brandMedia:'<span>Q</span>',mobileLayout:'collapse',mobileMenuTrigger:'brand',mobileMenuWidth:'navbar',items:[{id:'discover',label:'Discover'},{id:'authors',label:'Authors'}],actions:[{id:'search',label:'Search',mobileCollapse:false},{id:'avatar',label:'Avatar',mobileCollapse:false},{id:'auth',label:'Sign-in'}],onNavigate:item=>{if(item.id==='brand')home++;else selected=item.id;},onAction:item=>{if(item.id==='search'||item.id==='auth')takeover=nav.closeMobileMenu({restoreFocus:false}).then(closed=>{if(closed)document.querySelector('#search-target').focus();});}});
  window.nav=nav;
  const brand=nav.getMobileMenuTrigger();assert(brand===h.querySelector('.ui-navbar-brand')&&!h.querySelector('.ui-navbar-mobile-toggle'),'brand replaces separate hamburger');
  assert(h.querySelectorAll('.ui-navbar-mobile-action').length===2,'Search and avatar remain header actions');
  brand.click();await wait(300);let panel=document.getElementById(brand.getAttribute('aria-controls'));
  assert(brand.getAttribute('aria-expanded')==='true'&&nav.getState().mobileMenuOpen,'expanded state');
  assert(panel.querySelector('[role=menuitem]').textContent==='Discover','Discover first');
  const pr=panel.getBoundingClientRect(),nr=h.querySelector('nav').getBoundingClientRect();assert(Math.abs(pr.width-nr.width)<2&&Math.abs(pr.top-nr.bottom)<2,'panel spans navbar below header');
  let focuses=0;const originalFocus=brand.focus.bind(brand);brand.focus=(...args)=>{focuses++;return originalFocus(...args);};
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await nav.closeMobileMenu();await wait(300);
  assert(brand.getAttribute('aria-expanded')==='false'&&document.activeElement===brand&&focuses===1,'Escape restores trigger only once');
  brand.click();await wait(40);h.querySelector('.ui-navbar-mobile-action').click();await takeover;await wait(300);assert(document.activeElement.id==='search-target'&&!document.querySelector('.ui-menu'),'Search takeover settles without focus theft');
  brand.click();await wait(40);panel=document.getElementById(brand.getAttribute('aria-controls'));[...panel.querySelectorAll('[role=menuitem]')].find(el=>el.textContent==='Sign-in').click();await takeover;await wait(300);assert(document.activeElement.id==='search-target','signed-out auth takeover settles');
  brand.click();await wait(40);panel=document.getElementById(brand.getAttribute('aria-controls'));panel.querySelector('[role=menuitem]').click();await nav.closeMobileMenu();assert(selected==='discover','existing navigation callback');
  brand.click();await wait(40);const closing=nav.closeMobileMenu({restoreFocus:false});brand.click();assert(await closing===false&&nav.getState().mobileMenuOpen,'reopen cancels pending close with false result');
  const pending=nav.closeMobileMenu({restoreFocus:false});nav.destroy();assert(await pending===true&&!document.querySelector('.ui-menu'),'destroy settles cleanup');
  window.nav=create(h,{}, {brandText:'Quotes Library',mobileLayout:'collapse',mobileMenuTrigger:'brand',mobileMenuWidth:'navbar',items:[{id:'discover',label:'Discover'}],onNavigate:()=>home++});
  window.getHome=()=>home;
 });
 await page.locator('.ui-navbar-brand').focus();
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>nav.getState().mobileMenuOpen);
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('.ui-menu'));
 if(!await page.locator('.ui-navbar-brand').evaluate(el=>el===document.activeElement))throw Error('Keyboard Escape focus');
 await page.setViewportSize({width:1200,height:800});
 await page.locator('.ui-navbar-brand').click();
 const ok=await page.evaluate(()=>getHome()===1&&!nav.getMobileMenuTrigger()&&!document.querySelector('.ui-menu')&&!h.querySelector('.ui-navbar-brand').hasAttribute('aria-haspopup')&&getComputedStyle(h.querySelector('.ui-navbar-brand-chevron')).display==='none');
 if(!ok)throw Error('Desktop brand must navigate Home without popup semantics');
 await page.evaluate(()=>nav.destroy());
 await page.setViewportSize({width:320,height:568});
 await page.evaluate(()=>{
  window.nav=create(h,{}, {brandText:'Quotes Library',mobileLayout:'collapse',mobileMenuTrigger:'brand',mobileMenuWidth:'navbar',items:Array.from({length:18},(_,i)=>({id:'item-'+i,label:'Navigation '+i}))});
  nav.getMobileMenuTrigger().click();
 });
 await page.waitForTimeout(300);
 await page.evaluate(()=>{
  const menu=document.getElementById(nav.getMobileMenuTrigger().getAttribute('aria-controls'));
  if(getComputedStyle(menu).overflowY!=='auto'||menu.scrollHeight<=menu.clientHeight)throw Error('Long panel must scroll');
  menu.scrollTop=menu.scrollHeight;
  const last=menu.querySelector('[data-menu-index="17"]'),a=last.getBoundingClientRect(),b=menu.getBoundingClientRect();
  if(menu.scrollTop<=0||a.bottom>b.bottom+1||a.top<b.top||b.bottom>innerHeight)throw Error('Last item must be reachable within short viewport');
  last.focus();if(document.activeElement!==last)throw Error('Last item keyboard focus');
  nav.destroy();
 });
 console.log('PASS mobile brand panel, cleanup, auth/Search focus and desktop Home');
}
