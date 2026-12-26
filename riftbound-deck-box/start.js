/* Loads saved data when the page opens (load this last) */
function ready(msg){$("status").textContent=msg;$("app").hidden=false;render()}
// Lets you take decks saved in the browser over to data.json.
function offerDownload(){
  const b=el("button","Download data.json");
  b.onclick=()=>{
    const a=el("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify({decks,cards},null,2)],{type:"application/json"}));
    a.download="data.json";
    a.click();
  };
  $("status").after(b);
}
// Closes the tab, or says so, when the server stops.
function watchServer(){
  const link=new EventSource("alive");
  link.onerror=()=>{
    link.close();
    setTimeout(()=>{
      window.close();
      $("app").hidden=true;
      $("status").textContent="Deck Box has stopped. You can close this tab.";
    },500);
  };
}
async function loadFile(){
  watchServer();
  try{
    const r=await fetch("data.json",{cache:"no-store"});
    if(r.ok){const saved=await r.json();decks=saved.decks;cards=saved.cards}
    else if(r.status!==404)throw new Error();
    ready("Decks are saved in data.json.");
    fillFromDatabase();
  }catch(e){$("status").textContent="Couldn’t read data.json. Check the file, then reload."}
}
function local(){
  if(onServer)return loadFile();
  try{
    const saved=JSON.parse(localStorage.getItem("riftbox"));
    if(saved){decks=saved.decks;cards=saved.cards}
    else{decks=JSON.parse(localStorage.getItem("riftdecks"))||[];migrate()}
    ready("Decks are saved in this browser.");
    if(!window.claude)offerDownload();
  }catch(e){$("status").textContent="Couldn’t read your saved decks."}
}
(async()=>{
  if(!window.claude?.use)return local();
  const fail=()=>{$("status").textContent="Couldn’t load your decks. Reopen the page to try again."};
  try{
    const db=await claude.use("db"),user=await claude.use("user");
    if(!db||!user)return local();
    col=db.collection("data/users/"+await user.id());
    col.onSnapshot(s=>{
      if(pending)return;
      const all=s.docs.map(x=>({...copy(x.data()),id:x.id}));
      decks=all.filter(x=>x.kind!=="card");
      cards=all.filter(x=>x.kind==="card");
      if(!s.metadata.fromCache)migrate();
      ready("Saved to your account.");
    },fail);
  }catch(e){fail()}
})();
