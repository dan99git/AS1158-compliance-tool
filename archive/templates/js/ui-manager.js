// Sidebar header
document.querySelector('.sidebar-header').textContent = 'Loaded Files';

// Tabs
document.getElementById('stats-content').innerHTML = renderStats(luminaire);
document.getElementById('geometry-content').innerHTML = renderGeometry(luminaire);
document.getElementById('lamps-content').innerHTML = renderLamps(luminaire);
document.getElementById('intensities-content').innerHTML = renderIntensities(luminaire);

// Polar chart
renderPolarChart(luminaire);

// Show tabbed content
document.querySelector('.tabs-container').style.display = 'flex';

function renderStats(luminaire) {
    // Placeholder for stats
    return `<table><tr><td>File Name</td><td>${luminaire.fileName || '-'}</td></tr>
        <tr><td>Type</td><td>${luminaire.type || '-'}</td></tr>
        <tr><td>Lumens</td><td>${luminaire.lumens || '-'}</td></tr>
        <tr><td>Manufacturer</td><td>${luminaire.manufacturer || '-'}</td></tr></table>`;
}

function renderGeometry(luminaire) {
    // Placeholder for geometry
    return `<div>Width: ${luminaire.width || '-'} mm<br>Height: ${luminaire.height || '-'} mm<br>Length: ${luminaire.length || '-'}</div>`;
}

function renderLamps(luminaire) {
    // Placeholder for lamps
    return `<div>Number of lamps: ${luminaire.lamps?.length || '-'}<br>${luminaire.lamps?.map(l => l.type).join(', ') || ''}</div>`;
}

function renderIntensities(luminaire) {
    // Placeholder for intensities
    return `<div>Max cd: ${luminaire.maxCd || '-'}<br>Min cd: ${luminaire.minCd || '-'}</div>`;
}

function renderPolarChart(luminaire) {
    // Call visualization.js to render chart
    if (window.visualization && luminaire.intensities) {
        window.visualization.renderPolarChart('polar-chart', luminaire.intensities);
    }
}