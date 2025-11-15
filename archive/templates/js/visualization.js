export function renderPolarChart(canvasId, intensities) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const maxCd = Math.max(...intensities);
    // Dynamic rings: 1-2-5 scaling
    const rings = getDynamicRings(maxCd);
    // Draw rings
    rings.forEach((r, i) => {
        const radius = (r / maxCd) * (w / 2 * 0.85);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = '#bbb';
        ctx.stroke();
        // Ring label
        ctx.fillStyle = '#444';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(r + ' cd', cx + radius + 5, cy);
    });
    // Draw angular lines and labels
    for (let angle = 0; angle < 360; angle += 15) {
        const rad = angle * Math.PI / 180;
        const x = cx + Math.cos(rad) * (w / 2 * 0.85);
        const y = cy + Math.sin(rad) * (h / 2 * 0.85);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.strokeStyle = '#ccc';
        ctx.stroke();
        // Label
        if (angle % 30 === 0) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rad);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#222';
            ctx.font = '11px sans-serif';
            ctx.fillText(angle + '°', 0, 0);
            ctx.restore();
        }
    }
    // Plot intensities
    ctx.beginPath();
    intensities.forEach((cd, i) => {
        const angle = (i / intensities.length) * 2 * Math.PI;
        const radius = (cd / maxCd) * (w / 2 * 0.85);
        const x = cx + Math.cos(angle - Math.PI / 2) * radius;
        const y = cy + Math.sin(angle - Math.PI / 2) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#0077cc';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Legend
    const legend = document.getElementById('polar-legend');
    if (legend) legend.innerHTML = '<span style="color:#0077cc">●</span> Values in cd';
}

function getDynamicRings(maxCd) {
    // 1-2-5 scaling
    const rings = [];
    let step = Math.pow(10, Math.floor(Math.log10(maxCd)));
    let v = step;
    while (v < maxCd) {
        rings.push(Math.round(v));
        if (v * 2.5 < maxCd) v *= 2.5;
        else if (v * 2 < maxCd) v *= 2;
        else v *= 1.25;
    }
    rings.push(Math.round(maxCd));
    return rings;
}