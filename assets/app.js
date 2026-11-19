(function(){
  var t=document.querySelector('.nav-toggle'),n=document.querySelector('.nav-links');
  if(t&&n){t.addEventListener('click',function(){
    var open=n.classList.toggle('open');t.setAttribute('aria-expanded',open?'true':'false');
  });}
  var f=document.getElementById('diag-form');
  if(f){f.addEventListener('submit',function(e){
    e.preventDefault();
    var d=new FormData(f);
    var msg='DIAGNOSTIC\nNom : '+(d.get('nom')||'')+'\nActivite : '+(d.get('activite')||'')+
      '\nVille : '+(d.get('ville')||'')+'\nBesoin : '+(d.get('besoin')||'')+
      '\nDetail : '+(d.get('detail')||'');
    window.location.href='https://wa.me/22664555112?text='+encodeURIComponent(msg);
  });}
})();
