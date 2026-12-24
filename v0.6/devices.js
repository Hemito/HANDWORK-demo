// Distances in key units. DOM codes describe positions regardless of the typing language.
window.HandworkDevices = (() => {
  const layouts = [60,65,75,80,100,112];
  const mouse = ['ЛКМ','СКМ','ПКМ','М4','М5'];
  const fixed = new Set(('Escape Tab Space Backspace MetaLeft MetaRight ContextMenu CapsLock ScrollLock '+
    'PrintScreen Pause NumLock AltLeft AltRight ControlLeft ControlRight F1 F3 F5 F6 F7 F10 F11 F12').split(' '));
  const names = {
    Escape:'Esc', Backquote:'`', Minus:'−', Equal:'=', Backspace:'Backspace',BracketLeft:'[',BracketRight:']',
    Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/', Space:'Пробел', CapsLock:'Caps',
    ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Ctrl',ControlRight:'Ctrl',MetaLeft:'Win',MetaRight:'Win',
    AltLeft:'Alt',AltRight:'Alt',ContextMenu:'Fn',ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',
    PrintScreen:'Prt',ScrollLock:'Scr',Pause:'Brk',Insert:'Ins',Delete:'Del',PageUp:'Pg↑',PageDown:'Pg↓',
    NumLock:'Num',NumpadAdd:'+',NumpadDivide:'/',NumpadMultiply:'×',NumpadSubtract:'−',NumpadDecimal:'.',NumpadEnter:'↵'
  };
  function label(code,short=false) {
    if(code.startsWith('Mouse')) return mouse[Number(code.slice(5))];
    const txt = names[code] || code.replace(/^(Key|Digit|Numpad)/,'');
    if(short && code.startsWith('Numpad'))return 'N '+txt;
    if(short && code.startsWith('Shift'))return code==='ShiftLeft'?'Л Shift':'П Shift';
    return txt;
  }
  function board(layout) {
    const keys=[];
    const wide=layout>=80, arrows=layout!==60, dense=arrows&&!wide, fn=layout>=75;
    const dx=layout===112?2.36:0, dy=fn?1.33:0;
    const put=(code,x,y,w=1,h=1)=>keys.push({code,x:x+dx,y,w,h});
    const row=(x,y,list)=>{
      for(const token of list.split(' ')) {
        const [code,width]=token.split(':');
        put(code,x,y,Number(width||1)); x+=Number(width||1);
      }
    };
    const letters=s=>Array.from(s,l=>'Key'+l).join(' ');
    const seq=(prefix,n,start=1)=>Array.from({length:n},(_,i)=>prefix+(i+start)).join(' ');
    if(fn) {
      put('Escape',0,0);
      for(let i=0;i<3;i++)row(2+i*4.5,0,seq('F',4,i*4+1));
    }
    row(0,dy,(fn?'Backquote':'Escape')+' '+seq('Digit',9)+' Digit0 Minus Equal Backspace:2');
    row(0,dy+1,'Tab:1.5 '+letters('QWERTYUIOP')+' BracketLeft BracketRight Backslash:1.5');
    row(0,dy+2,'CapsLock:1.75 '+letters('ASDFGHJKL')+' Semicolon Quote Enter:2.25');
    row(0,dy+3,'ShiftLeft:2.25 '+letters('ZXCVBNM')+' Comma Period Slash ShiftRight:'+(dense?'1.75':'2.75'));
    row(0,dy+4,'ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 '+
      (dense?'AltRight ContextMenu ControlRight ArrowLeft ArrowDown ArrowRight':'AltRight:1.25 MetaRight:1.25 ContextMenu:1.25 ControlRight:1.25'));
    if(dense){
      put('ArrowUp',14,dy+3);
      ['Home','PageUp','PageDown','End'].forEach((code,i)=>put(code,15,dy+i));
      if(fn)put('Delete',15,0);
    }
    if(wide){
      row(15.36,0,'PrintScreen ScrollLock Pause');
      row(15.36,dy,'Insert Home PageUp');
      row(15.36,dy+1,'Delete End PageDown');
      put('ArrowUp',16.36,dy+3);
      row(15.36,dy+4,'ArrowLeft ArrowDown ArrowRight');
    }
    if(layout>=100){
      row(18.72,dy,'NumLock NumpadDivide NumpadMultiply NumpadSubtract');
      for(let i=0;i<3;i++)row(18.72,dy+1+i,seq('Numpad',3,7-3*i));
      put('NumpadAdd',21.72,dy+1,1,2);
      put('NumpadEnter',21.72,dy+3,1,2);
      row(18.72,dy+4,'Numpad0:2 NumpadDecimal');
    }
    if(dx)for(let i=0;i<4;i++)row(-dx,dy+i,seq('F',2,13+2*i));
    return {keys,width:Math.max(...keys.map(k=>k.x+k.w)),height:dy+5};
  }
  const boards=new Map(layouts.map(n=>[n,board(n)]));
  const codes=new Set([...board(112).keys.map(k=>k.code),...mouse.map((_,i)=>'Mouse'+i)]);
  const assignable=key=>codes.has(key)&&!fixed.has(key);
  function transfer(keys,index,target){
    if(!assignable(target) || !keys[index])return false;
    const other=keys.indexOf(target);
    if(other!==-1)keys[other]=keys[index];
    keys[index]=target;
    return true;
  }
  function valid(config) {
    return config && layouts.includes(config.layout) && [0,1].includes(config.scheme) &&
      Array.isArray(config.maps) && config.maps.length===2 &&
      config.maps.every((keys,i)=>Array.isArray(keys) && keys.length===(i?7:10) &&
        new Set(keys).size===keys.length && keys.every(assignable));
  }
  return {layouts,boards,mouse,label,assignable,transfer,valid};
})();
