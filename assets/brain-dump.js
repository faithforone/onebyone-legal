(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const ko=document.documentElement.lang==='ko';
  let minutes=15,ready=false;
  const t=(k,e)=>ko?k:e;
  const duration=n=>ko?n+'분':n+' min';
  function plan(){
    for(const b of document.querySelectorAll('[data-min]')){
      b.textContent=duration(b.dataset.min);
      b.setAttribute('aria-pressed',Number(b.dataset.min)===minutes);
    }
    $('yes').setAttribute('aria-pressed',ready);
    $('no').setAttribute('aria-pressed',!ready);
    const list=[],later=[];
    let left=minutes-8;
    const quote=t('견적서 완성해 보내기','Finish and send the quote');
    const ask=t('담당자에게 배송비 묻기','Ask for the shipping cost');
    const expenses=t('경비 정산하기','File expenses');
    const prep=t('통화 자료 열고 마이크 확인하기','Open the brief and test the mic');
    function fit(name,n){
      if(n>left){later.push(name);return}
      list.push([name,n]);left-=n;
    }
    if(ready)fit(quote,7);
    else { fit(ask,1); later.push(t('배송비 확인 후 견적서 보내기','Send the quote once the cost is known')); }
    fit(expenses,15);
    if(left)list.push([t('여유 시간','Spare time'),left]);
    list.push([prep,5],[t('통화 연결 준비','Get on the call early'),3]);
    $('now').textContent=t('지금 할 일','Start here');
    $('first').textContent=list[0][0];
    $('steps').replaceChildren();
    for(const [name,n] of list){
      const li=document.createElement('li'),label=document.createElement('span'),time=document.createElement('b');
      label.textContent=name; time.textContent=duration(n); li.append(label,time);$('steps').append(li);
    }
    $('later').textContent=later.length?t('통화 후로 넘길 일 · ','After the call · ')+later.join(' / '):t('세 가지 모두 들어가요.','All three fit.');
    $('why').textContent=minutes===8?t('8분이면 통화 준비만 해도 꽉 차요. 지금은 자료를 여는 게 첫 번째예요.','Those eight minutes are already spoken for. Open the brief now.'):ready?
    t('배송비를 확인했으니 견적서를 보낼 수 있어요. 통화 준비 8분을 먼저 빼고 나머지 시간 안에 들어가는 일만 골랐어요.','You know the shipping cost, so you can finish the quote. Reserve eight minutes for the call and fit the other work around it.'):
    t('견적서를 붙들고 기다릴 필요가 없어요. 배송비를 요청하면 지금 내 몫은 끝나요. 회신을 받아야 할 일은 따로 남겨 둡니다.','Once you ask for the shipping cost, your part is done for now. Leave the quote open so you can finish it when the answer comes in.');
  }
  const [instruction,placeholder]=$('out').textContent.split('\n\n');
  function promptText(){
    const text=$('input').value.trim();
    $('out').textContent=instruction+'\n\n'+(text||placeholder);
    $('status').textContent='';
  }
  for(const b of document.querySelectorAll('[data-min]'))b.onclick=()=>{minutes=Number(b.dataset.min);plan()};
  $('yes').onclick=()=>{ready=true;plan()};$('no').onclick=()=>{ready=false;plan()};
  $('input').oninput=promptText;
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText($('out').textContent);$('status').textContent=t('복사했어요. 채팅에 붙여 넣으세요.','Copied. Paste it into your chat.')}
    catch{$('preview').open=true;$('out').focus();const r=document.createRange();r.selectNodeContents($('out'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);$('status').textContent=t('선택된 문장을 직접 복사하세요.','Copy the selected text manually.')}
  };
  for(const element of document.querySelectorAll('[data-enhance]'))element.hidden=false;
  plan();
  promptText();
})();
