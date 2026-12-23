// One video decoder feeds the entire curved wall. The same surfaces unfold
// into an addressable gallery with one tile per complete trial.
(() => {
  const hero = document.querySelector('.hero')
  const copy = document.querySelector('.hero-copy')
  const layer = document.querySelector('#wall')
  const atlas = document.querySelector('#atlas')
  const freeze = document.querySelector('#freeze')
  const explore = document.querySelector('#explore')
  const trail = document.querySelector('#trails')
  const poster = new Image()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches || !!navigator.connection?.saveData
  let visible = true, expanded = false, animating = false, transitionTimer
  let frameHandle, shimmer, activeFrame = false
  const toggleIcon = (button,id) => button.querySelector('use').setAttribute('href','#'+id)
  const tiles = wallFrames.map((id,i)=>{
    const el = document.createElement('button')
    el.type='button'
    el.className='tile'
    el.innerHTML='<canvas aria-hidden="true" width="320" height="240"></canvas><span class="tile-label"><svg><use href="#play"/></svg><span></span></span>'
    el.addEventListener('click',()=>openTrial(id))
    layer.appendChild(el)
    return {id,el,ctx:el.firstChild.getContext('2d',{alpha:false}),sx:(i%6)*320,sy:Math.floor(i/6)*240}
  })
  const title = id => trialName(id)
  function localize(){
    tiles.forEach(({el,id})=>{
      el.querySelector('.tile-label span').textContent=title(id)
      el.setAttribute('aria-label',locale('Play ','播放')+title(id))
    })
    freeze.setAttribute('aria-label',paused?locale('Play video wall','播放视频墙'):locale('Pause video wall','暂停视频墙'))
    explore.querySelector('span').textContent=expanded?locale('Close video wall','收起视频墙'):locale('Explore video wall','浏览视频墙')
  }
  document.addEventListener('language-change',localize)
  // Edge coordinates from center to outside, in fractions of the viewport.
  // Project each vertical strip onto the chord between its two edge heights.
  const sides = [0,.152,.319,.529]
  const rises = [.170,.179,.198,.240]
  const cells = [
    [11,9,2,10,6,17],
    [1,14,-1,-1,20,3],
    [0,8,-1,-1,7,4],
    [13,5,-1,-1,18,12],
    [16,23,19,21,22,15]
  ]
  const phone = [
    [9,3,2,10],[1,0,6,4],[11,17,13,20],
    [7,18,5,22],[19,8,12,15],[23,14,21,16]
  ]
  const compact = () => layer.clientWidth<781 || layer.clientWidth/layer.clientHeight<1.04
  function arrange(){
    const w=layer.clientWidth, h=layer.clientHeight
    const small=compact()
    const gap=Math.max(6,Math.min(w*.0076, h*.013, 22))
    const lens=w*.53
    function position(n,x,y,width,height,angle,alpha=1,focusable=true){
      const el=tiles[n].el
      const s=el.style
      s.setProperty('--x',x+'px')
      s.setProperty('--y',y+'px')
      s.setProperty('--w',width+'px')
      s.setProperty('--h',height+'px')
      s.setProperty('--yaw',angle+'rad')
      s.setProperty('--lens',lens+'px')
      s.setProperty('--alpha',alpha)
      el.tabIndex=(focusable && alpha>0 && n<18 && expanded)?0:-1
      el.inert=!focusable || !alpha
      el.setAttribute('aria-hidden',el.tabIndex<0?'true':'false')
    }
    if(expanded){
      const cols = small ? 3 : 6
      const rows = 18/cols
      const pitchX = Math.min((w-2*(small?12:w*.039))/cols,(h-(small?134:194))/rows*1.72)
      const pitchY = Math.min((h-(small?134:194))/rows,pitchX*.85)
      const pad = small ? 5:gap
      for(let n=0;n<18;n++){
        position(n,(n%cols-(cols-1)/2)*pitchX,(Math.floor(n/cols)-(rows-1)/2)*pitchY+(small?0:-6),pitchX-pad,pitchY-pad,0)
      }
      for(let n=18;n<tiles.length;n++)position(n,0,0,50,50,0,0,false)
    } else if(small){
      const stepX=w*.31, stepY=h*.16
      phone.forEach((row,r)=>row.forEach((n,c)=>{
        const inner = c===1 || c===2
        const height=stepY*(inner ? .94 : 1.07)
        const tucked=r===2||r===3
        position(n,(c-1.5)*stepX,(r-2.5)*height,stepX*(inner?1:1.11)-6,height-6,(1.5-c)*.155,tucked ? .26 : 1,!tucked)
      }))
    } else {
      cells.forEach((row,r)=>row.forEach((n,c)=>{
        if(n<0)return
        const k=Math.abs(c-2.5)-.5
        const side=Math.sign(c-2.5)
        const p=(rises[k+1]-rises[k])/(rises[k+1]+rises[k])
        const span=w*(sides[k+1]-sides[k])
        const width=span*(1-p*p)
        const yaw=Math.atan(2*lens*p/width)
        const x=side*(sides[k]*w+span*(1-p)/2)
        const step=(rises[k+1]+rises[k])*.5*(1-p*p)*h
        position(n,x,step*(r-2),width/Math.cos(yaw)-gap,step-gap,-side*yaw,1)
      }))
    }
    const dpr=Math.min(devicePixelRatio,1.7)
    trail.width=Math.round(w*dpr);trail.height=Math.round(h*dpr)
    drawTrails(lastT)
  }
  function expand(show){
    expanded=show
    layer.classList.add('morph')
    hero.classList.toggle('expanded',show)
    copy.inert=show
    toggleIcon(explore,show?'close':'grid')
    explore.setAttribute('aria-expanded',show)
    localize()
    shift()
    arrange()
    clearTimeout(transitionTimer)
    transitionTimer=setTimeout(()=>layer.classList.remove('morph'),920)
    if(show)tiles[0].el.focus({preventScroll:true, focusVisible:false})
    else explore.focus({preventScroll:true})
  }
  explore.addEventListener('click',()=>expand(!expanded))
  document.addEventListener('keydown',e=>{
    if(!document.querySelector('dialog[open]') && expanded && e.key==='Escape')expand(false)
  })
  function shift(x=0,y=0) {
    const still=paused || reduced.matches || expanded || compact()
    layer.style.setProperty('--shift-x',(still?0:-x*12)+'px')
    layer.style.setProperty('--shift-y',(still?0:-y*8)+'px')
  }
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse' && !paused)shift(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
  },{passive:true})
  hero.addEventListener('pointerleave',()=>shift())
  // A field of luminous, slowly changing trajectories around the original product mark.
  const ctx=trail.getContext('2d')
  let seed=5591
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const points=Array.from({length:3400},()=>[rand()-.5,(rand()+rand()+rand()-1.5)*rand(),rand(),rand()])
  let lastT=0
  function drawTrails(t){
    const w=trail.width,h=trail.height
    ctx.clearRect(0,0,w,h)
    if(expanded || w===0 || h===0)return
    const small=compact(), span=small?w*1.07:w*.76
    const y=h*(small && layer.clientWidth<781 ? .365 : .372)
    const glow=ctx.createRadialGradient(w/2,y,0,w/2,y,span*.44)
    glow.addColorStop(0,'#9156e760');glow.addColorStop(.52,'#7733ed2b');glow.addColorStop(1,'#6426eb00')
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
    const size=Math.min(w/1300,2.3)*(small?1.6:1)
    const curve=(x,i)=>Math.sin(x*12+t*.47+i*2.1)*.027+Math.sin(x*16-t*.53+i)*.016+(i-1)*.008
    ctx.fillStyle='#c5adff'
    for(let j=0;j<points.length;j++){
      const [x,k,a,b]=points[j],i=j%3
      const f=Math.max(0,Math.sin((x+.5)*Math.PI))
      const yy=y+h*(curve(x,i)+k*.118)
      ctx.globalAlpha=(.16+.8*a*a)*f*(.51+.32*Math.sin(t*1.3+17*x+5*b))
      const dot=size*(.44+1.05*b)
      ctx.fillRect(w/2+x*span,yy,dot,dot)
    }
    ctx.globalAlpha=1
    const ink=ctx.createLinearGradient(w/2-span*.5,0,w/2+span*.5,0)
    ink.addColorStop(0,'#c395ff00');ink.addColorStop(.3,'#cd9dff61');ink.addColorStop(.5,'#e2cdff0b')
    ink.addColorStop(.7,'#ac8fff61');ink.addColorStop(1,'#bc86ff00')
    ctx.strokeStyle=ink;ctx.lineWidth=size*.62
    for(let i=0;i<3;i++){
      ctx.beginPath()
      for(let p=-105;p<=105;p++){
        const x=p/210
        ctx.lineTo(w/2+span*x,y+curve(x,i)*h)
      }
      ctx.stroke()
    }
  }
  function drawFrame(source){
    tiles.forEach(({ctx,sx,sy,el})=>{
      if(el.inert && expanded)return
      ctx.drawImage(source,sx,sy,320,240,0,0,320,240)
    })
  }
  function loop(now){
    if(!animating)return
    if(atlas.readyState>=2 && !atlas.paused){
      drawFrame(atlas)
      activeFrame=true
    }
    if(now*.001-lastT>.05&&!expanded&&!reduced.matches){
      lastT=now*.001;drawTrails(lastT)
    }
    if('requestVideoFrameCallback' in atlas)frameHandle=atlas.requestVideoFrameCallback(loop)
    else shimmer=setTimeout(()=>loop(performance.now()),56)
  }
  function updatePlayback(){
    const run=!paused && visible && !document.hidden && !document.querySelector('dialog[open]') && !hero.classList.contains('watching')
    hero.classList.toggle('paused',!run)
    if(run===animating)return
    animating=run
    if(run){
      if(!atlas.hasAttribute('src'))atlas.src='assets/video/wall.mp4'
      atlas.play().catch(err=>{
        if(err.name!=='AbortError'){paused=true;syncPause()}
      })
      loop(performance.now())
    }else{
      atlas.pause()
      if(frameHandle)atlas.cancelVideoFrameCallback(frameHandle)
      clearTimeout(shimmer)
    }
  }
  function syncPause(){
    toggleIcon(freeze,paused?'play':'pause')
    localize();shift();updatePlayback()
  }
  freeze.addEventListener('click',()=>{paused=!paused;syncPause()})
  document.addEventListener('visibilitychange',updatePlayback)
  document.addEventListener('playback-change',updatePlayback)
  reduced.addEventListener('change',()=>{paused=reduced.matches;syncPause()})
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    updatePlayback()
  }).observe(hero)
  poster.onload=()=>{if(!activeFrame)drawFrame(poster)}
  poster.src='assets/posters/wall.webp'
  arrange()
  new ResizeObserver(arrange).observe(hero)
  syncPause()
})()
