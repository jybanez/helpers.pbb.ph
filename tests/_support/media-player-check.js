async page=>{
 await page.waitForFunction(()=>window.ready);
 const host=page.locator('#host');
 await host.getByRole('button',{name:'Play',exact:true}).click();
 if(!await page.evaluate(()=>player.getState().isPlaying))throw Error('controlled play');
 await host.getByRole('button',{name:'Pause',exact:true}).click();
 const seek=host.getByRole('slider',{name:'Seek media'});await seek.focus();
 await page.keyboard.press('ArrowRight');if(await page.evaluate(()=>player.getState().currentMs)!==15000)throw Error('5-second keyboard seek');
 await page.keyboard.press('End');if(await page.evaluate(()=>player.getState().currentMs)!==120000)throw Error('End clamps to duration');
 await page.keyboard.press('Home');if(await page.evaluate(()=>player.getState().currentMs)!==0)throw Error('Home to start');
 await host.getByRole('button',{name:'Restart',exact:true}).focus();await page.keyboard.press('Space');
 await host.getByRole('button',{name:'Mute',exact:true}).click();
 if(!await page.evaluate(()=>player.getState().muted))throw Error('mute callback');
 await host.getByRole('slider',{name:'Volume',exact:true}).evaluate(el=>{el.value='0.3';el.dispatchEvent(new Event('input',{bubbles:true}));});
 if(await page.evaluate(()=>player.getState().volume)!==.3)throw Error('volume callback');
 for(const width of [320,375,1200]){
  await page.setViewportSize({width,height:700});
  if(!await host.locator('.ui-audio-player-toggle').evaluate(el=>el.getBoundingClientRect().width>=44&&el.getBoundingClientRect().height>=44))throw Error('Accessible playback target');
  if(!await host.evaluate(el=>el.scrollWidth<=el.clientWidth+1))throw Error('Responsive overflow '+width);
  await page.screenshot({path:'output/playwright/media-player-'+width+'.png',animations:'disabled'});
 }
 await page.evaluate(()=>player.update({durationMs:NaN,loading:true}));
 if(!await seek.isDisabled()||!await host.getByRole('button',{name:'Play',exact:true}).isDisabled())throw Error('loading disables playback');
 if(!await host.getByRole('status').textContent().then(t=>t.includes('Loading')))throw Error('visible loading');
 await page.evaluate(()=>player.update({durationMs:Infinity,loading:false}));
 if(!await seek.isDisabled()||!await host.getByRole('status').textContent().then(t=>t.includes('Duration unavailable')))throw Error('unknown duration safe');
 await page.evaluate(()=>{player.update({durationMs:10000,currentMs:50000,volume:8});});
 if(await page.evaluate(()=>player.getState().currentMs)!==10000||await page.evaluate(()=>player.getState().volume)!==1)throw Error('state clamps');
 await page.evaluate(()=>player.update({disabled:true}));if(!await seek.isDisabled())throw Error('disabled state');
 await page.evaluate(()=>player.update({disabled:false},{onTogglePlay:()=>Promise.reject(Error('Playback denied'))}));
 await host.getByRole('button',{name:'Play',exact:true}).click();await host.getByText('Playback denied',{exact:true}).waitFor();
 await page.evaluate(()=>{player.clearError();player.destroy();player.destroy();player.update({durationMs:1});});
 if(await host.locator('*').count())throw Error('destroy removes controls and late updates ignored');
 // Legacy factory shape/methods and action callback remain available.
 const legacy=await page.evaluate(()=>{let toggled=false,sought=0,action=false;const a=makeAudio(document.querySelector('#host'),{durationMs:1000},{onTogglePlay:()=>toggled=true,onSeek:ms=>sought=ms,actions:[{label:'Extra',onClick:()=>action=true}]});document.querySelector('#host .ui-audio-player-toggle').click();a.setCurrent(500);a.setPlaying(true);a.setDuration(2000);document.querySelector('#host .ui-audio-player-action').click();const ok=toggled&&action&&a.getState().currentMs===500&&a.getState().durationMs===2000&&!document.querySelector('#host .ui-audio-player-restart').offsetWidth;a.destroy();return ok;});
 if(!legacy)throw Error('legacy Audio API');
 await page.evaluate(async()=>{const bytes=await fetch('../samples/media/player-demo.webm').then(r=>r.arrayBuffer());window.sampleUrl=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}));document.querySelector('video').src=sampleUrl;});
 // Real HTML video metadata, playback, seek, volume and authoritative event readback.
 await page.locator('video').evaluate(v=>v.readyState>=1?true:new Promise((r,j)=>{v.addEventListener('loadedmetadata',r,{once:true});v.addEventListener('error',()=>j(Error('sample video failed')),{once:true});}));
 await page.evaluate(()=>window.bound=makePlayer(document.querySelector('#bound'),{}, {mediaElement:document.querySelector('video'),showVolume:true}));
 const bound=page.locator('#bound');await bound.getByRole('button',{name:'Play',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('video').paused&&bound.getState().isPlaying);
 await bound.getByRole('button',{name:'Pause',exact:true}).click();await page.waitForFunction(()=>document.querySelector('video').paused);
 await page.evaluate(()=>bound.setCurrent(500));
 if(Math.abs(await page.locator('video').evaluate(v=>v.currentTime)-.5)>.1)throw Error('ms-to-seconds adapter '+JSON.stringify(await page.evaluate(()=>({time:document.querySelector('video').currentTime,state:bound.getState()}))));
 await bound.getByRole('button',{name:'Restart',exact:true}).click();
 if(await page.locator('video').evaluate(v=>v.currentTime)!==0)throw Error('bound restart');
 await bound.getByRole('slider',{name:'Volume',exact:true}).evaluate(el=>{el.value='0.4';el.dispatchEvent(new Event('input',{bubbles:true}));});if(await page.locator('video').evaluate(v=>v.volume)!==.4)throw Error('bound volume');
 await page.evaluate(()=>{const video=document.querySelector('video');video.play=()=>Promise.reject(Error('Autoplay denied'));});
 await bound.getByRole('button',{name:'Play',exact:true}).click();await bound.getByText('Autoplay denied',{exact:true}).waitFor();
 const disposal=await page.evaluate(()=>{const state=bound.getState();bound.destroy();document.querySelector('video').currentTime=.2;document.querySelector('video').dispatchEvent(new Event('timeupdate'));return bound.getState().currentMs===state.currentMs;});
 if(!disposal||await bound.locator('*').count())throw Error('bound teardown removes event handling');
 await page.evaluate(()=>window.complete=makeVideo(document.querySelector('#complete'),{src:sampleUrl,muted:true},{showVolume:true}));
 const complete=page.locator('#complete');
 await complete.getByRole('button',{name:'Play',exact:true}).waitFor();
 await page.waitForFunction(()=>complete.getState().durationMs===3000);
 await complete.getByRole('button',{name:'Play',exact:true}).click();await page.waitForFunction(()=>complete.getState().isPlaying);
 await complete.getByRole('button',{name:'Pause',exact:true}).click();
 await page.evaluate(()=>complete.update({poster:'../samples/media/nonexistent-poster.png',volume:.25,muted:false,disabled:true}));
 if(!await complete.getByRole('slider',{name:'Seek media'}).isDisabled()||await complete.locator('video').evaluate(v=>v.volume)!==.25)throw Error('Video state updates');
 await page.evaluate(()=>complete.update({src:'/missing-video-for-regression.webm',poster:'',disabled:false}));
 await complete.getByRole('status').filter({hasText:/Unable|load|source|format/i}).waitFor();
 await page.waitForFunction(()=>Boolean(complete.video.error));
 if(!await complete.getByRole('button',{name:'Play',exact:true}).isDisabled())throw Error('Video source error visible and disabled');
 await page.evaluate(()=>complete.update({src:sampleUrl,muted:true}));
 await page.waitForFunction(()=>complete.getState().durationMs===3000&&!complete.getState().disabled);
 for(const width of [320,1200]){await page.setViewportSize({width,height:800});if(!await complete.evaluate(el=>el.scrollWidth<=el.clientWidth+1))throw Error('Video overflow');await page.screenshot({path:'output/playwright/video-player-'+width+'.png',animations:'disabled'});}
 const disposed=await page.evaluate(()=>{const video=complete.video;complete.destroy();complete.destroy();complete.update({src:'bad'});URL.revokeObjectURL(sampleUrl);return video.paused&&!video.hasAttribute('src')&&!video.isConnected;});
 if(!disposed||await complete.locator('*').count())throw Error('Video owns and releases media resources');
 console.log('PASS controlled/media/legacy playback, keyboard, loading, errors, volume and cleanup');
}