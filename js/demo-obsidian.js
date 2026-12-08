/* Demo ObsidianUI en ezyron.com */
(function(){
  'use strict';
  if (!window.OK) return;
  document.querySelectorAll('[data-text-reel]').forEach(function(el){ OK.textReel(el, { speed: .5 }); });
  // las dos puertas del cierre dejan elegido el tipo de proyecto en el formulario
  document.querySelectorAll('.c-split [data-kind]').forEach(function(a){
    a.addEventListener('click', function(){
      var r = document.querySelector('.lf-kind input[value="' + a.getAttribute('data-kind') + '"]');
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  });
  // en la guía, "Dos puertas" lleva al final del cierre, donde ya se ven
  var g = document.querySelector('[data-demo2]');
  if (g) g.addEventListener('click', function(e){ e.preventDefault(); var c = document.getElementById('cierre'); scrollTo({ top: c.offsetTop + c.offsetHeight - innerHeight, behavior: 'smooth' }); });
})();
