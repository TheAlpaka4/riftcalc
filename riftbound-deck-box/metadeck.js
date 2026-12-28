/* Builds a deck as close as possible to a pasted meta list, from your collection */
let plan=null;

function parseList(text){
  const list={legend:"",cards:new Map(),unread:[]};
  let section="";
  for(const line of text.split("\n").map(l=>l.trim()).filter(l=>l&&!/^(#|\/\/)/.test(l))){
    const header=line.match(/^([A-Za-z ]+):\s*(.*)$/);
    if(header){
      section=header[1].replace(/ /g,"").toLowerCase();
      if(section==="legend"&&header[2]){list.legend=header[2];section=""}
      continue;
    }
    if(section==="sideboard")continue;
    const entry=line.match(/^(\d+)\s*x?\s+(.+)$/i);
    if(!entry){list.unread.push(line);continue}
    if(section==="legend"){list.legend=entry[2];continue}
    const key=nameKey(entry[2]),old=list.cards.get(key);
    list.cards.set(key,{name:entry[2],count:+entry[1]+(old?.count||0)});
  }
  return list;
}

const isSignature=c=>allCards.some(x=>x.supertype==="Signature"&&nameKey(x.name)===nameKey(c.name));

function makePlan(d,list,fill){
  const take=new Map(),runes={},fields=[],missing=[],swaps=[];
  // Copies this deck may use: the free ones plus those it already holds.
  const spare=c=>Math.min(3,free(c)+(c.in[d.id]||0))-(take.get(c)||0);
  const short=[];
  let wanted=0,exact=0;
  for(const [key,e] of list.cards){
    const rune=e.name.match(/^(\w+) Rune$/i);
    if(rune){
      const color=Object.keys(C).find(n=>n.toLowerCase()===rune[1].toLowerCase());
      if(color){runes[color]=e.count;continue}
    }
    const c=cards.find(x=>nameKey(x.name)===key);
    if(c&&isField(c)){fields.push(c.id);continue}
    const info=c||allCards.find(x=>nameKey(x.name)===key);
    if(info&&(info.type==="Battlefield")){missing.push(e.name+" (battlefield)");continue}
    wanted+=e.count;
    const n=c?Math.min(e.count,spare(c)):0;
    if(n>0){take.set(c,(take.get(c)||0)+n);exact+=n}
    if(n<e.count){
      const where=c?decks.filter(o=>o.id!==d.id&&c.in[o.id]).map(o=>o.name).join(", "):"";
      missing.push((e.count-n)+" × "+e.name+(where?" (in "+where+")":""));
      const type=c?.type||(info?typeOf(info):""),cost=c?c.cost:info?.energy;
      short.push({name:e.name,count:e.count-n,type,cost});
    }
  }
  const colors=legendColors(legendOf(d));
  // Stand-ins: same type, closest cost, only the legend's colors.
  if(fill&&colors.length)for(const s of short){
    if(s.cost===undefined)continue;
    let left=s.count;
    const options=cards.filter(c=>!isField(c)&&c.type===s.type&&!list.cards.has(nameKey(c.name))&&!isSignature(c)
      &&c.colors.every(x=>x==="Colorless"||colors.includes(x)))
      .sort((a,b)=>Math.abs(a.cost-s.cost)-Math.abs(b.cost-s.cost)||a.name.localeCompare(b.name));
    for(const c of options){
      const n=Math.min(left,spare(c));
      if(n<=0)continue;
      take.set(c,(take.get(c)||0)+n);left-=n;
      swaps.push(n+" × "+c.name+" for "+s.name);
      if(!left)break;
    }
  }
  return {take,runes,fields:fields.slice(0,3),missing,swaps,wanted,exact};
}

function applyPlan(d,p){
  for(const c of cards){
    const n=p.take.get(c)||0;
    if((c.in[d.id]||0)===n)continue;
    if(n)c.in[d.id]=n;else delete c.in[d.id];
    saveCard(c);
  }
  const runes=Object.entries(p.runes).slice(0,2);
  if(runes.length){
    d.runes=[0,1].map(i=>({color:runes[i]?.[0]||"",count:runes[i]?.[1]||0}));
    d.runeLegend=d.legend;
  }
  if(p.fields.length)d.fields=p.fields;
  saveDeck(d);render();
}

// A legend can also be listed like a card, without a "Legend:" header.
function readList(text){
  const list=parseList(text);
  for(const [key,e] of list.cards){
    const l=legends.find(x=>nameKey(x.name)===key||nameKey(legendLabel(x))===key);
    if(l){list.legend=list.legend||e.name;list.cards.delete(key)}
  }
  return list;
}

let simDecks=[];

// Offers the riftboundsim lists that belong to this deck's legend.
async function loadSimDecks(d){
  const pick=$("metaPick"),note=$("metaSource");
  simDecks=[];pick.hidden=true;
  if(!onServer){note.textContent="Start the app with the shortcut to read lists from riftboundsim.";return}
  note.textContent="Looking for riftboundsim lists…";
  let data;
  try{data=await(await fetch("metadecks")).json()}
  catch(e){note.textContent="Couldn’t read the lists. Restart the app and try again.";return}
  if(!data.folder){
    note.textContent=data.configured===null
      ?"riftboundsim not found. There is no file at "+data.setting+"."
      :"No “decks” folder at the path in riftboundsim_path.txt: “"+data.configured+"”.";
    return;
  }
  if(!d.legend){note.textContent="Choose this deck’s legend first.";return}
  simDecks=data.decks.filter(x=>{
    const list=readList(x.text);
    return list.cards.size>5&&legendFor(list.legend||x.file)?.name===d.legend;
  });
  note.textContent=simDecks.length?simDecks.length+" list(s) found for this legend."
    :`No list for this legend among ${data.decks.length} lists in ${data.folder}.`;
  if(!simDecks.length)return;
  pick.replaceChildren(...simDecks.map((x,i)=>new Option(x.file,i)));
  pick.hidden=false;pick.value="0";
  useSimDeck(0);
}
function useSimDeck(i){$("metaText").value=simDecks[i].text;comparePaste()}

const theDeck=()=>decks.find(x=>x.id===current);
const section=(title,lines)=>lines.length?[el("h3",title),...lines.map(l=>el("div",l))]:[];

function comparePaste(){
  const d=theDeck(),text=$("metaText").value,list=readList(text);
  plan=null;$("metaBuild").disabled=true;
  if(!list.cards.size){$("metaResult").replaceChildren(el("p","Paste a list with lines like “3 Gust” first."));return}
  d.metaList=text;
  if(!d.legend&&list.legend){
    const l=legends.find(x=>nameKey(legendLabel(x))===nameKey(list.legend))||legendFor(list.legend);
    if(l){d.legend=l.name;d.legendManual=true}
  }
  saveDeck(d);
  plan=makePlan(d,list,$("metaFill").checked);
  const stands=[...plan.take.values()].reduce((s,n)=>s+n,0)-plan.exact;
  const other=list.legend&&d.legend&&legendFor(list.legend)?.name!==d.legend;
  $("metaResult").replaceChildren(
    el("p",`You have ${plan.exact} of ${plan.wanted} cards. ${stands} stand-ins added.`),
    ...(other?[el("p","⚠ This list is for a different legend: "+list.legend)]:[]),
    ...section("Missing",plan.missing),...section("Stand-ins",plan.swaps),
    ...section("Lines not read",list.unread));
  $("metaBuild").disabled=!plan.take.size;
}

async function openMeta(){
  const d=theDeck();
  if(!d)return;
  // A list pasted for another deck of the same legend is offered again.
  $("metaText").value=d.metaList||decks.find(o=>d.legend&&o.legend===d.legend&&o.metaList)?.metaList||"";
  $("metaTitle").textContent="Meta build: "+(d.legend||d.name);
  $("metaResult").replaceChildren();$("metaBuild").disabled=true;
  $("metaBox").showModal();
  await fillFromDatabase();
  await loadSimDecks(theDeck());
}

$("metaPick").onchange=e=>useSimDeck(+e.target.value);
$("metaBtn").onclick=openMeta;
$("metaCompare").onclick=comparePaste;
$("metaFill").onchange=comparePaste;
$("metaText").oninput=()=>{plan=null;$("metaBuild").disabled=true};
$("metaBuild").onclick=()=>{if(plan){applyPlan(theDeck(),plan);$("metaBox").close()}};
$("metaClose").onclick=()=>$("metaBox").close();
