// The order on the page is independent of the table numbers in the paper.
;(() => {
  const L=locale
  // Repeat the film's custom glyph in dark ink. Keep the title text selectable.
  const gammaMark='<svg class="result-gamma" aria-hidden="true" viewBox="-9 -7 275 316"><use href="#gamma" fill="currentColor" stroke="currentColor" stroke-width="9"/></svg><span class="sr">γ₀</span>'
  // Checkpoint type describes an evaluation row, not a score to sort or rank.
  const multiTask=new Set(['γ0 (multi-task)','Kimodo-Policy','HuGe-GR00T','HuGe-Pi','HuGe-OFT'])
  function definition(dataset,row){
    const mean=L('Avg.','平均'), success=L('Success','成功次数'), progress=L('Prog. %','进度 %')
    const split=[L('Atomic','原子'),L('Comp.','组合'),mean]
    const tasks=[success,progress]
    const overall=L('Overall','总体')
    if(dataset===0)return {
      heading:L('γ₀ ranked second in average success rate across 234 tasks','γ₀ 在 234 项任务上的平均成功率排名第二'),
      intro:L(`γ₀ achieved a success rate of ${row[3]}% on seen tasks, ${row[6]}% on unseen tasks and ${row[9]}% in unseen scenes.`,`γ₀ 在已见任务、未见任务和未见场景中的成功率分别为 ${row[3]}%、${row[6]}% 和 ${row[9]}%。`),
      note:L('LocoManiLab evaluated 15 policies with SONIC and no domain randomization. The overall score weights all tasks equally. Each seen task had 20 trials and each held-out task had 10. The December 28, 2026 results use the best γ₀ checkpoint.','LocoManiLab 使用 SONIC 评测了 15 个策略，关闭域随机化。总分为所有任务成功率的算术平均值。每个已见任务测试 20 次，其余任务各测试 10 次。2026 年 12 月 28 日的榜单采用 γ₀ 最佳检查点的成绩。'),
      groups:[[overall,10],[L('Seen tasks','已见任务'),1,split],[L('Unseen tasks','未见任务'),4,split],[L('Unseen scenes','未见场景'),7,split]]
    }
    if(dataset===1)return {
      heading:L('γ₀ completed 357 of 420 trials in the single-task setting','γ₀ 在 420 次单任务测试中成功完成 357 次'),
      intro:L(`Success rates were ${row[4]}% for human–object interaction and ${row[9]}% for human–scene interaction.`,`单任务设置下，γ₀ 在人与物体交互和人与场景交互上的成功率分别为 ${row[4]}% 和 ${row[9]}%。`),
      note:L('HumanoidArena with SONIC. All seven tasks carry equal weight. Values show mean ± standard deviation across seeds where reported. For the single-task result, we selected the best first run per task from 81 task–configuration pairs. Selection on the evaluation seeds may inflate this score. The multi-task result uses one checkpoint with fixed inference settings.','HumanoidArena 使用 SONIC，七项任务等权重。原表提供标准差时，以均值 ± 跨种子标准差展示。单任务结果从 81 个任务与配置组合中按任务选取首次运行成绩最佳的配置。使用评测种子筛选配置可能高估该成绩。多任务结果使用同一个模型检查点和固定的推理设置。'),
      groups:[[overall,10],[L('Human–object interaction (HOI)','人与物体交互（HOI）'),1,['Football','DoubleDesk','P&PBox',mean]],[L('Human–scene interaction (HSI)','人与场景交互（HSI）'),5,['OpenDoor','SitSofa','Boxing','VisNavi',mean]]]
    }
    const [completed,total]=row[9].split('/')
    return {
      heading:L(`γ₀ completed ${completed} of ${total} trials without assistance`,`γ₀ 在 ${total} 次真机测试中独立完成 ${completed} 次`),
      intro:L(`Across four household tasks, γ₀ succeeded in ${row[10]}% of trials. Mean progress was ${row[11]}% of the reference steps, including trials that ended in failure.`,`在四项家庭任务中，γ₀ 的成功率为 ${row[10]}%。计入未成功的尝试后，平均完成进度为参考步骤的 ${row[11]}%。`),
      note:L('Real Robot. Five policies ran ten trials each on four tasks, for 200 trials in total. Success counts completed trials. SR is the success rate. Progress measures the share of reference steps completed.','真机实验。五个策略各执行四项任务，每项任务测试十次，共 200 次。成功次数统计独立完成任务的次数，进度为已完成的参考步骤占比。'),
      groups:[[overall,9,[success,L('SR %','成功率 %'),progress]],[L('Make the bed','整理床铺'),1,tasks],[L('Put away the cup','收纳水杯'),3,tasks],[L('Fetch a drink','取饮料'),5,tasks],[L('Move the pillow','搬抱枕'),7,tasks]]
    }
  }

  function method(name){
    return name.replace('γ0','γ₀').replace('Ψ0','Ψ₀').replace('λ0','λ₀')
      .replace(/ \((?:Ours|single-task|multi-task)\)$/,'')
  }
  function mount(root){
    const dataset=Number(root.dataset.paperTable)-1
    const label=$('h3',root)
    const rows=resultRows[dataset]
    const isArena=dataset===1
    const headline=isArena
      ? rows.find(([name])=>name==='γ0 (single-task)')
      : rows.find(([name])=>name.startsWith('γ'))
    root.append($('#benchmark-template').content.cloneNode(true))
    const table=$('.leaderboard',root)
    const viewport=$('.table-scroll',root)
    const previous=$('.prev-columns',root), next=$('.next-columns',root)
    const metric=$('.table-metric',root), note=$('.table-note',root)
    metric.id=root.id+'-metric'
    note.id=root.id+'-note'
    for(const el of [table,viewport])el.setAttribute('aria-labelledby',label.id+' '+metric.id)
    table.setAttribute('aria-describedby',note.id)
    let sortColumn=10, descending=true
    let data
    function metricHead(text,col,group){
      const th=document.createElement('th')
      th.scope='col'
      const button=document.createElement('button')
      button.textContent=text
      button.dataset.col=col
      const name=group?group+' · '+text:text
      button.setAttribute('aria-label',L('Sort by ','按此列排序　')+name)
      button.addEventListener('click',()=>{
        descending=sortColumn===col?!descending:true
        sortColumn=col
        renderRows()
      })
      th.append(button)
      if(!group)th.rowSpan=2
      return th
    }
    function header(groups){
      const top=document.createElement('tr')
      const sub=document.createElement('tr')
      const label=document.createElement('th')
      label.scope='col'
      label.rowSpan=2
      label.innerHTML='<span class="rank">#</span>'+L('Method','方法')
      top.append(label)
      if(isArena){
        const checkpoint=document.createElement('th')
        checkpoint.scope='col'
        checkpoint.className='checkpoint'
        checkpoint.rowSpan=2
        checkpoint.textContent=L('Checkpoint','检查点')
        top.append(checkpoint)
      }
      for(const [title,start,metrics] of groups){
        if(!metrics){
          top.append(metricHead(title,start))
          continue
        }
        const th=document.createElement('th')
        th.textContent=title
        th.scope='colgroup'
        th.colSpan=metrics.length
        top.append(th)
        metrics.forEach((name,i)=>{
          const cell=metricHead(name,start+i,title)
          if(!i)cell.className='begin'
          sub.append(cell)
        })
      }
      table.tHead.replaceChildren(top,sub)
    }
    // All count denominators are fixed within a column. Compare the numerator
    // for counts and the mean for values reported with standard deviations.
    const score=val=>parseFloat(val)
    function renderRows(){
      const {groups}=data
      const positions=groups.flatMap(([name,start,cols])=>(cols||[name]).map((text,i)=>[start+i,i===0]))
      const byScore=col=>(a,b)=>score(b[col])-score(a[col])
      const order=rows.slice().sort((a,b)=>byScore(sortColumn)(a,b)||byScore(10)(a,b))
      const ranked=order.map(row=>score(row[sortColumn]))
      const distinct=rows[0].map((_,index)=>[...new Set(rows.map(r=>score(r[index])))].sort((a,b)=>b-a))
      if(!descending)order.reverse()
      for(const button of $$('thead button',table)){
        const th=button.parentNode
        if(+button.dataset.col===sortColumn)th.setAttribute('aria-sort',descending?'descending':'ascending')
        else th.removeAttribute('aria-sort')
      }
      const body=table.tBodies[0]
      body.replaceChildren()
      for(const row of order){
        const tr=body.insertRow()
        if(row[0].startsWith('γ'))tr.className='ours'
        const th=document.createElement('th')
        th.scope='row'
        const rank=document.createElement('span')
        rank.className='rank'
        rank.textContent=ranked.indexOf(score(row[sortColumn]))+1
        const name=document.createElement('span')
        name.className='method-name'
        name.textContent=method(row[0])
        th.append(rank,name)
        tr.append(th)
        if(isArena){
          const checkpoint=tr.insertCell()
          checkpoint.className='checkpoint'
          checkpoint.textContent=multiTask.has(row[0])?L('Multi-Task','多任务'):L('Single Task','单任务')
        }
        for(const [index,begin] of positions){
          const cell=tr.insertCell()
          cell.dataset.metric=index
          if(begin && index!==10)cell.classList.add('begin')
          if(index===sortColumn)cell.classList.add('sorted')
          const [mean,dev]=row[index].split('±')
          const value=document.createElement('span')
          value.textContent=mean
          const place=distinct[index].indexOf(score(mean))
          if(place===0)value.className='best'
          if(place===1)value.className='second'
          cell.append(value)
          if(dev!==undefined){
            const small=document.createElement('small')
            small.textContent='±'+dev
            cell.append(small)
          }
        }
      }
    }
    function scrollState(){
      const max=viewport.scrollWidth-viewport.clientWidth
      $('.scroll-table',root).hidden=max<2
      previous.disabled=viewport.scrollLeft<2
      next.disabled=viewport.scrollLeft>=max-2
      viewport.classList.toggle('shifted',!previous.disabled)
    }
    function move(direction){
      const cells=table.tBodies[0].querySelectorAll('tr:first-child [data-metric]')
      const start=cells[0].offsetLeft
      const width=viewport.clientWidth-start
      // Step to a column boundary so a narrow screen can show each score in full.
      const edges=Array.from(cells,cell=>cell.offsetLeft-start)
      const limit=viewport.scrollLeft+direction*width
      const target=direction>0
        ? edges.filter(x=>x<=limit+1).at(-1)
        : edges.find(x=>x>=limit-1)
      viewport.scrollTo({left:target,behavior:reducedMotion.matches?'instant':'smooth'})
    }
    previous.onclick=()=>move(-1)
    next.onclick=()=>move(1)
    viewport.addEventListener('scroll',scrollState,{passive:true})
    const resize=new ResizeObserver(()=>{
      if(isArena)table.style.setProperty('--method-width',table.tHead.rows[0].cells[0].offsetWidth+'px')
      scrollState()
    })
    resize.observe(viewport)
    resize.observe(table)
    function show(){
      data=definition(dataset,headline)
      const title=data.heading.replace('γ₀',gammaMark)
      const percentage=isArena?Number(headline[10]):headline[10]
      $('.result-summary',root).innerHTML='<strong>'+percentage+'<span>%</span></strong><div><h4>'+title+'</h4><p>'+data.intro+'</p></div>'
      metric.textContent=dataset===2?L('Success and progress','成功率与进度'):L('Success rate (%)','成功率（%）')
      $('.evaluation',root).textContent=data.note
      previous.setAttribute('aria-label',label.textContent+' · '+L('Previous columns','向左翻列'))
      next.setAttribute('aria-label',label.textContent+' · '+L('Next columns','向右翻列'))
      header(data.groups)
      renderRows()
      scrollState()
    }
    document.addEventListener('language-change',show)
    show()
  }
  $$('#results .benchmark').forEach(mount)
})()
