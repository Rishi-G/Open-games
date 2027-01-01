// Only in the Android app: the back button and saving photos.
document.addEventListener('DOMContentLoaded',()=>{if(!window.AndroidApp)return;const sd=$('sd');sd.textContent='Save';sd.hidden=false;sd.removeAttribute('download');
  sd.addEventListener('click',e=>{e.preventDefault();AndroidApp.savePhoto($('si').src)});const t=document.querySelector('#shot small');if(t)t.textContent='Save puts the picture in your gallery'});
window.appBack=()=>{if(!G.ready)return 0;const open=!$('shot').hidden||!$('res').hidden||!$('map').hidden||page||garage||photo.on;if(!open&&!playing)return 0;window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return 1};
