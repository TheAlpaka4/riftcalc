/* Switches between the list and large card pictures */
function setGallery(on){
  document.body.classList.toggle("gallery",on);
  $("gallery").setAttribute("aria-pressed",on);
  try{localStorage.setItem("riftgallery",on?"1":"")}catch(e){}
}
let galleryOn=false;
try{galleryOn=!!localStorage.getItem("riftgallery")}catch(e){}
setGallery(galleryOn);
$("gallery").onclick=()=>setGallery(!document.body.classList.contains("gallery"));
