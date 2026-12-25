// The same film in three formats, smallest first. The browser takes the first one it can play (_tools/pack_video.py makes them).
export const sources = (name, big, old = big) => `<source src="assets/film/${name}-${big}.av1.mp4" type='video/mp4; codecs="av01.0.${big > 1500 ? 12 : '08'}M.08"'><source src="assets/film/${name}-${big}.hevc.mp4" type='video/mp4; codecs="hvc1.2.4.L${big > 1500 ? 150 : 120}.B0"'><source src="assets/film/${name}-${old}.mp4" type="video/mp4">`;
// with several sources the failure is reported by the last one, not by the film
export const onFail = (v, fn) => v.querySelector('source:last-of-type').addEventListener('error', fn, { once: true });
