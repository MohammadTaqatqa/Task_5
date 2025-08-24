function uid(prefix='id'){ return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`; }
function formatCount(n=0){ return `${n} ${n===1?'task':'tasks'}`; }
function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

const KEY='todo_app_v3';
function load(){ try{ const raw=localStorage.getItem(KEY); return raw?JSON.parse(raw):[];} catch(e){console.error(e); return [];} }
function save(items=[]){ try{ localStorage.setItem(KEY,JSON.stringify(items)); }catch(e){console.error(e);} }
function makeTask(text='New Task'){ return { id:uid('task'), text, completed:false, createdAt:Date.now() }; }

function createTaskElement(task){
  const li=document.createElement('li'); li.className='task-item flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/5 shadow-sm'; li.draggable=true; li.dataset.id=task.id;
  const left=document.createElement('div'); left.className='flex items-center gap-3';
  const checkbox=document.createElement('input'); checkbox.type='checkbox'; checkbox.checked=!!task.completed; checkbox.className='w-4 h-4 cursor-pointer';
  const col=document.createElement('div');
  const title=document.createElement('div'); title.className='title text-white/95 cursor-pointer'; if(task.completed) title.classList.add('line-through','opacity-60'); title.innerHTML=escapeHtml(task.text);
  const meta=document.createElement('div'); meta.className='text-xs text-white/60'; meta.textContent=new Date(task.createdAt||Date.now()).toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  col.appendChild(title); col.appendChild(meta); left.appendChild(checkbox); left.appendChild(col);

  const right=document.createElement('div'); right.className='flex items-center gap-2';
  const editBtn=document.createElement('button'); editBtn.className='editBtn text-xs px-2 py-1 rounded bg-white/8 text-white'; editBtn.textContent='Edit';
  const delBtn=document.createElement('button'); delBtn.className='delBtn text-xs px-2 py-1 rounded bg-red-500 text-white'; delBtn.textContent='Delete';
  right.appendChild(editBtn); right.appendChild(delBtn);

  li.appendChild(left); li.appendChild(right);
  return { li, checkbox, title, editBtn, delBtn };
}

const newForm=document.getElementById('newForm'), newInput=document.getElementById('newInput'), listEl=document.getElementById('list'),
      countEl=document.getElementById('count'), clearCompletedBtn=document.getElementById('clearCompleted'),
      filterBtns=document.querySelectorAll('.filterBtn'), exportBtn=document.getElementById('exportBtn'),
      importInput=document.getElementById('importInput');

let tasks=load(), filter='all', dragSrcId=null;

function persist(){ save(tasks); }
function filteredTasks(){ switch(filter){ case'active':return tasks.filter(t=>!t.completed); case'completed':return tasks.filter(t=>t.completed); default:return tasks;} }
function updateCount(){ countEl.textContent=formatCount(filteredTasks().length); }

function render(){
  listEl.innerHTML='';
  const items=filteredTasks();
  if(items.length===0){ const empty=document.createElement('div'); empty.className='p-6 text-center text-white/80'; empty.textContent='No tasks yet — add a new one!'; listEl.appendChild(empty); updateCount(); return; }
  for(const t of items){
    const {li,checkbox,title,editBtn,delBtn}=createTaskElement(t);
    li.addEventListener('dragstart',e=>{dragSrcId=t.id; e.dataTransfer.effectAllowed='move'; li.classList.add('opacity-60');});
    li.addEventListener('dragend',()=>{ dragSrcId=null; li.classList.remove('opacity-60'); document.querySelectorAll('.task-item').forEach(el=>el.classList.remove('drag-over')); });
    li.addEventListener('dragover',e=>{ e.preventDefault(); li.classList.add('drag-over'); });
    li.addEventListener('dragleave',()=>li.classList.remove('drag-over'));
    li.addEventListener('drop',e=>{ e.preventDefault(); li.classList.remove('drag-over'); const targetId=t.id; if(!dragSrcId||dragSrcId===targetId)return; reorderTasks(dragSrcId,targetId); persist(); render(); });

    checkbox.addEventListener('change',()=>toggleTask(t.id));
    title.addEventListener('click',()=>toggleTask(t.id));
    editBtn.addEventListener('click',()=>{ const next=prompt('Edit task:',t.text); if(next===null)return; const trimmed=next.trim(); if(trimmed){ t.text=trimmed; persist(); render(); } });
    delBtn.addEventListener('click',()=>{ if(!confirm('Delete this task?'))return; tasks=tasks.filter(x=>x.id!==t.id); persist(); render(); });
    listEl.appendChild(li);
  }
  updateCount();
}

function addTask(text){ const s=text.trim(); if(!s)return; tasks.push(makeTask(s)); persist(); render(); }
function toggleTask(id){ const it=tasks.find(x=>x.id===id); if(!it)return; it.completed=!it.completed; persist(); render(); }
function clearCompleted(){ tasks=tasks.filter(t=>!t.completed); persist(); render(); }
function reorderTasks(srcId,targetId){ const srcIndex=tasks.findIndex(t=>t.id===srcId), targetIndex=tasks.findIndex(t=>t.id===targetId); if(srcIndex===-1||targetIndex===-1)return; const [item]=tasks.splice(srcIndex,1); tasks.splice(targetIndex,0,item); }

function exportTasks(){ const data=JSON.stringify(tasks,null,2); const blob=new Blob([data],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`tasks-${new Date().toISOString().slice(0,10)}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href); }

function importTasksFile(file){ const reader=new FileReader(); reader.onload=e=>{ try{ const parsed=JSON.parse(e.target.result); if(!Array.isArray(parsed))return alert('Invalid file'); tasks=parsed.map(p=>({...p,createdAt:p.createdAt||Date.now()})); persist(); render(); alert('Tasks imported'); }catch(err){ alert('Failed to read file');} }; reader.readAsText(file,'utf-8'); }

newForm.addEventListener('submit',e=>{ e.preventDefault(); addTask(newInput.value); newInput.value=''; newInput.focus(); });
clearCompletedBtn.addEventListener('click',()=>{ if(!confirm('Are you sure to delete all completed tasks?')) return; clearCompleted(); });
filterBtns.forEach(btn=>{ btn.addEventListener('click',()=>{ filter=btn.dataset.filter; filterBtns.forEach(b=>b.classList.remove('bg-white/20','text-white')); btn.classList.add('bg-white/20','text-white'); render(); }); });
exportBtn.addEventListener('click',exportTasks);
importInput.addEventListener('change',e=>{ const f=e.target.files&&e.target.files[0]; if(f) importTasksFile(f); e.target.value=''; });

render();
document.querySelector('.filterBtn[data-filter="all"]').classList.add('bg-white/20','text-white');
