/* Ezyron · arranque: la intro del punto solo sale en la primera visita de la sesión.
 * Se salta si ya se vio, si se llega a un ancla (#contacto…), con movimiento reducido o con ?snap (capturas). */
(function(){
  var seen=false;try{seen=sessionStorage.getItem('ezyron_intro')==='1'}catch(e){}
  var skip=seen||location.hash.length>1||/[?&]snap/.test(location.search)||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(skip){var l=document.getElementById('loader');if(l)l.remove();}
  else document.documentElement.classList.add('loading');
})();
