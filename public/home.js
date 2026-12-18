// js for the home page
// Components: next launch + countdown till, upcoming launches, refresh data, favorite launches
// all data should come from the supabase backend with fetch()

// track of countdown timer and keeps ids that user has saved
let countdownTimer;
let savedLaunchIds = [];

/*  Helpers */

// this will make text safe to put inside innerHTML
function escapeHtml(text) {
    return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// function to turn date time into formatted "Sun, Dec 20, 2026, 10:00 PM"
function formatDate(dateString) {
    if (!dateString) {
        return 'Date TBD';
    }
    return new Date(dateString).toLocaleString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

// green badge for "Go" - successful, red means failed, and gray is other
function badgeClass(status) {
    if (!status) return '';
    if (status.includes('Go') || status.includes('Success')) return 'go';
    if (status.includes('Fail') || status.includes('Hold')) return 'hold';
    return '';
}

//message for under "Next Launch"
function showMessage(text) {
    const messageBox = document.getElementById('message');
    messageBox.hidden = false;
    messageBox.textContent = text;
}

/* Next launch and countdown section */

function showNextLaunch(launch) {
    const box = document.getElementById('next-launch');

    if (!launch) {
        box.innerHTML = '<p class = "muted"> No upcoming launches saved yet. Click <strong>Refresh data</strong> to load them </p>';
        return;
    }

    let image = '';
    if (launch.image) {
        image = `<img src="${launch.image}" alt="${launch.name}" />`;
    }

    // cards html with launch data
    box.innerHTML = `
    <div class = "next-card">
        <div>
            <div class="next-label"> Next up</div>
            <h2>${escapeHtml(launch.name)}</h2>
            <span class="badge ${badgeClass(launch.status)}">${launch.status || 'Unknown'}</span>
            
            <div id="countdown" class="countdown"></div>

            <dl class = "facts">
                <dt> Launch Time </dt> <dd>${formatDate(launch.net)}</dd>
                <dt>Rocket</dt> <dd>${launch.rocket || 'Unknown'}</dd>
                <dt>Provider</dt> <dd>${launch.provider || 'Unknown'}</dd>
                <dt>Launch pad</dt><dd>${launch.pad_name || 'Unknown'}</dd>
            </dl>

            <p class ="muted">${launch.description || 'No mission description yet.'}</p>
        </div>
        ${image}
    </div>`;

    startCountdown(launch.net);
}

function startCountdown(launchTime) {
    clearInterval(countdownTimer);
    
    //launch time in milliseconds
    const target = new Date(launchTime).getTime();

    function updateCountdown() {
        const msLeft = target - Date.now();

        if (msLeft <= 0 ) {
            document.getElementById('countdown').innerHTML = '<div><strong> Launch time reached </strong></div>';
            clearInterval(countdownTimer);
            return;
        }

        // break out ms to days, hours, min, sec
        const days = Math.floor(msLeft / 86400000);
        const hours = Math.floor((msLeft % 86400000) / 3600000);
        const minutes = Math.floor((msLeft % 3600000) / 60000);
        const seconds = Math.floor((msLeft % 60000) / 1000);

        document.getElementById('countdown').innerHTML = `
            <div><strong>${days}</strong><span>days</span></div>
            <div><strong>${hours}</strong><span>hrs</span></div>
            <div><strong>${minutes}</strong><span>min</span></div>
            <div><strong>${seconds}</strong><span>sec</span></div>
        `;
    }

    updateCountdown();
    countdownTimer = setInterval(updateCountdown, 1000);
}

// upcoming launches
function showUpcoming(launches) {
    const list = document.getElementById('upcoming-list');

    if(launches.length === 0) {
        list.innerHTML = '<p class="muted"> Nothing else scheduled yet. </p>';
        return;
    }

    list.innerHTML = launches.map((launch) => {
        const isSaved = savedLaunchIds.includes(launch.id);
        const image = launch.image ? `<img src="${escapeHtml(launch.image)}" alt="" loading="lazy" />` : '';

        return `
            <article class="card launch-card">
                ${image}
                <div class="body">
                    <h3>${escapeHtml(launch.name)}</h3>
                    <div class="muted">${escapeHtml(formatDate(launch.net))}</div>
                    <div class="muted">${escapeHtml(launch.provider || '')}</div>
                    <div class="row">
                        <span class="badge ${badgeClass(launch.status)}">${escapeHtml(launch.status || 'Unknown')}</span>
                        <button class="button-23 small ${isSaved ? 'saved' : ''}" onclick="saveFavorite('${launch.id}')"
                            title="${isSaved ? 'Saved' : 'Save this launch'}" ${isSaved ? 'disabled' : ''}>
                            ${isSaved ? '★' : '☆'}
                        </button>
                    </div>
                </div>
            </article>`;
    })
    .join('');
}

// fetch call #1: get /api/launches/upcoming (from supabase db)
async function loadLaunches() {
    const response = await fetch('/api/launches/upcoming');
    const launches = await response.json();

    if (!response.ok) {
        document.getElementById('next-launch').innerHTML =
        '<p>' + launches.message + '</p>';
        return;
    }

    // Soonest launch
    showNextLaunch(launches[0]);
    // All the ones after it
    showUpcoming(launches.slice(1));
}

// Saved launches (for favorites)
// Fetch call #2: GET /api/favorites (read from db)
async function loadFavorites() {
    const list = document.getElementById('favorites-list');
    const response = await fetch('/api/favorites');
    const favorites = await response.json();

    if (!response.ok) {
        list.innerHTML = '<li>' + favorites.message + '</li>';
        return;
    }

    savedLaunchIds = favorites.map((favorite) => favorite.launch_id);

    if (favorites.length === 0) {
        list.innerHTML = '<li class="muted">No saved launches yet. Click ☆ on a launch to save it.</li>';
        return;
    }

    list.innerHTML = '';

    favorites.forEach((favorite) => {
        const launch = favorite.launches;

        list.innerHTML += `
            <li>
                <span><strong>${launch.name}</strong> <span class="muted"> - ${formatDate(launch.net)}</span></span>
                <button class="button-23 small" onclick="removeFavorite(${favorite.id})">Remove</button>
            </li>
        `;
    });
}

// fetch call 3 - post /api/favorites to the database for the table
async function saveFavorite(launchId) {
    const response = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ launch_id: launchId}),
    });

    if (!response.ok) {
        const result = await response.json();
        showMessage(result.message);
        return;
    }

    await loadFavorites();
    await loadLaunches();
}

// fetch call 4 - delete /api/favorites/ the id
async function removeFavorite(favoriteId) {
    const response = await fetch('/api/favorites/' + favoriteId, { method: 'DELETE', });

    if (!response.ok) {
        const result = await response.json();
        showMessage(result.message);
        return;
    }

    await loadFavorites();
    await loadLaunches();
}

// refresh button timeee
// fetch call 5: post /api/sync (getting new data from LL2)
async function refreshData() {
    const button = document.getElementById('refresh-btn');
    button.disabled = true;
    button.textContent = 'Refreshing...';

    const response = await fetch('/api/sync', { method: 'POST' });
    const result = await response.json();
    showMessage(result.message);

    button.disabled = false;
    button.textContent = 'Refresh data';
    await loadLaunches();
}

// make it start when the page loads
window.onload = async () => {
    document.getElementById('refresh-btn').addEventListener('click', refreshData);

    await loadFavorites(); // first so the filled star shows it is already a favorite
    await loadLaunches();
};
