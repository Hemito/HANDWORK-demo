(() => {
  'use strict';
  const dev=window.HandworkDevices, root=document.querySelector('#controls');
  const storage='handwork.classic.bindings.1';
  const names=['Удар в голову','Удар в корпус','Блок головы','Блок корпуса','Захват','Левая рука','Правая рука'];
  const select=s=>root.querySelector(s);
  const copy=obj=>JSON.parse(JSON.stringify(obj));
  const cloneKeys=letters=>letters.map(c=>'Key'+c);
  let runtime,receiver,defaults,state,draft,gameScheme,chosen=[],selected=-1,drag,ghost,persistence=true;
  const config=()=>draft || state;
  const keys=()=>config().maps[config().scheme];
  const action=i=>config().scheme?i:i%5;
  const color=i=>i<0?'':config().scheme?(i<5?'both':i===5?'left':'right'):i<5?'left':'right';
  const describe=i=>(config().scheme?'':(i<5?'Левая рука · ':'Правая рука · '))+names[action(i)];
  function emit(command) {
    if(runtime && receiver)runtime.SendMessage(receiver,'WebInput',String(command));
  }
  function save() {
    try{localStorage.setItem(storage,JSON.stringify(state));}
    catch(e){persistence=false;console.warn('HANDWORK не удалось сохранить управление в этом браузере.',e);}
  }
  function init(name,labels,scheme) {
    receiver=name;
    const codes=cloneKeys(labels.split(','));
    defaults=[codes.slice(0,10),[...codes.slice(10),'Mouse0','Mouse2']];
    state={scheme,layout:100,maps:copy(defaults)};
    try {
      const data=localStorage.getItem(storage);
      if(data!==null) {
        const saved=JSON.parse(data);
        if(!dev.valid(saved))throw new Error('Повреждён профиль '+storage);
        state=saved;
      }
    } catch(e){console.warn('HANDWORK использует исходные назначения. Не удалось прочитать профиль.',e);}
    return state.scheme;
  }
  function panel(visible,scheme,left,right,picked) {
    gameScheme=scheme;
    chosen=scheme?[picked]:[left,right<0?-1:5+right];
    root.hidden=!visible;
    if(!visible){stopDrag();draft=null;selected=-1;root.replaceChildren();return;}
    if(!draft && state.scheme!==scheme){state.scheme=scheme;save();}
    render();
  }
  function ready(instance) {
    runtime=instance;

  }
  function open() {
    draft=copy(state);selected=-1;render();
  }
  function close(apply) {
    stopDrag();
    if(apply){state=draft;save();}
    draft=null;selected=-1;
    if(gameScheme!==state.scheme)emit('Tab');
    render();
    document.querySelector('#game').focus();
  }
  function icon(i) {
    const paths=[
      '<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 5 0 0114 0v2M1 8h4m14 0h4"/>',
      '<circle cx="12" cy="5" r="3"/><path d="M6 22v-6a6 4 0 0112 0v6M1 17h8m6 0h8M12 14v6"/>',
      '<path d="M12 2l9 4v5q0 7-9 11-9-4-9-11V6Z"/><circle cx="12" cy="9" r="3"/>',
      '<path d="M12 2l9 4v5q0 7-9 11-9-4-9-11V6Z"/><path d="M8 13h8l-4 4Z"/>',
      '<path d="M6 13V6a1.6 1.6 0 013.2 0v5-7a1.6 1.6 0 013.2 0v7-6a1.6 1.6 0 013.2 0v6-3a1.6 1.6 0 013.2 0v7q0 7-7 7-3 0-5-3l-4-6q-1-3 2-2Z"/>',
      '<path d="M10 5l-7 7 7 7M3 12h18"/>','<path d="M14 5l7 7-7 7m7-7H3"/>'
    ];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[i]}</svg>`;
  }
  function card(i) {
    const code=keys()[i];
    return `<button class="slot ${color(i)}" data-slot="${i}" title="${describe(i)}"><span>${icon(action(i))}<b>${dev.label(code,true)}</b></span>${names[action(i)]}</button>`;
  }
  function tray() {
    const group=(title,side,first,n)=>`<div class="group ${side}"><h3>${title}</h3><div class="cards">${Array.from({length:n},(_,i)=>card(i+first)).join('')}</div></div>`;
    return config().scheme ? group('1  /  Действие','both',0,5)+group('2  /  Рука','left',5,2)
      :group('Левая рука','left',0,5)+group('Правая рука','right',5,5);
  }
  function keycap(code,style='',cls='') {
    const i=keys().indexOf(code), active=i!==-1, ok=dev.assignable(code);
    const label=dev.label(code), desc=active?describe(i):ok?'Свободно':'Системная клавиша';
    const slot=active?`data-slot="${i}"`:'';
    const chosenNow=!draft && active && chosen.includes(i);
    return `<button class="cap ${cls} ${color(i)} ${ok?'':'reserved'} ${chosenNow?'pressed':''}"
       style="${style}" data-code="${code}" ${slot} title="${dev.label(code,true)} · ${desc}" aria-label="${dev.label(code,true)} · ${desc}">
       <b class="${label.length>2?'small':''}">${label}</b>${active?icon(action(i))+`<span>${names[action(i)]}</span>`:''}</button>`;
  }
  function keyboard(compact) {
    let board=dev.boards.get(config().layout);
    if(!draft && !compact){
      // The guide must still show bindings beyond a smaller selected keyboard.
      const hidden=keys().filter(c=>!c.startsWith('Mouse') && !board.keys.some(k=>k.code===c));
      if(hidden.length)board=dev.boards.get(hidden.some(c=>/^F(1[3-9]|20)$/.test(c))?112:100);
    }
    let {width,height,keys:positions}=board;
    if(compact){
      const offset=positions.find(k=>k.code==='KeyQ');
      positions=positions.filter(k=>/^Key[QWERTYUIOPASDFGHJKL]$|^Semicolon$/.test(k.code))
        .map(k=>({...k,x:k.x-offset.x,y:k.y-offset.y}));
      width=10.25;height=2;
    }
    const ratio=width/height;
    return `<div class="keyboard"><div class="matrix" style="--ratio:${ratio};--units:${width}">
      ${positions.map(({code,x,y,w,h})=>keycap(code,`left:${100*x/width}%;top:${100*y/height}%;width:${100*w/width}%;height:${100*h/height}%`)).join('')}
    </div></div>`;
  }
  function mouse() {
    return `<div class="mouse"><div class="shell"></div>
      ${keycap('Mouse0','','primary')}${keycap('Mouse2','','secondary')}
      ${keycap('Mouse1','','wheel')}${keycap('Mouse4','','forward')}${keycap('Mouse3','','back')}
      <span class="palm">HW</span></div>`;
  }
  function hardware() {
    const compact=!draft && keys().every(k=>/^Key[QWERTYUIOPASDFGHJKL]$|^Semicolon$|^Mouse/.test(k));
    return `<div class="devices ${compact?'compact':''}">${keyboard(compact)}${mouse()}</div>`;
  }
  function preview() {
    const mixed=state.scheme;
    return `<div class="preview"><header>
      ${mixed?'<strong class="both">Выбери действие, затем руку</strong>':'<strong class="left">Левая рука</strong><strong class="right">Правая рука</strong>'}
      <button data-ui="switch"><kbd>Tab</kbd> ${mixed?'Обе руки':'Выбор действия'}</button>
      <button class="edit" data-ui="open">Изменить клавиши</button>
    </header>${hardware()}</div>`;
  }
  const format=n=>n===80?'TKL':n===112?'112 клавиш':n+'%';
  function editor() {
    return `<main class="editor" role="dialog" aria-modal="true" aria-label="Управление">
      <header><h2>Управление</h2><nav>
        <button data-ui="direct" class="${!draft.scheme?'on':''}">Обе руки</button>
        <button data-ui="mixed" class="${draft.scheme?'on':''}">Выбор действия</button></nav>
        <button data-ui="cancel"><kbd>Esc</kbd> Отмена</button>
      </header>
      <div class="trays">${tray()}</div>
      <div class="formats"><h3>Клавиатура</h3><nav>${dev.layouts.map(n=>`<button data-size="${n}" class="${draft.layout===n?'on':''}">${format(n)}</button>`).join('')}</nav>
      <h3>Мышь</h3></div>${hardware()}
      <footer><div class="hint" role="status"></div><button data-ui="reset">Сбросить схему</button><button class="done" data-ui="done">Готово</button></footer>
    </main>`;
  }
  function hint(msg='') {
    const out=select('.hint');
    if(!out)return;
    const normal='Перетащи действие на кнопку или выбери его и нажми нужную клавишу.';
    out.textContent=msg || (selected>=0?describe(selected)+' — нажми новую клавишу или кнопку мыши.':normal);
  }
  function render(msg='') {
    root.className=draft?'editing':'';
    root.innerHTML=draft?editor():preview();
    if(draft){
      if(selected>=0)for(const target of root.querySelectorAll(`[data-slot="${selected}"]`))target.classList.add('selected');
      hint(msg);
    }else if(!persistence)select('.edit').textContent='Клавиши · без сохранения';
  }
  function setBinding(index,code) {
    if(!dev.transfer(keys(),index,code)){
      hint('Эта клавиша зарезервирована. Выбери другую.');
      return;
    }
    const visible=dev.boards.get(draft.layout).keys.some(k=>k.code===code);
    if(!visible && !code.startsWith('Mouse'))draft.layout=/^F(1[3-9]|20)$/.test(code)?112:100;
    selected=-1;
    render(describe(index)+' — '+dev.label(code,true));
  }
  function control(button) {
    if(button.dataset.size) {
      draft.layout=Number(button.dataset.size);
      const visible=new Set(dev.boards.get(draft.layout).keys.map(k=>k.code));
      const hidden=keys().filter(k=>!visible.has(k)&&!k.startsWith('Mouse'));
      render(hidden.length?'Вне схемы остались '+hidden.map(k=>dev.label(k,true)).join(', ')+'. Перетащи их с верхней панели.':'');
      return;
    }
    switch(button.dataset.ui){
      case 'open': open(); break;
      case 'switch': emit('Tab'); break;
      case 'cancel': close(false); break;
      case 'done': close(true); break;
      case 'reset': draft.maps[draft.scheme]=[...defaults[draft.scheme]];selected=-1;render('Восстановлены исходные назначения этой схемы.');break;
      case 'direct': case 'mixed': draft.scheme=Number(button.dataset.ui==='mixed');selected=-1;render();break;
    }
  }

  function stopDrag() {
    ghost?.remove();ghost=null;drag=null;
    for(const node of root.querySelectorAll('.linked'))node.classList.remove('linked');
    select('.over')?.classList.remove('over');
    root.classList.remove('dragging');
  }
  const under=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-code]');
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-ui],[data-size]');
    if(button)control(button);
    else if(!draft && e.target.closest('.devices'))open();
  });
  root.addEventListener('pointerover',e=>{
    if(!draft || ghost)return;
    const slot=e.target.closest('[data-slot]')?.dataset.slot;
    for(const node of root.querySelectorAll('.linked'))node.classList.remove('linked');
    if(slot!==undefined)for(const node of root.querySelectorAll('[data-slot="'+slot+'"]'))node.classList.add('linked');
  });
  root.addEventListener('pointerdown',e=>{
    if(!draft || e.button!==0 || drag)return;
    const source=e.target.closest('[data-slot],[data-code]');
    if(!source)return;
    e.preventDefault();
    root.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,source,index:Number(source.dataset.slot??-1)};
  });
  root.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId || drag.index<0)return;
    if(!ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    if(!ghost){
      ghost=document.createElement('span');
      ghost.className='ghost '+color(drag.index);
      ghost.innerHTML=icon(action(drag.index))+names[action(drag.index)];
      root.append(ghost);root.classList.add('dragging');
    }
    ghost.style.transform=`translate(${e.clientX+12}px,${e.clientY+12}px)`;
    select('.over')?.classList.remove('over');
    const key=under(e);
    if(!key){hint('Отпусти над нужной клавишей или кнопкой мыши.');return;}
    key.classList.add('over');
    const code=key.dataset.code,other=keys().indexOf(code);
    if(!dev.assignable(code))hint('Эта клавиша зарезервирована.');
    else if(other>=0 && other!==drag.index)hint('Обмен с действием «'+describe(other)+'».');
    else hint(describe(drag.index)+' → '+dev.label(code,true));
  });
  root.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const {index,source}=drag, moved=Boolean(ghost), target=under(e);
    stopDrag();
    if(moved){
      if(target)setBinding(index,target.dataset.code);
      else hint('Назначение не изменилось.');
    }else if(selected>=0 && target) setBinding(selected,target.dataset.code);
    else if(index>=0){selected=selected===index?-1:index;render();}
    else hint(dev.assignable(source.dataset.code)?'Перетащи сюда действие с верхней панели.':'Эта клавиша зарезервирована.');
  });
  root.addEventListener('pointercancel',stopDrag);
  window.addEventListener('blur',()=>{emit('SpaceUp');stopDrag();root.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));});
  function light(code,on){
    if(!draft)return;
    for(const node of root.querySelectorAll('[data-code]')){
      if(node.dataset.code===code)node.classList.toggle('lit',on);
    }
  }
  function consume(e){e.preventDefault();e.stopImmediatePropagation();}
  const system=['Escape','Backspace','Space','Tab'];
  window.addEventListener('keydown',e=>{
    if(!runtime || !state || e.metaKey || e.ctrlKey || e.altKey)return;
    const code=e.code;
    if(!draft && !system.includes(code) && !keys().includes(code))return;
    if(draft && !system.includes(code) && !dev.assignable(code)){
      if(selected>=0)hint('Эта клавиша зарезервирована или недоступна браузеру.');
      light(code,true);return;
    }
    consume(e);
    if(e.repeat)return;
    if(draft){
      if(code==='Escape'){
        if(drag || selected>=0){stopDrag();selected=-1;render();}
        else close(false);
      }else if(!drag && selected>=0)setBinding(selected,code);
      else if(!drag && code==='Tab'){draft.scheme=1-draft.scheme;render();}
      else if(!drag){
        const index=keys().indexOf(code);
        if(dev.assignable(code) && !select('[data-code="'+code+'"]')){
          draft.layout=/^F(1[3-9]|20)$/.test(code)?112:100;
          render();
        }
        hint(dev.label(code,true)+' · '+(index>=0?describe(index):'Клавиша нажата'));
      }
      light(code,true);return;
    }
    if(system.includes(code))emit(code);
    else if(root.hidden)emit(keys().indexOf(code)+(state.scheme?10:0));
  },true);
  window.addEventListener('keyup',e=>{
    if(e.code==='Space')emit('SpaceUp');
    light(e.code,false);
  },true);
  window.addEventListener('mousedown',e=>{
    if(!runtime || !state || e.button>4)return;
    const code='Mouse'+e.button;
    if(e.button!==0)consume(e);
    if(draft){
      if(!drag && (e.button!==0 || !e.target.closest('button'))){
        if(selected>=0)setBinding(selected,code);
        else hint(dev.label(code)+' · Кнопка нажата');
        light(code,true);
      }
    }else if(root.hidden && e.target===document.querySelector('#game')){
      const index=keys().indexOf(code);
      if(index>=0)emit(index+(state.scheme?10:0));
    }
  },true);
  window.addEventListener('mouseup',e=>{light('Mouse'+e.button,false);if(e.button!==0)consume(e);},true);
  for(const name of ['auxclick','contextmenu'])window.addEventListener(name,consume,true);
  window.Handwork={init,panel,ready};
})();
