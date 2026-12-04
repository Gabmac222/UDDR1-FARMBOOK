(() => {
  'use strict';

  const maxBytes = 48 * 1024;
  const prefix = 'data:image/jpeg;base64,';
  const unreadable = 'Could not read this photo. Choose a JPEG, PNG or WebP image.';

  function isValid(url) {
    if (typeof url !== 'string' || url.length > prefix.length + 4 * Math.ceil(maxBytes / 3) ||
        !url.startsWith(prefix + '/9j/')) return false;
    const body = url.slice(prefix.length);
    return body.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(body) &&
      atob(body.slice(-8)).endsWith('\xff\xd9');
  }

  // Check dimensions before handing a large or mislabeled file to the image decoder.
  async function imageHeader(file) {
    let view = new DataView(await file.slice(0, 512 * 1024).arrayBuffer());
    if (view.byteLength < 30) throw new Error(unreadable);
    const u8 = i => view.getUint8(i);
    const u16 = i => view.getUint16(i);
    const u32 = i => view.getUint32(i);
    if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && u32(12) === 0x49484452) {
      return ['image/png', u32(16), u32(20)];
    }
    if (u32(0) === 0x52494646 && u32(8) === 0x57454250) {
      const chunk = u32(12);
      if (chunk === 0x56503858) {
        const u24le = i => u8(i) + (u8(i+1) << 8) + (u8(i+2) << 16);
        return ['image/webp', 1 + u24le(24), 1 + u24le(27)];
      }
      if (chunk === 0x5650384c && u8(20) === 0x2f) {
        const bits = view.getUint32(21, true);
        return ['image/webp', 1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
      }
      if (chunk === 0x56503820 && u8(23) === 0x9d && u16(24) === 0x012a) {
        return ['image/webp', view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
      }
    }
    if (u16(0) === 0xffd8) {
      let offset = 2;
      while (offset + 9 < file.size) {
        // Some camera images have large embedded EXIF previews before the frame header.
        if (offset + 9 >= view.byteLength) view = new DataView(await file.arrayBuffer());
        if (u8(offset++) !== 0xff) break;
        while (offset < view.byteLength && u8(offset) === 0xff) offset++;
        if (offset + 8 >= view.byteLength) break;
        const marker = u8(offset++);
        const length = u16(offset);
        if (length < 2 || marker === 0xda || marker === 0xd9) break;
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return ['image/jpeg', u16(offset + 5), u16(offset + 3)];
        }
        offset += length;
      }
    }
    throw new Error(unreadable);
  }

  // Some system JPEG encoders add EXIF even to a new canvas. Keep codec segments
  // and scan data, removing application metadata and comments from our own encode.
  async function withoutMetadata(jpeg) {
    const bytes = new Uint8Array(await jpeg.arrayBuffer());
    const parts = [];
    let start = 0, offset = 2;
    while (offset + 4 < bytes.length && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xda) {
        parts.push(bytes.subarray(start));
        return new Blob(parts, {type:'image/jpeg'});
      }
      const size = (bytes[offset + 2] << 8) + bytes[offset + 3];
      if (size < 2 || offset + 2 + size > bytes.length) break;
      const end = offset + 2 + size;
      if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) {
        parts.push(bytes.subarray(start, offset));
        start = end;
      }
      offset = end;
    }
    throw new Error(unreadable);
  }

  async function prepare(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error(unreadable);
    if (file.size > 12 * 1024 * 1024) throw new Error('Choose a photo under 12 MB.');
    const [type, width, height] = await imageHeader(file);
    if (!width || !height) throw new Error(unreadable);
    if (width * height > 32_000_000 || Math.max(width, height) > 16000) {
      throw new Error('This photo is too large. Choose a smaller image or a screenshot.');
    }

    const url = URL.createObjectURL(file.slice(0, file.size, type));
    const image = new Image();
    const canvas = document.createElement('canvas');
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error(unreadable));
        image.src = url;
      });
      // The browser applies camera orientation when drawing the image to canvas.
      for (const longEdge of [640, 480, 320]) {
        const scale = Math.min(1, longEdge / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext('2d', {alpha:false});
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.82, 0.60, 0.42]) {
          const thumbnail = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
          if (!thumbnail) throw new Error(unreadable);
          if (thumbnail.size > maxBytes) continue;
          const clean = await withoutMetadata(thumbnail);
          const data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error(unreadable));
            reader.readAsDataURL(clean);
          });
          if (isValid(data)) return data;
        }
      }
      throw new Error('Could not make a small copy. Try another photo.');
    } finally {
      URL.revokeObjectURL(url);
      canvas.width = canvas.height = 1;
      image.removeAttribute('src');
    }
  }

  window.FarmbookListingPhotos = {prepare, isValid};
})();
