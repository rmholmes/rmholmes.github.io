// Load timestamp and refresh images
const FORECAST_DATA_BASE = 'https://raw.githubusercontent.com/rmholmes/rmholmes.github.io/bom-forecast-data';

fetch(FORECAST_DATA_BASE + '/files/forecast_metadata.json?t=' + new Date().getTime())
  .then(r => r.json())
  .then(data => {
    if (data && data.timestamp) {
      const d = new Date(data.timestamp);
      if (isFinite(d)) {
        const el = document.getElementById('last-updated');
        if (el) {
          // Convert to Australian East Coast time (Sydney)
          const formatted = d.toLocaleString('en-AU', { 
            timeZone: 'Australia/Sydney',
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });
          
          // Get timezone abbreviation (AEST or AEDT)
          const tzName = d.toLocaleString('en-AU', { 
            timeZone: 'Australia/Sydney',
            timeZoneName: 'short'
          }).split(' ').pop();
          
          el.textContent = formatted + ' ' + tzName;

          // Flag stale data (not updated in more than 24 hours)
          const ageHours = (Date.now() - d.getTime()) / 3600000;
          if (ageHours > 24) {
            el.textContent += ' (over 24 hours ago - forecast may be out of date)';
            el.style.color = 'red';
            el.style.fontWeight = 'bold';
          }
        }
      }
    }
  })
  .catch(e => console.error('Timestamp error:', e));

// Cache bust images on load
window.addEventListener('load', function() {
  const t = new Date().getTime();
  const imgs = ['forecast-plot-katoomba', 'forecast-plot-nowra', 'forecast-plot-campbelltown'];
  imgs.forEach(id => {
    const img = document.getElementById(id);
    if (img) {
      img.src = img.src.split('?')[0] + '?t=' + t;
    }
  });
});
