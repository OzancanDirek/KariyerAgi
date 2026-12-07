if (location.hash.startsWith('#/')) {
  location.replace(location.hash.slice(1));
}
if (new URLSearchParams(location.search).has('v')) {
  history.replaceState(null, '', location.pathname + location.hash);
}
const saved = localStorage.getItem('careerpath:language');
const initial = new URLSearchParams(location.search).get('lang') || saved || navigator.language;
function setLanguage(language) {
  const english = language.toLowerCase().startsWith('en');
  document.body.classList.toggle('en', english);
  document.documentElement.lang = english ? 'en' : 'tr';
  document.title = document.querySelector(english ? 'h1[lang=en]' : 'h1[lang=tr]').textContent + ' | Pathora';
  localStorage.setItem('careerpath:language', english ? 'en' : 'tr');
}
setLanguage(initial);
document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.language)));
