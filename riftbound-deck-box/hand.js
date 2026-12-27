/* Test hand: draw 4, then swap up to 2 cards once */
const HAND=4,SWAPS=2;
let pile=[],hand=[],picked=new Set(),swapped=false;

function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

const deckCards=()=>cards.filter(c=>c.in[current]);

// The chosen champion starts outside the deck, so one copy is left out.
function newHand(){
  const champion=$("champion").value;
  pile=shuffle(deckCards().flatMap(c=>Array(c.in[current]-(c.id===champion?1:0)).fill(c)));
  hand=pile.splice(0,HAND);picked=new Set();swapped=false;
  renderHand();
}

function renderHand(){
  $("handCards").replaceChildren(...hand.map((c,i)=>{
    const b=el("button",undefined,"handCard");b.type="button";
    b.setAttribute("aria-pressed",picked.has(i));b.setAttribute("aria-label",c.name+", cost "+c.cost);
    if(c.image){const img=el("img");img.src=c.image;img.alt="";b.append(img)}
    b.append(el("strong",c.name),el("span","Cost "+c.cost+", rune cost "+c.rune));
    b.onclick=()=>{
      if(swapped)return;
      if(picked.has(i))picked.delete(i);else if(picked.size<SWAPS)picked.add(i);
      renderHand();
    };
    return b;
  }));
  $("handInfo").textContent=!hand.length?"This deck has no cards to draw."
    :pile.length+" cards left. "+(swapped?"Mulligan used.":"Click up to 2 cards to swap.");
  $("mulligan").disabled=swapped||!picked.size;
  $("draw").disabled=!pile.length;
}

$("handBtn").onclick=()=>{
  const d=decks.find(x=>x.id===current);
  $("champion").replaceChildren(new Option("No chosen champion",""),
    ...deckCards().filter(isChampion).map(c=>new Option(c.name,c.id)));
  $("champion").value=cards.some(c=>c.id===d.champion&&c.in[current])?d.champion:"";
  newHand();$("handBox").showModal();
};
$("champion").onchange=e=>{
  const d=decks.find(x=>x.id===current);
  d.champion=e.target.value;saveDeck(d);newHand();
};
$("mulligan").onclick=()=>{
  // Draw the replacements first, then put the swapped cards at the bottom.
  const old=[];
  for(const i of picked){if(!pile.length)break;old.push(hand[i]);hand[i]=pile.shift()}
  pile.push(...shuffle(old));picked=new Set();swapped=true;renderHand();
};
$("draw").onclick=()=>{if(pile.length){hand.push(pile.shift());renderHand()}};
$("newHand").onclick=newHand;
$("handClose").onclick=()=>$("handBox").close();

// Clicking beside these boxes closes them.
for(const id of ["editor","handBox"]){
  $(id).onclick=e=>{
    if(e.target!==$(id))return;
    const r=$(id).getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$(id).close();
  };
}
