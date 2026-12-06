(function(){'use strict';
var d=document,s=d.getElementById('cm');if(!s||s.getAttribute('data-on'))return;s.setAttribute('data-on','1');
var A=s.getAttribute('data-api'),P=s.getAttribute('data-s'),T='',TA=0,W=3000,tp=null,busy=false,ready=false,open=false;
function q(i){return d.getElementById(i)}
function say(i,t){q(i).textContent=t}
function el(t,c,x){var e=d.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
function both(){return q('cma').checked&&q('cmo').checked}
function api(m,u,b,h){h=h||{};var o={method:m,headers:h};if(b){h['Content-Type']='application/json';o.body=JSON.stringify(b)}
return fetch(A+u,o).then(function(r){return r.json().catch(function(){return{}}).then(function(j){j.http=r.status;return j})})}
function token(){tp=api('GET','/api/token?slug='+encodeURIComponent(P)).then(function(j){T=j.token||'';TA=Date.now();W=j.wait_ms||3000}).catch(function(){T=''});return tp}
function weak(v){if(/^(.)\1+$/.test(v))return true;if(!/^[0-9]+$/.test(v))return false;var u=1,w=1;
for(var i=1;i<v.length;i++){var k=(v.charCodeAt(i)-v.charCodeAt(i-1)+10)%10;if(k!==1)u=0;if(k!==9)w=0}return!!(u||w)}
function delForm(id,box,done){var f=el('form','cm-df'),i=el('input'),b=el('button','','지우기'),m=el('p','cm-s');
i.type='password';i.setAttribute('aria-label','댓글 비밀번호');i.setAttribute('autocomplete','off');i.setAttribute('maxlength','20');b.type='submit';m.setAttribute('role','status');
f.appendChild(i);f.appendChild(b);f.appendChild(m);box.appendChild(f);i.focus();
f.addEventListener('submit',function(e){e.preventDefault();if(!i.value){m.textContent='비밀번호를 넣어야 해요.';return}
m.textContent='지우는 중이에요.';api('POST','/api/comments/delete',{id:id,pw:i.value}).then(function(j){i.value='';
if(j.ok){m.textContent='지웠어요.';done()}else m.textContent=j.msg||'지우지 못했어요.'}).catch(function(){m.textContent='연결하지 못했어요. 잠시 뒤 다시 시도하세요.'})});return f}
function item(x){var li=el('li'),w=new Date(x.created_at),r=el('div','cm-r'),b=el('button','','삭제'),a=el('a','','신고'),f=null;
li.appendChild(el('b','',x.name));li.appendChild(el('time','',w.getFullYear()+'.'+(w.getMonth()+1)+'.'+w.getDate()));li.appendChild(el('p','',x.body));
b.type='button';b.setAttribute('aria-expanded','false');a.href='/contact/?from='+encodeURIComponent(P)+'&c='+x.id;a.setAttribute('rel','nofollow');
b.addEventListener('click',function(){if(f){li.removeChild(f);f=null;b.setAttribute('aria-expanded','false');return}
b.setAttribute('aria-expanded','true');f=delForm(x.id,li,function(){list(1)})});
r.appendChild(b);r.appendChild(a);li.appendChild(r);return li}
function list(n){q('cme').hidden=false;say('cme','댓글을 불러오는 중이에요.');
return api('GET','/api/comments?slug='+encodeURIComponent(P)+(n?'&r='+Date.now():'')).then(function(j){
var l=q('cml'),c=j.ok&&j.comments||[];l.textContent='';l.hidden=false;
c.forEach(function(x){l.appendChild(item(x))});
say('cme',j.ok?(c.length?'':'아직 보이는 댓글이 없어요.'):'댓글을 불러오지 못했어요.');q('cme').hidden=!!c.length
}).catch(function(){say('cme','댓글을 불러오지 못했어요.')})}
function show(){open=true;q('cmv').hidden=true;return list(1)}
function prep(){if(ready||!both())return;ready=true;token()}
function later(){var w=TA+W+300-Date.now();return w>0?new Promise(function(r){setTimeout(r,w)}):null}
function mine(id){var z=q('cmz'),b=el('button','','방금 쓴 댓글 지우기');z.textContent='';z.hidden=false;b.type='button';z.appendChild(b);
b.addEventListener('click',function(){z.removeChild(b);delForm(id,z,function(){})})}
function send(again){var h={'X-Cmt-Token':T};
return api('POST','/api/comments',{slug:P,name:q('cmn').value,pw:q('cmk').value,body:q('cmb').value,agree_collect:q('cma').checked,agree_transfer:q('cmo').checked,website:q('cmw').value},h).then(function(j){
if(!again&&(j.code==='token_bad'||j.code==='token_expired')){say('cms','쓰기 준비를 다시 하고 있어요. 잠시만요.');
return token().then(later).then(function(){return send(true)})}
if(j.ok){q('cmb').value='';q('cmk').value='';q('cmz').hidden=true;token();
if(j.status==='approved'){say('cms','등록했어요. 지울 때는 댓글 옆 삭제를 누르고 비밀번호를 넣으세요.');show()}
else{say('cms','등록했어요. 링크나 금칙어가 있어 운영자가 확인한 뒤 보여요.');if(j.id)mine(j.id)}}
else say('cms',j.msg||'등록하지 못했어요. 잠시 뒤 다시 시도하세요.')})}
q('cmq').addEventListener('change',function(){q('cma').checked=q('cmo').checked=q('cmq').checked;prep()});
q('cma').addEventListener('change',function(){q('cmq').checked=both();prep()});q('cmo').addEventListener('change',function(){q('cmq').checked=both();prep()});
q('cmv').addEventListener('click',show);
q('cmf').addEventListener('submit',function(e){e.preventDefault();if(busy)return;
var n=q('cmn').value.trim(),k=q('cmk').value,b=q('cmb').value.trim();
if(!n||n.length>20){say('cms','닉네임은 1~20자로 써야 해요.');q('cmn').focus();return}
if(k.length<4||k.length>20){say('cms','비밀번호는 4~20자로 써야 해요.');q('cmk').focus();return}
if(weak(k)){say('cms','1111·1234 처럼 쉬운 비밀번호는 쓸 수 없어요.');q('cmk').focus();return}
if(b.length<2||b.length>800){say('cms','내용은 2~800자로 써야 해요.');q('cmb').focus();return}
if(!both()){say('cms','필수 동의 두 가지에 모두 체크해야 등록할 수 있어요.');(!q('cma').checked?q('cma'):q('cmo')).focus();return}
prep();
busy=true;q('cmg').disabled=true;say('cms','등록하는 중이에요.');
tp.then(later).then(function(){return send(false)}).catch(function(){say('cms','연결하지 못했어요. 잠시 뒤 다시 시도하세요.')}).then(function(){busy=false;q('cmg').disabled=false})})})();
