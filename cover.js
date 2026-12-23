window.readMp3Cover = async function(file) {
  try {
    const bytes = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
    if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return null;
    const tagSize = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
    let pos = 10, end = Math.min(bytes.length, tagSize + 10);
    while (pos < end - 10) {
      const id = String.fromCharCode(bytes[pos], bytes[pos+1], bytes[pos+2], bytes[pos+3]);
      const size = (bytes[pos+4] << 24) | (bytes[pos+5] << 16) | (bytes[pos+6] << 8) | bytes[pos+7];
      if (size <= 0 || pos + 10 + size > end) break;
      if (id === 'APIC') {
        let i = pos + 11, mime = '';
        while (bytes[i] !== 0 && i < pos + 10 + size) mime += String.fromCharCode(bytes[i++]);
        i += 2; while (bytes[i] !== 0 && i < pos + 10 + size) i++; i++;
        return URL.createObjectURL(new Blob([bytes.slice(i, pos + 10 + size)], { type: mime || 'image/jpeg' }));
      }
      pos += 10 + size;
    }
  } catch (e) {}
  return null;
};

window.getCoverColor = function(url, fb, cb) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i]+d[i+1]+d[i+2] > 60) { r += d[i]; g += d[i+1]; b += d[i+2]; n++; }
    cb(n ? `rgb(${Math.round(r/n)},${Math.round(g/n)},${Math.round(b/n)})` : fb);
  };
  img.src = url;
};
