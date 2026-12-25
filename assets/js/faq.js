// The FAQ page: the topic list follows the reader, and a link to one question opens it.
import { $$ } from './motion.js';
const toc = $$('.toc a'), io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) toc.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }, { rootMargin: '-22% 0px -76% 0px' });
for (const s of $$('.groups section')) io.observe(s);
const open = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'center', behavior: 'instant' }); } };
open(); addEventListener('hashchange', open);
