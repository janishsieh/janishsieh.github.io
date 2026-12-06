'use strict';
const $=id=>document.getElementById(id);
const file=$('file'),frame=$('preview'),status=$('status'),save=$('save'),undo=$('undo'),panel=$('multiline');
const tools=[...document.querySelectorAll('[data-command]')];
let original=null,records=[],history=[],dirty=false,active=null,range=null,loading=0;
const allowed=new Set(['P','DIV','BR','UL','OL','LI','STRONG','B','EM','I','H4','SPAN']);
function clean(html){const box=document.createElement('div');box.innerHTML=html;function walk(parent){for(const el of [...parent.children]){if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH'].includes(el.tagName)){el.remove();continue;}walk(el);if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);continue;}for(const attr of [...el.attributes])el.removeAttribute(attr.name);}}walk(box);return box.innerHTML;}
function mark(){dirty=true;status.textContent='有未下載的修改。完成後請下載 index.html，取代原檔並重新部署。';undo.disabled=!history.length;}
function snapshot(r){history.push({r,html:r.el.innerHTML});if(history.length>100)history.shift();}
function panelState(r){active=r;panel.contentEditable='true';panel.setAttribute('aria-disabled','false');panel.innerHTML=r.el.innerHTML;range=null;tools.forEach(b=>b.disabled=false);$('field-label').textContent=r.rich?'案例完整內文（包含標題、段落與成果列點）':'文字編輯區';}
function syncPanel(){if(!active)return;active.el.innerHTML=clean(panel.innerHTML);mark();}
function remember(){const sel=getSelection();if(sel.rangeCount&&panel.contains(sel.anchorNode)&&panel.contains(sel.focusNode))range=sel.getRangeAt(0).cloneRange();}
function command(name){if(!active)return;panel.focus();const sel=getSelection();if(range&&panel.contains(range.commonAncestorContainer)){sel.removeAllRanges();sel.addRange(range);}snapshot(active);if(name==='paragraph')document.execCommand('formatBlock',false,'p');else document.execCommand(name,false,null);remember();syncPanel();}
tools.forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>command(b.dataset.command));});
panel.addEventListener('focus',()=>{if(active)active.before=active.el.innerHTML;});
panel.addEventListener('beforeinput',()=>{if(active)snapshot(active);});
panel.addEventListener('input',syncPanel);panel.addEventListener('keyup',remember);panel.addEventListener('mouseup',remember);
function linebreak(e,doc){if(e.key==='Enter'&&e.shiftKey&&!e.isComposing){e.preventDefault();doc.execCommand('insertLineBreak');return true;}return false;}
panel.addEventListener('keydown',e=>{if(linebreak(e,document))syncPanel();});
function pastePlain(e,doc,after){e.preventDefault();const value=e.clipboardData.getData('text/plain');const sel=doc.getSelection();if(!sel.rangeCount)return;const r=sel.getRangeAt(0);const host=doc===document?panel:active?.el;if(!host||!host.contains(r.commonAncestorContainer))return;r.deleteContents();const fragment=doc.createDocumentFragment();value.split(/\r?\n/).forEach((line,i)=>{if(i)fragment.append(doc.createElement('br'));fragment.append(doc.createTextNode(line));});const tail=fragment.lastChild;r.insertNode(fragment);if(tail){r.setStartAfter(tail);r.collapse(true);sel.removeAllRanges();sel.addRange(r);}after();}
panel.addEventListener('paste',e=>{if(active)snapshot(active);pastePlain(e,document,syncPanel);});
file.addEventListener('change',async()=>{
 if(!file.files[0])return;if(dirty&&!confirm('尚有未下載修改。確定要開啟另一份檔案？'))return;
 const doc=new DOMParser().parseFromString(await file.files[0].text(),'text/html');
 if(!doc.querySelector('main')||!doc.querySelector('link[href^="style.css"]')){status.textContent='請選擇本網站的 index.html。';return;}
 original=doc;records=[];history=[];dirty=false;active=null;range=null;save.disabled=true;undo.disabled=true;panel.innerHTML='';panel.contentEditable='false';tools.forEach(b=>b.disabled=true);
 const preview=original.cloneNode(true);
 preview.querySelectorAll('script,iframe,object,embed,base,meta[http-equiv]').forEach(el=>el.remove());
 preview.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes])if(a.name.startsWith('on'))el.removeAttribute(a.name);});
 const base=preview.createElement('base');base.href=new URL('.',location.href).href;preview.head.prepend(base);
 const style=preview.createElement('style');style.textContent='[contenteditable=true]{overflow-wrap:anywhere;min-height:1.5em}[contenteditable=true]:hover{outline:2px dashed #ff6666;outline-offset:4px}[contenteditable=true]:focus{outline:2px solid #b53e39;outline-offset:4px}.case-body[contenteditable]{min-height:100px}.case-body p{margin:10px 0}.case-body ul,.case-body ol{padding-left:24px}';preview.head.append(style);
 function register(target,el,rich){el.contentEditable='true';el.dataset.editId=String(records.length);records.push({target,rich,el:null});}
 // A whole case is one editor, including all existing lists. No nested edit fields.
 const bodies=[...original.querySelectorAll('.case-body')],copies=[...preview.querySelectorAll('.case-body')];bodies.forEach((el,i)=>register(el,copies[i],true));
 const selector='h1,h2,h3,h4,p,li,a,span,strong,b,figcaption';
 const targets=[...original.body.querySelectorAll(selector)].filter(el=>!el.closest('.case-body')&&!el.querySelector(selector));
 const previews=[...preview.body.querySelectorAll(selector)].filter(el=>!el.closest('.case-body')&&!el.querySelector(selector));
 targets.forEach((el,i)=>{if(el.textContent.trim())register(el,previews[i],false);});
 const generation=++loading;
 frame.onload=()=>{if(generation!==loading)return;const pd=frame.contentDocument;
 records.forEach((r,i)=>{r.el=pd.querySelector('[data-edit-id="'+i+'"]');r.el.addEventListener('focus',()=>panelState(r));r.el.addEventListener('beforeinput',()=>snapshot(r));r.el.addEventListener('input',()=>{if(active===r)panel.innerHTML=r.el.innerHTML;mark();});r.el.addEventListener('keydown',e=>{if(linebreak(e,pd)){if(active===r)panel.innerHTML=r.el.innerHTML;mark();}});r.el.addEventListener('paste',e=>{snapshot(r);pastePlain(e,pd,()=>{panel.innerHTML=r.el.innerHTML;mark();});});});
 pd.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault();if(e.target.closest('[contenteditable]')&&e.target.closest('summary'))e.preventDefault();});
 // Focus a complete case by default: its existing result list is immediately editable.
 const first=records.find(r=>r.rich);if(first){first.el.closest('details')?.setAttribute('open','');panelState(first);}save.disabled=false;status.textContent='已載入案例一。Enter 分段／新增列點；Shift＋Enter 在同段或同列點內換行。點其他案例內文即可切換。';};
 frame.srcdoc='<!doctype html>'+preview.documentElement.outerHTML;
});
undo.addEventListener('click',()=>{const item=history.pop();if(!item)return;item.r.el.innerHTML=item.html;panelState(item.r);mark();});
save.addEventListener('click',()=>{if(!original)return;records.forEach(r=>{if(r.rich||r.el.innerHTML!==r.target.innerHTML)r.target.innerHTML=clean(r.el.innerHTML);});const blob=new Blob(['<!doctype html>\n'+original.documentElement.outerHTML],{type:'text/html;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='index.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);dirty=false;status.textContent='已送出下載，段落、換行與列點格式已保留。請確認下載成功，再取代原檔並重新部署。';});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
