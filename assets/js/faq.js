// The FAQ page: the topic list follows the reader, and a link to one question opens it.
import { $$ } from './motion.js';
const toc = $$('.toc a'), groups = $$('.groups section'); let io;
const mark = es => { for (const e of es) if (e.isIntersecting) toc.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
const watch = () => { io?.disconnect(); io = new IntersectionObserver(mark, { rootMargin: `-${Math.round(innerHeight * .22)}px 0px -${Math.round(innerHeight * .76)}px 0px` }); groups.forEach(s => io.observe(s)); };
watch(); addEventListener('resize', watch);
const open = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'center', behavior: 'instant' }); } };
open(); addEventListener('hashchange', open);
