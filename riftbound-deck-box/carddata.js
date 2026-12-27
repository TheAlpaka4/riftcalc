/* Pictures and card text from the card database (needs server.py and internet) */
let database=null;

// "Master Yi (Honed)", "Master Yi - Honed" and "Master Yi, Honed" all match.
const nameKey=n=>n.replace(/\((alternate art|overnumbered|signature)\)/i,"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");

async function loadDatabase(){
  const r=await fetch("carddb");
  if(!r.ok)throw new Error();
  const map=new Map(),list=await r.json(),seen=new Set();
  legends=list.filter(x=>x.type==="Legend"&&!seen.has(nameKey(x.name))&&seen.add(nameKey(x.name)));
  const names=new Set();
  allCards=list.filter(x=>!["Legend","Rune"].includes(x.type)&&x.supertype!=="Token"&&!names.has(nameKey(x.name))&&names.add(nameKey(x.name)))
    .sort((a,b)=>a.name.localeCompare(b.name));
  for(const entry of list)if(!map.has(nameKey(entry.name)))map.set(nameKey(entry.name),entry);
  return map;
}

// Fills in every card that has no picture yet, so new and old cards are both covered.
async function fillFromDatabase(){
  if(!onServer)return;
  const note=$("dbStatus");
  try{
    note.textContent="Looking up card pictures…";
    const map=await(database||=loadDatabase());
    const missing=[];
    let changed=false;
    for(const c of cards){
      if(c.image)continue;
      const hit=map.get(nameKey(c.name));
      if(!hit){missing.push(c.name);continue}
      c.image=hit.image;
      c.description=c.description||hit.text;
      changed=true;
    }
    autoLegends();
    if(changed)saveFile();
    render();
    note.textContent=missing.length?"Not found in the card database: "+missing.join("; "):"";
  }catch(e){
    database=null;
    note.textContent="Couldn’t reach the card database. It will be tried again.";
  }
}

// Small picture on a card tile; click it to see it large.
function thumbnail(c){
  const b=el("button",undefined,"thumb"),img=el("img");
  b.type="button";b.setAttribute("aria-label","Show "+c.name);
  img.src=c.image;img.alt="";img.loading="lazy";
  b.append(img);
  b.onclick=()=>{
    $("bigImage").src=c.image;$("bigImage").alt=c.name;
    $("bigText").textContent=c.description||"";
    $("viewer").showModal();
  };
  return b;
}
