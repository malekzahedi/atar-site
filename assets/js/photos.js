// Where the garment pictures of the product screens live.
const I = new URL('../product/img/', import.meta.url).href;
export const photo = { front: I + 'oat.webp', back: I + 'back.webp', label: I + 'label.webp', cuffs: I + 'cuff.webp', seams: I + 'seam.webp', stain: I + 'stain.webp', sage: I + 'sage.webp', navy: I + 'navy.webp', rust: I + 'rust.webp' };

let sheet;
// the product screens have their own stylesheet; it comes with the first screen
export const productCSS = () => sheet ||= new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../product/product.css', import.meta.url).href; l.onload = l.onerror = () => ok(); document.head.append(l); });
