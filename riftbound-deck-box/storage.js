/* Saving, and upgrading older saved decks */
const copy=o=>JSON.parse(JSON.stringify(o));

// Saves one deck or card, or deletes it when item is null.
// True when the page was started with server.py.
const onServer=location.protocol==="http:"&&!window.claude;

function saveFile(){
  const body=JSON.stringify({decks,cards},null,2);
  queue=queue.then(()=>fetch("data.json",{method:"PUT",body}))
    .then(r=>{if(!r.ok)throw new Error();$("status").textContent="Saved to data.json."})
    .catch(()=>{$("status").textContent="Not saved. Is server.py still running?"});
}

function save(id,item,kind){
  if(onServer){saveFile();return}
  if(!col){
    try{localStorage.setItem("riftbox",JSON.stringify({decks,cards}));$("status").textContent="Saved in this browser."}
    catch(e){$("status").textContent="Couldn’t save in this browser."}
    return;
  }
  const data=item&&{...copy(item),kind};
  pending++;
  queue=queue.then(()=>data?col.doc(id).set(data):col.doc(id).delete())
    .then(()=>{$("status").textContent="Saved to your account."})
    .catch(()=>{$("status").textContent="That change wasn’t saved. Check your connection and try again."})
    .finally(()=>pending--);
}
const saveCard=c=>save(c.id,c,"card"), saveDeck=d=>save(d.id,d,"deck");

// Moves cards stored inside decks (older version) into the collection.
function migrate(){
  const old=decks.filter(d=>d.cards);
  const changed=new Set();
  for(const d of old){
    const counts={};
    for(const o of d.cards){
      let c=findName(o.name);
      if(!c){c={id:uid(),name:o.name,type:o.type||"Other",cost:o.cost,rune:o.rune,colors:o.colors,qty:0,in:{}};cards.push(c)}
      counts[c.id]=(counts[c.id]||0)+o.qty;
      c.in[d.id]=counts[c.id];
      c.qty=Math.max(c.qty,used(c));
      changed.add(c);
    }
  }
  if(!old.length)return;
  old.forEach(d=>delete d.cards);
  if(!col){save();return}
  // Cards are written first; if one fails, the old decks stay untouched.
  const writes=[...[...changed].map(c=>[c,"card"]),...old.map(d=>[d,"deck"])];
  pending++;
  queue=queue.then(async()=>{for(const [item,kind] of writes)await col.doc(item.id).set({...copy(item),kind})})
    .catch(()=>{$("status").textContent="Couldn’t move your old decks. Reopen the page to try again."})
    .finally(()=>pending--);
}
