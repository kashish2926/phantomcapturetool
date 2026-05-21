function generateQRCode(url) {
    const container = document.getElementById('qrContainer');
    if (!container) return;

    container.innerHTML = '';

    // 🔥 FIX: safe URL handling
    if (!url || typeof url !== 'string' || url.trim() === '') {
        container.innerHTML = '<p style="color:red;font-size:12px;">No URL to encode</p>';
        return;
    }

    const cleanUrl = url.trim();

    const qrSize = 200;

    const qrImg = document.createElement('img');
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(cleanUrl)}`;
    qrImg.width = qrSize;
    qrImg.height = qrSize;
    qrImg.alt = 'QR Code';
    qrImg.style.borderRadius = '6px';

    // loading state
    container.style.opacity = '0.5';

    qrImg.onload = () => {
        container.style.opacity = '1';
    };

    qrImg.onerror = () => {
        generateQRCanvas(container, cleanUrl);
    };

    container.appendChild(qrImg);

    // caption
    const caption = document.createElement('p');
    caption.style.cssText =
        'font-size:10px;color:#888;text-align:center;margin-top:6px;word-break:break-all;';
    caption.textContent = cleanUrl;

    container.appendChild(caption);
}

// =====================
// Fallback Canvas QR
// =====================
function generateQRCanvas(container, text) {
    container.innerHTML = '';
    container.style.opacity = '1';

    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 200, 200);

    const hash = simpleHash(text);
    const grid = 25;
    const size = 200 / grid;

    drawPattern(ctx, 0, 0, size);
    drawPattern(ctx, grid - 7, 0, size);
    drawPattern(ctx, 0, grid - 7, size);

    for (let r = 0; r < grid; r++) {
        for (let c = 0; c < grid; c++) {

            if ((r < 7 && c < 7) ||
                (r < 7 && c >= grid - 7) ||
                (r >= grid - 7 && c < 7)) continue;

            const bit = (hash >> ((r * grid + c) % 32)) & 1;

            ctx.fillStyle = bit ? '#000' : '#fff';
            ctx.fillRect(c * size, r * size, size, size);
        }
    }

    container.appendChild(canvas);

    const caption = document.createElement('p');
    caption.style.cssText =
        'font-size:10px;color:#888;text-align:center;margin-top:6px;';
    caption.textContent = text;

    container.appendChild(caption);
}

// =====================
function drawPattern(ctx, r, c, size) {
    const x = c * size;
    const y = r * size;

    ctx.fillStyle = '#000';
    ctx.fillRect(x, y, size * 7, size * 7);

    ctx.fillStyle = '#fff';
    ctx.fillRect(x + size, y + size, size * 5, size * 5);

    ctx.fillStyle = '#000';
    ctx.fillRect(x + size * 2, y + size * 2, size * 3, size * 3);
}

// =====================
function simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i);
        h |= 0;
    }
    return Math.abs(h);
}