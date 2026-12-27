/* Editing a card that is already in the collection */
let editing=null;

for(const [name,value] of Object.entries(C)){
  const label=el("label",undefined,"chip"),box=el("input");
  box.type="checkbox";box.value=name;label.style.setProperty("--c",value);
  label.append(box,el("span",undefined,"dot"),name);$("eColors").append(label);
}
const eBoxes=()=>[...$("eColors").querySelectorAll("input")];

function editCard(c){
  editing=c;
  $("eName").value=c.name;$("eType").value=c.type;
  $("eCost").value=c.cost;$("eRune").value=c.rune;
  $("eChamp").checked=!!c.champion;$("eDesc").value=c.description||"";
  eBoxes().forEach(b=>b.checked=c.colors.includes(b.value));
  $("eFields").hidden=isField(c);
  $("eError").textContent="";
  $("editor").showModal();
}

$("editForm").onsubmit=e=>{
  e.preventDefault();
  const c=editing,name=$("eName").value.trim(),description=$("eDesc").value.trim();
  const colors=eBoxes().filter(b=>b.checked).map(b=>b.value);
  if(!name)return;
  if(cards.some(x=>x!==c&&isField(x)===isField(c)&&nameKey(x.name)===nameKey(name))){
    $("eError").textContent="You already have another card with this name.";return;
  }
  if(!isField(c)&&colors.length>2){$("eError").textContent="Choose at most two colors.";return}
  const renamed=nameKey(name)!==nameKey(c.name);
  // A new name gets the new card's picture and text from the database.
  if(renamed)c.image="";
  c.description=renamed&&description===(c.description||"")?"":description;
  c.name=name;
  if(!isField(c)){
    Object.assign(c,{type:$("eType").value,cost:+$("eCost").value,rune:+$("eRune").value,
      colors:colors.length?colors:["Colorless"],champion:$("eChamp").checked});
  }
  saveCard(c);$("editor").close();render();
  if(renamed)fillFromDatabase();
};
$("eCancel").onclick=()=>$("editor").close();
