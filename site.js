'use strict'
// Replace either null with an HTTPS URL when the resource is public.
const resources = {paper:null, github:null}

const $ = (s,root=document)=>root.querySelector(s)
const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s))
const hero = $('#overview')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let zh = false
const locale = (en,cn) => zh?cn:en
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"></use></svg>'
const time = seconds => [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
const trials=[
  [165504,41.97,'Make the bed and put away clothes','整理床铺并收纳衣物'],
  [163334,21.23,'Put a cup in the drawer','将水杯放入抽屉'],
  [163650,28.33,'Fetch a drink from the fridge','从冰箱取饮料放到桌上'],
  [165215,34.27,'Move a pillow to the sofa','将抱枕放到沙发上'],
  [204338,35.63,'Carry a stool to the table','把凳子搬到餐桌旁'],
  [203101,39.2,'Push the cart to the fridge','将推车推到冰箱旁'],
  [210657,31.93,'Lift a box onto a shelf','把收纳箱搬上货架'],
  [204956,59.03,'Return a bottle to the fridge','把饮料放回冰箱'],
  [184225,38.23,'Gather toys into a basket','把玩偶收进篮子'],
  [185146,41.4,'Lift a basket and collect a toy','提起篮子，收拾桌上的玩偶'],
  [182044,39.2,'Store a bottle in the cabinet','把瓶子收进橱柜'],
  [185546,37.43,'Clear a cup from the table','把餐桌上的杯子收进抽屉'],
  [205834,29.03,'Open the dresser drawer','打开收纳柜抽屉'],
  [183507,26.83,'Pick up a pillow from the floor','捡起地上的抱枕'],
  [165047,34.8,'Arrange a sofa cushion','摆放沙发抱枕'],
  [172332,32.2,'Clear paper from the counter','清理台面上的纸袋和纸团'],
  [114411,32.3,'Regain reach after a pull','拉拽后恢复站位并搬运抱枕'],
  [113627,40.06,'Follow a cup moved three times','水杯三次移位后重新抓取']
]
const trialName=id=>locale(...trials.find(t=>t[0]===id).slice(2))
const categories=[trials.slice(0,16),trials.slice(16)]
const portraits=new Set([163650,205834,172332])
const changePlayback=()=>document.dispatchEvent(new Event('playback-change'))


// Navigation and optional project links
const header=$('#header')
const sections=$$('main>section')
const navLinks=$$('#navigation a')
function syncNav(){
  header.classList.toggle('solid',scrollY>32)
  const section=sections.filter(el=>el.getBoundingClientRect().top<=Math.min(innerHeight*.35,280)).pop()
  const end=Math.ceil(innerHeight+scrollY)>=document.documentElement.scrollHeight-2
  navLinks.forEach(el=>{
    if(el.hash==='#'+(end?sections.at(-1).id:section?.id))el.setAttribute('aria-current','location')
    else el.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',syncNav,{passive:true})
window.addEventListener('resize',syncNav)
function menu(open){
  header.classList.toggle('open',open)
  $('#menu-toggle').setAttribute('aria-expanded',open)
  $('#menu-toggle use').setAttribute('href',open?'#close':'#menu')
}
$('#menu-toggle').addEventListener('click',()=>menu(!header.classList.contains('open')))
document.addEventListener('click',e=>{ if(!e.target.closest('#menu-toggle'))menu(false) })
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false)
  if(e.code==='Space' && e.target===document.body && activePlayer){
    e.preventDefault()
    activePlayer.pause()
  }
})
let noticeTimeout
for(const el of $$('.resource')){
  const kind=el.dataset.resource
  if(resources[kind]){
    el.href=resources[kind]
    el.target='_blank'
    el.rel='noopener noreferrer'
    el.removeAttribute('aria-haspopup')
    el.removeAttribute('role')
    continue
  }
  el.removeAttribute('aria-haspopup')
  el.setAttribute('aria-label',kind==='paper'?'Paper, coming soon':'GitHub, coming soon')
  const announce=()=>{
    const msg=kind==='paper'?locale('Paper coming soon','论文即将发布'):locale('GitHub repository coming soon','代码仓库即将开放')
    $('#notice').textContent=msg
    $('#notice').classList.add('visible')
    clearTimeout(noticeTimeout)
    noticeTimeout=setTimeout(()=>$('#notice').classList.remove('visible'),2400)
  }
  el.addEventListener('click',announce)
  el.addEventListener('keydown',e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();announce()}
  })
}
function pressed(list,active){
  list.forEach(b=>b.setAttribute('aria-pressed',String(b===active)))
}

// All full-length players share a timeline, pointer scrubbing, keyboard commands and full screen.
let activePlayer=null
const controls=new Map()
const iconButton=(name,svg,label)=>'<button type="button" class="'+name+'" aria-label="'+label+'">'+icon(svg)+'</button>'
function attachPlayer(frame,video,duration,audio=false){
  frame.classList.add('player')
  video.controls=false
  video.playsInline=true
  const title=video.getAttribute('aria-label') || $('#film-title').textContent
  const bar=document.createElement('div')
  bar.className='bar'
  bar.innerHTML=iconButton('play-toggle','play','Play')+
    '<span class="clock current">00:00</span>'+
    '<div class="scrub"><input type="range" min="0" max="'+duration+'" value="0" step="0.01" aria-label="Seek"><output hidden>00:00</output></div>'+
    '<span class="clock duration">'+time(duration)+'</span>'+
    (audio?iconButton('volume','sound','Mute'):'')+
    '<button type="button" class="rate" aria-label="Playback speed">1×</button>'+iconButton('full','expand','Fullscreen')
  frame.insertAdjacentHTML('beforeend',iconButton('big-play','play','Play '+title))
  frame.append(bar)
  const range=$('input',bar), tip=$('output',bar), play=$('.play-toggle',bar), center=$('.big-play',frame)
  let hideTimer, scrubbing=false, resume=false, pending=null
  function ensureSource(){
    // A direct seek on an unplayed video still needs the MP4 index.
    if(video.preload==='none')video.preload='metadata'
    if(video.dataset.src && !video.hasAttribute('src'))video.src=video.dataset.src
  }
  function tell(t){
    const v=Math.max(0,Math.min(duration,t||0))
    range.value=v
    range.style.setProperty('--progress',100*v/duration+'%')
    range.setAttribute('aria-valuetext',time(v)+' / '+time(duration))
    $('.current',bar).textContent=time(v)
  }
  function showControls(){
    clearTimeout(hideTimer)
    frame.classList.remove('idle')
    if(!video.paused && !scrubbing)hideTimer=setTimeout(()=>frame.classList.add('idle'),2300)
  }
  function start(){
    ensureSource()
    if(video.error)video.load()
    if(activePlayer && activePlayer!==video)activePlayer.pause()
    activePlayer=video
    const request=video.play()
    if(request)request.catch(e=>{
      if(e.name!=='AbortError'){
        frame.classList.add('retry')
        frame.dataset.message=locale('Press play to retry','点击播放重试')
      }
    })
  }
  function seek(t){
    ensureSource()
    const v=Math.max(0,Math.min(duration,t))
    if(video.readyState<1)pending=v
    else video.currentTime=v
    tell(v)
  }
  function sync(){
    const playing=!video.paused || scrubbing
    frame.classList.toggle('playing',playing)
    $('.play-toggle use',bar).setAttribute('href',playing?'#pause':'#play')
    play.setAttribute('aria-label',playing?locale('Pause','暂停'):locale('Play','播放'))
    if(playing)frame.classList.remove('retry')
    if(!playing && activePlayer===video)activePlayer=null
    hero.classList.toggle('watching',!!activePlayer)
    showControls()
    changePlayback()
  }
  function toggle(){if(video.paused)start();else video.pause()}
  function fullscreen(){
    ensureSource()
    if(document.fullscreenElement)return document.exitFullscreen()
    if(frame.requestFullscreen)frame.requestFullscreen().catch(()=>video.webkitEnterFullscreen?.())
    else if(video.webkitEnterFullscreen){ensureSource();video.webkitEnterFullscreen()}
  }
  const syncFull=()=> {
    const full=document.fullscreenElement===frame
    $('.full use',bar).setAttribute('href',full?'#shrink':'#expand')
    $('.full',bar).setAttribute('aria-label',full?locale('Exit fullscreen','退出全屏'):locale('Fullscreen','全屏'))
    showControls()
  }
  document.addEventListener('fullscreenchange',syncFull)
  frame.addEventListener('pointermove',showControls)
  frame.addEventListener('focusin',showControls)
  video.addEventListener('play',sync)
  video.addEventListener('pause',sync)
  video.addEventListener('timeupdate',()=>{if(!scrubbing && pending===null)tell(video.currentTime)})
  video.addEventListener('loadedmetadata',()=>{
    if(Number.isFinite(video.duration))duration=video.duration
    range.max=duration
    $('.duration',bar).textContent=time(duration)
    if(pending!==null){video.currentTime=pending;pending=null}
  })
  video.addEventListener('error',()=>{
    frame.classList.add('retry')
    frame.dataset.message=locale('Unable to load. Press play to retry.','加载失败，点击播放重试')
  })
  center.addEventListener('click',toggle)
  play.addEventListener('click',toggle)
  video.addEventListener('click',()=>{
    if(frame.classList.contains('idle') && matchMedia('(pointer:coarse)').matches)showControls()
    else toggle()
  })
  $('.full',bar).addEventListener('click',fullscreen)
  $('.rate',bar).addEventListener('click',e=>{
    const rates=[1,1.5,2,.5,.75]
    video.playbackRate=rates[(rates.indexOf(video.playbackRate)+1)%rates.length]
    e.currentTarget.textContent=video.playbackRate+'×'
    showControls()
  })
  if(audio){
    const mute=$('.volume',bar)
    mute.addEventListener('click',()=>video.muted=!video.muted)
    video.addEventListener('volumechange',()=>{
      $('use',mute).setAttribute('href',video.muted?'#muted':'#sound')
      mute.setAttribute('aria-label',video.muted?locale('Unmute','取消静音'):locale('Mute','静音'))
    })
  }
  range.addEventListener('pointerdown',e=>{
    scrubbing=true;resume=!video.paused
    range.setPointerCapture(e.pointerId)
    video.pause()
    showControls()
    ensureSource()
  })
  range.addEventListener('input',()=>seek(+range.value))
  range.addEventListener('pointermove',e=>{
    const box=range.getBoundingClientRect()
    const fraction=Math.min(1,Math.max(0,(e.clientX-box.left)/box.width))
    tip.hidden=false
    tip.value=time(duration*fraction)
    tip.style.left=Math.min(box.width-18,Math.max(18,fraction*box.width))+'px'
  })
  range.addEventListener('pointerleave',()=>tip.hidden=true)
  range.addEventListener('lostpointercapture',()=>{
    if(!scrubbing)return
    scrubbing=false;tip.hidden=true
    if(resume)start()
    else sync()
  })
  frame.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    e.stopPropagation()
    seek((pending??video.currentTime)+(e.key==='ArrowRight'?5:-5))
    showControls()
  })
  function detach(){
    if(activePlayer===video)activePlayer=null
    video.pause()
    document.removeEventListener('fullscreenchange',syncFull)
    controls.delete(frame)
    clearTimeout(hideTimer)
    video.removeAttribute('src')
    video.load()
    hero.classList.toggle('watching',!!activePlayer)
    changePlayback()
  }
  function switchEdition(src,poster,lang,label){
    // Both V51 editions have identical duration and the four chapter cues line up.
    // Remember a pending seek if the user switches languages before metadata arrives.
    const position=pending??video.currentTime
    const playing=!video.paused && !video.ended
    const rate=video.playbackRate
    video.pause()
    pending=null
    video.lang=lang
    video.poster=poster
    center.setAttribute('aria-label',locale('Play ','播放')+label)
    frame.classList.remove('retry')
    video.preload='none'
    video.removeAttribute('src')
    video.dataset.src=src
    video.defaultPlaybackRate=rate
    video.load()
    video.playbackRate=rate
    if(position>0 && position<duration-.04)seek(position)
    else tell(0)
    if(playing)start()
    else sync()
  }
  const player={start,seek,video,detach,switchEdition}
  controls.set(frame,player)
  tell(0)
  return player
}

const editionEN={src:$('#film video').getAttribute('src'),poster:$('#film video').getAttribute('poster')}
const editionZH={src:'assets/video/Gamma_Demo_V51_1080p_Compact.mp4',poster:'assets/posters/film.webp'}
const filmTitle=$('#film-title')
const filmLabel=$('[data-zh]',filmTitle)
const film=attachPlayer($('#film'),$('#film video'),332.32,true)
const chapters=$$('.chapters button')
chapters.forEach(el=>el.addEventListener('click',()=>{
  film.seek(+el.dataset.time)
  film.start()
}))
film.video.addEventListener('timeupdate',()=>{
  pressed(chapters,chapters.filter(el=>+el.dataset.time<=film.video.currentTime).pop())
})
$('#watch').addEventListener('click',e=>{
  e.preventDefault()
  if(location.hash!=='#demo')history.pushState(null,'','#demo')
  const box=$('#film').getBoundingClientRect()
  const offset=box.height+220>innerHeight
    ? box.top-Math.max(74,(innerHeight+70-box.height)/2)
    : $('#demo').getBoundingClientRect().top-header.offsetHeight
  window.scrollBy({top:offset,behavior:reducedMotion.matches?'instant':'smooth'})
  film.start()
})
const viewObserver=new IntersectionObserver(items=>{
  for(const entry of items){
    const video=controls.get(entry.target)?.video
    if(video&&!entry.isIntersecting && !video.paused && !document.fullscreenElement)video.pause()
  }
},{rootMargin:'100px'})
viewObserver.observe($('#film'))

let category=0
const viewer=$('#viewer')
const dialogHost=$('#viewer-video')
let selected=0
const wallOrder=wallFrames.slice(0,trials.length).map(id=>trials.find(item=>item[0]===id))
function makeTrial(id,duration){
  const frame=document.createElement('div')
  const video=document.createElement('video')
  video.dataset.src='assets/video/'+id+'.mp4'
  video.poster='assets/posters/'+id+'.webp'
  video.preload='none'
  video.setAttribute('aria-label',trialName(id))
  frame.append(video)
  if(portraits.has(id)){
    frame.classList.add('portrait')
    frame.style.setProperty('--poster','url('+video.poster+')')
  }
  const player=attachPlayer(frame,video,duration)
  return {frame,player}
}
const events={
  114411:[[6.79,'Pull','拉拽'],[11.87,'Step forward','迈步'],[18.94,'Grasp','抓稳'],[29.19,'Place','放下']],
  113627:[[7.29,'Move 1','第一次移杯'],[14.59,'Move 2','第二次移杯'],[19.37,'Move 3','第三次移杯'],[26.26,'Grasp','抓取']]
}
function renderTrials(){
  const gallery=$('#trials')
  for(const el of $$('.player',gallery)){
    viewObserver.unobserve(el)
    controls.get(el).detach()
  }
  gallery.replaceChildren()
  gallery.classList.toggle('dense',category===0)
  for(const [id,duration] of categories[category]){
    const figure=document.createElement('figure')
    const {frame,player}=makeTrial(id,duration)
    const caption=document.createElement('figcaption')
    caption.textContent=trialName(id)
    figure.append(frame,caption)
    if(events[id]){
      const moments=document.createElement('div')
      moments.className='moments'
      for(const [t,en,cn] of events[id]){
        const button=document.createElement('button')
        button.innerHTML='<small>'+time(t)+'</small> '+locale(en,cn)
        button.addEventListener('click',()=>{player.seek(Math.max(0,t-1));player.start()})
        moments.append(button)
      }
      figure.append(moments)
    }
    gallery.append(figure)
    viewObserver.observe(frame)
  }
  syncNav()
}
const groups=$$('[data-group]')
groups.forEach(b=>b.addEventListener('click',()=>{
  if(category===+b.dataset.group)return
  category=+b.dataset.group;pressed(groups,b);renderTrials()
}))
function clearViewer(){
  controls.get($('.player',dialogHost))?.detach()
  dialogHost.replaceChildren()
}
function openTrial(id){
  clearViewer()
  selected=wallOrder.findIndex(t=>t[0]===id)
  $('#viewer-title').textContent=trialName(id)
  $('.viewer-tools span').textContent=(selected+1)+' / '+trials.length
  const {frame,player}=makeTrial(id,wallOrder[selected][1])
  dialogHost.append(frame)
  if(!viewer.open)viewer.showModal()
  changePlayback()
  player.start()
}
function stepTrial(direction){
  openTrial(wallOrder[(selected+direction+wallOrder.length)%wallOrder.length][0])
}
$('.previous').addEventListener('click',()=>stepTrial(-1))
$('.next').addEventListener('click',()=>stepTrial(1))
viewer.addEventListener('close',()=>{clearViewer();changePlayback()})
viewer.addEventListener('keydown',e=>{
  if(e.code==='Space' && !e.target.closest('button,input')){e.preventDefault();controls.get($('.player',dialogHost))?.video.paused ? $('#viewer .play-toggle').click() : $('#viewer video').pause()}
  if(e.key==='ArrowRight')stepTrial(1)
  if(e.key==='ArrowLeft')stepTrial(-1)
})
for(const dialog of $$('dialog')){
  $('.close-dialog',dialog).onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  })
}


// The process footage is a crop of the original visualizations, with one focus per system.
const visual=$('#system-video')
const systemPlay=$('#system-play')
const systems=$$('[data-system]')
let system=2
let inView=false
let systemPaused=reducedMotion.matches||!!navigator.connection?.saveData
function syncSystem(){
  const play=inView&&!systemPaused&&!activePlayer&&!document.hidden&&!document.querySelector('dialog[open]')
  if(play){
    if(!visual.hasAttribute('src'))visual.src='assets/video/system-'+system+'.mp4'
    visual.play().catch(e=>{
      if(e.name!=='AbortError'){systemPaused=true;syncSystem()}
    })
  }else visual.pause()
  $('use',systemPlay).setAttribute('href',systemPaused?'#play':'#pause')
  systemPlay.setAttribute('aria-label',systemPaused?locale('Play visualization','播放动画'):locale('Pause visualization','暂停动画'))
}
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  syncSystem()
},{threshold:.1}).observe(visual)
systemPlay.onclick=()=>{systemPaused=!systemPaused;syncSystem()}
document.addEventListener('visibilitychange',syncSystem)
document.addEventListener('playback-change',syncSystem)
reducedMotion.addEventListener('change',()=>{systemPaused=reducedMotion.matches;syncSystem()})
systems.forEach(button=>button.onclick=()=>{
  if(+button.dataset.system===system)return
  system=+button.dataset.system
  pressed(systems,button)
  visual.pause()
  visual.removeAttribute('src')
  visual.setAttribute('aria-label','System '+system)
  visual.poster='assets/posters/system-'+system+'.webp'
  visual.load()
  $$('[data-explanation]').forEach(p=>p.hidden=+p.dataset.explanation!==system)
  syncSystem()
})
const diagram=$('#diagram')
const zoom=$('#diagram-zoom')
$('#figure-trigger').addEventListener('click',()=>{
  diagram.showModal()
  changePlayback()
})
zoom.onclick=e=>{
  const pane=$('#pan'), box=zoom.getBoundingClientRect()
  const x=e.detail?(e.clientX-box.left)/box.width:.5
  const y=e.detail?(e.clientY-box.top)/box.height:.5
  const large=zoom.classList.toggle('large')
  zoom.setAttribute('aria-label',large?'Zoom out':'Zoom in')
  pane.scrollTo(x*zoom.offsetWidth-pane.clientWidth/2,y*zoom.offsetHeight-pane.clientHeight/2)
}
diagram.addEventListener('close',()=>{zoom.classList.remove('large');zoom.setAttribute('aria-label','Zoom in');changePlayback()})

$('#language').addEventListener('click',()=>{
  zh=!zh
  document.documentElement.lang=locale('en','zh-CN')
  for(const el of $$('[data-zh]')){
    if(!el.dataset.en)el.dataset.en=el.textContent
    el.textContent=locale(el.dataset.en,el.dataset.zh)
  }
  // Keep the spoken and visible title in the same order in both languages.
  if(zh)filmTitle.append(filmLabel)
  else filmTitle.prepend(filmLabel)
  const edition=locale(editionEN,editionZH)
  film.switchEdition(edition.src,edition.poster,document.documentElement.lang,filmTitle.textContent)
  const lang=$('#language span')
  lang.textContent=locale('中文','EN')
  lang.lang=locale('zh-CN','en')
  $('#language').setAttribute('aria-label',locale('切换至中文','Switch to English'))
  $('#notice').classList.remove('visible')
  $$('#trials figcaption').forEach((el,i)=>{el.textContent=trialName(categories[category][i][0])})
  $$('#trials .moments').forEach((row,i)=>{
    const entries=events[categories[category][i][0]]
    $$('button',row).forEach((btn,n)=>btn.lastChild.textContent=' '+locale(...entries[n].slice(1)))
  })
  syncSystem()
  document.dispatchEvent(new Event('language-change'))
})
renderTrials()
syncNav()

