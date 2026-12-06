(function(){'use strict';
var d=document,s=d.getElementById('cm');if(!s||s.getAttribute('data-on'))return;s.setAttribute('data-on','1');
var A=s.getAttribute('data-api'),P=s.getAttribute('data-s'),T='',TA=0,W=3000,tp=null,busy=false,ready=false,open=false;
function q(i){return d.getElementById(i)}
function say(i,t){q(i).textContent=t}
function both(){return q('cma').checked&&q('cmo').checked}
function api(m,u,b,h){h=h||{};var o={method:m,headers:h};if(b){h['Content-Type']='application/json';o.body=JSON.stringify(b)}
return fetch(A+u,o).then(function(r){return r.json().catch(function(){return{}}).then(function(j){j.http=r.status;return j})})}
function token(){tp=api('GET','/api/token?slug='+encodeURIComponent(P)).then(function(j){T=j.token||'';TA=Date.now();W=j.wait_ms||3000}).catch(function(){T=''});return tp}
function list(n){q('cme').hidden=false;say('cme','댓글을 불러오는 중이에요.');
return api('GET','/api/comments?slug='+encodeURIComponent(P)+(n?'&r='+Date.now():'')).then(function(j){
var l=q('cml'),c=j.ok&&j.comments||[];l.textContent='';l.hidden=false;
c.forEach(function(x){var li=d.createElement('li'),b=d.createElement('b'),t=d.createElement('time'),p=d.createElement('p'),w=new Date(x.created_at);
b.textContent=x.name;t.textContent=w.getFullYear()+'.'+(w.getMonth()+1)+'.'+w.getDate();p.textContent=x.body;
li.appendChild(b);li.appendChild(t);li.appendChild(p);l.appendChild(li)});
say('cme',j.ok?(c.length?'':'아직 보이는 댓글이 없어요.'):'댓글을 불러오지 못했어요.');q('cme').hidden=!!c.length
}).catch(function(){say('cme','댓글을 불러오지 못했어요.')})}
function prep(){if(ready||!both())return;ready=true;token()}
function later(){var w=TA+W+300-Date.now();return w>0?new Promise(function(r){setTimeout(r,w)}):null}
function send(again){var h={'X-Cmt-Token':T};
return api('POST','/api/comments',{slug:P,name:q('cmn').value,body:q('cmb').value,agree_collect:q('cma').checked,agree_transfer:q('cmo').checked,website:q('cmw').value},h).then(function(j){
if(!again&&(j.code==='token_bad'||j.code==='token_expired')){say('cms','쓰기 준비를 다시 하고 있어요. 잠시만요.');
return token().then(later).then(function(){return send(true)})}
if(j.ok){q('cmb').value='';token();
say('cms','등록했어요. 운영자가 확인한 뒤 보여요. 삭제 번호: '+j.del+' (지금 한 번만 보여 드려요. 내 댓글을 지울 때 쓰니 적어 두세요.)')}
else say('cms',j.msg||'등록하지 못했어요. 잠시 뒤 다시 시도하세요.')})}
q('cma').addEventListener('change',prep);q('cmo').addEventListener('change',prep);
q('cmv').addEventListener('click',function(){open=true;q('cmv').hidden=true;list()});
q('cmf').addEventListener('submit',function(e){e.preventDefault();if(busy)return;
var n=q('cmn').value.trim(),b=q('cmb').value.trim();
if(!n||n.length>20){say('cms','별명은 1~20자로 써야 해요.');q('cmn').focus();return}
if(b.length<2||b.length>800){say('cms','내용은 2~800자로 써야 해요.');q('cmb').focus();return}
if(!both()){say('cms','필수 동의 두 가지에 모두 체크해야 등록할 수 있어요.');(!q('cma').checked?q('cma'):q('cmo')).focus();return}
prep();
busy=true;q('cmg').disabled=true;say('cms','등록하는 중이에요.');
tp.then(later).then(function(){return send(false)}).catch(function(){say('cms','연결하지 못했어요. 잠시 뒤 다시 시도하세요.')}).then(function(){busy=false;q('cmg').disabled=false})});
q('cmx').addEventListener('submit',function(e){e.preventDefault();var c=q('cmc').value.trim();if(!c){say('cmy','삭제 번호를 넣어야 해요.');return}
say('cmy','지우는 중이에요.');api('POST','/api/comments/delete',{code:c}).then(function(j){
if(j.ok){q('cmc').value='';say('cmy','지웠어요.');if(open)list(1)}else say('cmy',j.msg||'지우지 못했어요.')}).catch(function(){say('cmy','연결하지 못했어요. 잠시 뒤 다시 시도하세요.')})})})();
