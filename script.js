const $ = (s, root=document) => root.querySelector(s);
const menuToggle = $('.menu-toggle'), nav = $('.nav');
menuToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'✕':'☰'});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='☰'}));
$('#year').textContent = new Date().getFullYear();

// Navigasi "Hubungi Kami" hanya menggulir ke footer; CTA Instagram berada di dalam footer.
document.querySelectorAll('[data-scroll-footer]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const footer = document.getElementById('hubungi-kami-footer');
    if (footer) footer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = '☰';
  });
});
