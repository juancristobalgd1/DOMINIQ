const install=document.getElementById("install");
let prompt;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();prompt=event;install.hidden=false;});
install.addEventListener("click",async()=>{if(!prompt)return;await prompt.prompt();prompt=null;install.hidden=true;});
window.addEventListener("appinstalled",()=>{install.hidden=true;});
if("serviceWorker" in navigator) navigator.serviceWorker.register("../sw.js").catch(console.warn);
