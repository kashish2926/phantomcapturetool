document.addEventListener('DOMContentLoaded', function () {
    initTemplateSelection();
    initGenerateButton();
    initCapturedData();
    initTunnelControls();
});

// ==========================
// TEMPLATE SELECTION
// ==========================
function initTemplateSelection() {
    const templates = document.querySelectorAll('.template-card');
    const selectedInput = document.getElementById('selectedTemplate');

    if (!templates.length || !selectedInput) return;

    templates.forEach(card => {
        card.addEventListener('click', function () {
            templates.forEach(c => c.classList.remove('active'));
            this.classList.add('active');

            const template = this.dataset.template;
            selectedInput.value = template;
        });
    });
}

// ==========================
// TUNNEL CONTROLS
// ==========================
function initTunnelControls() {
    const tunnelSelect = document.getElementById('tunnelService');
    if (!tunnelSelect) return;
    
    tunnelSelect.addEventListener('change', async function() {
        const tunnelType = this.value;
        const port = document.getElementById('serverPort')?.value || '8080';
        const statusEl = document.getElementById('tunnelStatus');
        
        if (tunnelType === 'local') {
            if (statusEl) statusEl.innerText = 'Local network only';
            return;
        }
        
        if (statusEl) statusEl.innerText = `Starting ${tunnelType}...`;
        
        try {
            const response = await fetch('/api/start-tunnel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: tunnelType, port: parseInt(port) })
            });
            
            const data = await response.json();
            
            if (data.success) {
                if (statusEl) {
                    statusEl.innerText = `${tunnelType.toUpperCase()} active: ${data.url}`;
                    statusEl.style.color = '#00ff88';
                }
                // Store URL for later use
                window.currentTunnelUrl = data.url;
            } else {
                if (statusEl) {
                    statusEl.innerText = `Error: ${data.error}`;
                    statusEl.style.color = '#ff4444';
                }
            }
        } catch (err) {
            if (statusEl) {
                statusEl.innerText = `Error: ${err.message}`;
                statusEl.style.color = '#ff4444';
            }
        }
    });
}

// ==========================
// GENERATE BUTTON
// ==========================
function initGenerateButton() {
    const btn = document.getElementById('generateBtn');
    if (!btn) return;

    btn.addEventListener('click', async function () {
        const template = document.getElementById('selectedTemplate').value;
        const port = document.getElementById('serverPort')?.value || '8080';
        const tunnel = document.getElementById('tunnelService').value;

        if (!template) {
            alert("Select a template first!");
            return;
        }

        let publicUrl = '';

        if (tunnel === 'local') {
            // Local IP use karo
            const ip = prompt("Enter your local IP address:");
            if (!ip) return;
            publicUrl = `http://${ip}:${port}/capture/${template.toLowerCase()}`;
        } else if (window.currentTunnelUrl) {
            // Tunnel URL use karo (ngrok/cloudflared/serveo)
            publicUrl = `${window.currentTunnelUrl}/capture/${template.toLowerCase()}`;
        } else {
            // Fallback: server se generate karo
            try {
                const response = await fetch(`/generate-campaign?platform=${template}&tunnel=${tunnel}&port=${port}`);
                const data = await response.json();
                if (data.success) {
                    publicUrl = data.phishing_url;
                }
            } catch (err) {
                alert("Error generating campaign: " + err.message);
                return;
            }
        }

        // Show results
        document.getElementById('results').style.display = 'block';
        document.getElementById('phishingUrl').value = publicUrl;

        generateQRCode(publicUrl);

        const statusEl = document.getElementById('serverStatus');
        if (statusEl) {
            statusEl.innerText = `Running | ${tunnel.toUpperCase()} | ${publicUrl}`;
        }
    });
}

// ==========================
// QR GENERATOR
// ==========================
function generateQRCode(url) {
    const container = document.getElementById('qrContainer');
    if (!container) return;

    container.innerHTML = '';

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

    container.style.opacity = '0.5';

    qrImg.onload = () => {
        container.style.opacity = '1';
    };

    qrImg.onerror = () => {
        generateQRCanvas(container, cleanUrl);
    };

    container.appendChild(qrImg);

    const caption = document.createElement('p');
    caption.style.cssText = 'font-size:10px;color:#888;text-align:center;margin-top:6px;word-break:break-all;';
    caption.textContent = cleanUrl;

    container.appendChild(caption);
}

// ==========================
// FALLBACK CANVAS QR
// ==========================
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
    caption.style.cssText = 'font-size:10px;color:#888;text-align:center;margin-top:6px;';
    caption.textContent = text;

    container.appendChild(caption);
}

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

function simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i);
        h |= 0;
    }
    return Math.abs(h);
}

// ==========================
// CAPTURE DATA
// ==========================
function initCapturedData() {
    const el = document.getElementById('captureCount');
    if (el) el.innerText = "0";
}

// ==========================
// COPY FUNCTION
// ==========================
function copyText(id) {
    const el = document.getElementById(id);
    if (!el) return;
    navigator.clipboard.writeText(el.value).then(() => {
        alert('Copied!');
    }).catch(() => {
        // Fallback
        el.select();
        document.execCommand('copy');
    });
}