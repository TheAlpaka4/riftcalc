/* All cards from the database; one click adds a copy to the collection */
let allCards=[],shown=60;

const typeOf=x=>["Unit","Spell","Gear","Battlefield"].includes(x.type)?x.type:"Other";
const colorsOf=x=>(x.domains||[]).filter(n=>C[n]&&n!=="Colorless");
const owned=x=>cards.find(c=>nameKey(c.name)===nameKey(x.name));

function addFromDatabase(x){
  let c=owned(x);
  if(!c){
    const field=typeOf(x)==="Battlefield",colors=colorsOf(x);
    c={id:uid(),name:x.name,type:typeOf(x),cost:field?0:x.energy,rune:field?0:x.power,
      colors:field?[]:colors.length?colors:["Colorless"],champion:x.supertype==="Champion",
      image:x.image,description:x.text,qty:0,in:{}};
    cards.push(c);
  }
  c.qty++;saveCard(c);render();
}

function renderBrowse(){
  if(tab!=="browse")return;
  const text=$("bSearch").value.trim().toLowerCase(),color=$("bColor").value,type=$("bType").value;
  const found=allCards.filter(x=>(x.name+" "+x.text).toLowerCase().includes(text)
    &&(!color||colorsOf(x).includes(color))&&(!type||typeOf(x)===type));
  $("bCount").textContent=allCards.length?found.length+" cards"
    :onServer?"The card list isn’t loaded yet.":"Browsing needs the app to be started with the shortcut.";
  $("bList").replaceChildren(...found.slice(0,shown).map(x=>{
    const tile=el("div",undefined,"tile"),have=owned(x)?.qty||0;
    if(x.image)tile.append(thumbnail({name:x.name,image:x.image,description:x.text}));
    tile.append(el("strong",x.name),el("span","Owned: "+have),
      button("+ Add","Add "+x.name+" to your collection",()=>addFromDatabase(x)));
    return tile;
  }));
  $("bMore").hidden=found.length<=shown;
}

$("bColor").append(...Object.keys(C).filter(n=>n!=="Colorless").map(n=>new Option(n)));
["bSearch","bColor","bType"].forEach(id=>$(id).oninput=()=>{shown=60;renderBrowse()});
$("bMore").onclick=()=>{shown+=60;renderBrowse()};
$("tabBrowse").onclick=()=>{
  tab="browse";disarm();render();
  if(!allCards.length)fillFromDatabase();
};
