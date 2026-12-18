import "./features/import.js";
import "./features/growth.js?v=2";
import "./features/guide.js";

function route(){const id=location.hash.slice(1);let current=['home','guide','import','growth'].includes(id)?id:'home';for(const el of document.querySelectorAll('.view'))el.hidden=el.id!==current;for(const a of document.querySelectorAll('nav a'))a.setAttribute('aria-current',a.hash==='#'+current?'page':'false');window.scrollTo(0,0);}
window.addEventListener('hashchange',route);route();
