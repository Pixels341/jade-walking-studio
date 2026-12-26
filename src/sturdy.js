/**
 * Opens a picture of a model in a second way when the browser refuses the first, so that no part of a person or a car stays white.
 * On a computer whose disk is almost full, Chrome does not hand out large pictures from memory ("Failed to fetch"), but an image element still opens them. On a busy computer trying again helps.
 */
export function sturdy(loader, tries = 5, wait = 300) {
  loader.register((parser) => {
    const L = parser.textureLoader, load = L.load;
    const byElement = (url) => new Promise((done, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(() => done(im), no) : done(im)); im.onerror = () => no(Error('This picture could not be opened.')); im.src = url; });
    L.load = function (url, ok, progress, fail, left = tries - 1) {
      return load.call(this, url, ok, progress, (e) => {
        const again = () => { if (left > 0) setTimeout(() => this.load(url, ok, progress, fail, left - 1), wait); else fail?.(e); };
        if (this.isImageBitmapLoader) byElement(url).then(ok, again); else again();
      });
    };
    return { name: 'JADE_sturdy' };
  });
  return loader;
}
