// 1:28 a.m. here we go 
// explore page:
// map of launch pads - leaflet
// charts of launches per company - chart.js
// charts of success vs fails - chart.js

Chart.defaults.color = '#c2cbe2';
Chart.defaults.borderColor = '#4a5576';


// get launches from server when page opens
async function loadExplorePage() {
    const response = await fetch('/api/launches/previous');
    const launches = await response.json();

    if(!response.ok) {
        document.getElementById('summary').textContent = launches.message;
        return;
    }

    // refresh data if its empty
    if (launches.length === 0) {
        document.getElementById('summary').textContent = 'No launches saved yet. Go to Home Page & Click "Refresh Data". ';
        return;
    }

    document.getElementById('summary').textContent = 'Based on the ' + launches.length + ' most recent launches in our database.';

    showMap(launches);
    showProviderChart(launches);
    showRocketChart(launches);
}

// map of launch pads - leaflet
function showMap(launches) {
    const map = L.map('map').setView([25,0], 2);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	maxZoom: 19,
	attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    const pads = {};

    launches.forEach((launch) => {
        if (launch.latitude == null || launch.longitude == null) {
            return;
        }

        if (pads[launch.pad_name] === undefined) {
            pads[launch.pad_name] = {
                latitude: launch.latitude,
                longitude: launch.longitude,
                count: 0,
            };
        }

        // add one to launch count
        pads[launch.pad_name].count = pads[launch.pad_name].count +1;
    });

    // drawing circle for each pad
    const allPadLocations = [];

    for (const padName in pads) {
        const pad = pads[padName];

        // pads with more launches = bigger size
        const circleSize = Math.min(5+Math.sqrt(pad.count) * 3, 25);

        L.circleMarker([pad.latitude, pad.longitude], {
            radius: circleSize,
            color: '#ff8a3d',
            fillColor: '#ff8a3d',
            fillOpacity: 0.65,
            weight: 1,
        })
            .addTo(map)
            //text pop up for circles
            .bindPopup('<strong>' + padName + '</strong><br>' + pad.count + ' recent launches');

        // remember the locations
        allPadLocations.push([pad.latitude, pad.longitude]);  
    }

    // zoom so every circle can be seen
    if (allPadLocations.length > 0) {
        map.fitBounds(allPadLocations, {padding: [ 30,30], maxZoom: 5});
    }
}


// chart for how many launches per company - chart.js
function showProviderChart(launches) {
    const counts = {};

    launches.forEach((launch) => {
        const provider = launch.provider || 'Unknown';

        if (counts[provider] === undefined) {
            counts[provider] = 0;
        }
        counts[provider] = counts[provider] + 1;
    });

    // get company names, sort from most to few launches
    const providerNames = Object.keys(counts).sort((a,b) => counts[b] - counts[a]);

    const launchCounts = providerNames.map((name) => counts[name]);

    //draw chart
    new Chart(document.getElementById('provider-chart'), {
        type: 'bar',
        data: {
            labels: providerNames,
            datasets: [
                {
                    label: 'Launches',
                    data: launchCounts,
                    backgroundColor: '#bee9ff',
                },
            ],
        },
        options: {
            // fit company name
            indexAxis: 'y',
            maintainAspectRatio: false,
            plugins: {legend: { display: false } },
        },
    });
}

// success vs fails chart - chart.js
function showRocketChart(launches) {
    const rockets = {};

    launches.forEach((launch) => {
        const status = launch.status || '';
        const succeeded = status.includes('Success');
        const failed = status.includes('Fail');

        if (!launch.rocket || (!succeeded && !failed)) {
            return;
        }

        // first time for rocket, start counts at 0
        if (rockets[launch.rocket] === undefined) {
            rockets[launch.rocket] = { successes: 0, failures: 0};
        }

        // add 1 to counts
        if (succeeded) {
            rockets[launch.rocket].successes = rockets[launch.rocket].successes +1;
        } else {
            rockets[launch.rocket].failures = rockets[launch.rocket].failures +1;
        }
    });

    // sort from most to fewest launches, keep top 6
    const rocketNames = Object.keys(rockets).sort((a,b) => {
        const totalA = rockets[a].successes + rockets[a].failures;
        const totalB = rockets[b].successes + rockets[b].failures;
        return totalB - totalA;
    })
    .slice(0,6);

    //draw chart
    new Chart(document.getElementById('rocket-chart'), {
        type: 'bar',
        data: {
            labels: rocketNames,
            datasets: [
                {
                    label: 'Successful',
                    data: rocketNames.map((name) => rockets[name].successes),
                    backgroundColor: '#88d0af'
                },
                {
                    label: 'Failed',
                    data: rocketNames.map((name) => rockets[name].failures),
                    backgroundColor: '#ff5d6c',
                },
            ],
        },
        options: {
            indexAxis: 'y',
            maintainAspectRatio: false,
            scales: {
                x: { stacked: true},
                y: { stacked: true},
            },
        },
    });
}

// loads when page is loaded
window.onload = loadExplorePage;