/* ---------- desktop: files on disk ---------- */
function mark(){if(!B)return;const dirty=!!doc.path&&doc.fileBody!==liveMd();document.title=(dirty?'• ':'')+(doc.title||'Untitled')+' — Plainsight'}
async function saveFile(as){
  if(!B)return;const p=await B.save({path:as?null:doc.path||null,content:liveMd()+'\n',name:(doc.title||'Untitled').replace(/[\/\\:*?"<>|]/g,'').trim()+'.md'});
  if(!p)return;doc.path=p;doc.fileBody=liveMd();
  if(!doc.named){doc.title=p.split('/').pop().replace(/\.(md|markdown|txt)$/i,'');doc.named=true;titleIn.value=doc.title}
  save();toast('Saved to '+p);
}
function openPath(f){
  const text=String(f.content).replace(/\r\n?/g,'\n'),name=f.path.split('/').pop().replace(/\.(md|markdown|txt)$/i,'');
  let d=store.docs.find(x=>x.path===f.path);
  if(d&&d===doc){loadMd(text)}
  else if(d){d.body=text;d.t=Date.now();openDoc(d)}
  else{d={id:uid(),title:name,body:text,t:Date.now(),named:true,path:f.path};store.docs.push(d);openDoc(d)}
  doc.fileBody=liveMd();save();toast('Opened '+f.path);
}
function exportHtml(){
  const body=toHtml(liveMd()),t=esc(doc.title||'Untitled');
  const page=`<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t}</title>\n<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">\n<style>body{max-width:760px;margin:40px auto;padding:0 20px;font:17px/1.7 Georgia,serif;color:#1d1d22}h1,h2,h3{line-height:1.2}a{color:#2f4bd8}code{font:.88em ui-monospace,monospace;background:#f5f5f8;padding:.1em .3em;border-radius:4px}pre{background:#f5f5f8;padding:14px 16px;border-radius:8px;overflow:auto}pre code{background:none;padding:0}table{border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 12px;text-align:left}blockquote{margin:0;padding-left:1em;border-left:3px solid #2f4bd8;color:#555}img{max-width:100%}hr{border:0;border-top:1px solid #ddd}</style></head>\n<body>\n${body}\n</body></html>\n`;
  B.exportHtml({html:page,name:(doc.title||'Untitled').replace(/[\/\\:*?"<>|]/g,'').trim()+'.html'}).then(p=>p&&toast('Exported to '+p));
}
function cmd(c){
  if(c==='new')return newDoc();
  if(c==='open')return B.open().then(f=>f&&openPath(f));
  if(c==='save')return saveFile(false);
  if(c==='saveAs')return saveFile(true);
  if(c==='exportHtml')return exportHtml();
  if(c==='undo'){const t=document.activeElement;if(t&&t.matches('textarea')&&(mode==='source'||t.value!==blocks[active]))return document.execCommand('undo');return undo()}
  if(c==='redo'){const t=document.activeElement;if(t&&t.matches('textarea')&&mode==='source')return document.execCommand('redo');return redo()}
  if(c==='copymd')return copy(liveMd()+'\n','Markdown');
  if(c==='copyhtml')return copy(toHtml(liveMd()),'HTML');
  if(c==='source')return setSource(mode!=='source');
  if(c==='focus')return toggleFocus();
  if(c==='typewriter')return toggleType();
  if(c==='sidebar')return toggleSide();
  if(c==='keys')$('#keys').hidden=false;
}
if(B){
  B.onMenu(cmd);B.onOpenFile(openPath);
  menu.insertAdjacentHTML('afterbegin','<button data-dact="open">Open file…<kbd>Ctrl O</kbd></button><button data-dact="save">Save<kbd>Ctrl S</kbd></button><button data-dact="saveAs">Save as…<kbd>Ctrl Shift S</kbd></button><button data-dact="exportHtml">Export as HTML…</button><hr>');
  menu.addEventListener('click',e=>{const b=e.target.closest('[data-dact]');if(b){showMenu(false);cmd(b.dataset.dact)}});
  document.querySelector('.open').addEventListener('click',e=>{e.preventDefault();cmd('open')});
  addEventListener('input',()=>setTimeout(mark,0));
}

