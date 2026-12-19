# Rocket Tracker

**Application:** [https://377-final-rocket-tracker.vercel.app/](https://377-final-rocket-tracker.vercel.app/)

## Description

Rocket launches have become a weekly norm in today's world. There are launches several times a week, from a variety of companies and in various places around the world. The information about these launches are scattered across different company websites, news outlets, social media apps, and each source differs on its launch focus. There is a need for a resource that shows the bigger picture: what launches are upcoming, where launches are happening frequently, what companies are dominating the market, and how reliable each rocket is.

Rocket Tracker is the resource to bring launch information together in one place:

- **Home Page:** a live countdown to the next upcoming launch, providing its rocket, company, launch pad, description, and an image.
Below the countdown is a number of cards detailing upcoming launches. Users have the ablity to save launches as "favorite" by clicking on the ☆ button. The launches saved are able to be view in the "Your Saved Launches" list at the bottom of the home screen.

- **Explore Page:** A map of launch pads located around the world. The circles indicating pads are sized based on the number of launches. Additionally, there is a chart of launches by provider, and a chart of successful vs. failed launches for the most-flown rockets.

- **About Page:** Discusses the problem that Rocket Tracker aims to solve, who the application was developed for, and where the data used in the application is coming from.

The intended users include science teachers, space enthusiasts, and science journalists. The data used in Rocket Tracker comes from the [Launch Library 2 API](https://thespacedevs.com/llapi) by The Space Devs and is stored in a Supabase database.

## Description of Target Browsers
Rocket Tracker is desgined for current versions of these **Desktop** browsers:
- Google Chrome
- Apple Safari (macOS)
- Mozilla Firefox
- Microsoft Edge

The pages are able to be loaded on a mobile device on a browser, but the layout may not be displayed properly as the layout was designed for desktop screens. A fully mobile-friendly interface is currently planned for a future release. 

## Link to Developer Manual
See the [Developer Manual](#developer-manual) below for reference. 

---------------------------------------------------------------------

# Developer Manual
There is also a Developer Manual that devs who are talking over Rocket Tracker can use as reference when familiarizing themselving with its architecture. It assumes you have proficiency in JavaScript, Node.js, and calling API's from the web.

## How the System Works

```
Browser (HTML/JS/CSS in public folder)
                ↓
            fetch('/api/...')
                ↓
Express Server (index.js)              → POST /api.sync → Launch
Launch Library 2 API        
                ↓
Supabase database(launches, favorites, and tables)
```

- **Front End:** HTML, JS, & JS in the public folder within the project. The browser is not calling the library or anythign directly, it uses its own api routes.

- **Back End:** One express app in index.js. It reads and writes the Supabase and calls the LL2 library

- **Database:** Supabase stores a copy of the launch data so the API does not have to call it so many times". Launch Library has a limit of 15 rrequest

- ** Getting New Data*:* the **Refresh** button on the Home page calls `POST/api/sync`. The server then ffetches new data from the Launch Library 2 & saves them to the Supabase

- **Front-end Libraries:**
    - [Leaflet](https://leafletjs.com/): Used for the launch pad map on the Explore Page
    - [Chart.js](https://www.chartjs.org/): Used for the Rockets by Provider & Successes vs Failures Charts on the Explore Page


### Project Structure

```text
377-final-rocket-tracker/
├── public/                 # Everything that the Browser can load
│   └── about.html          # About page
│   ├── explore.html        # Explore Page
│   ├── explore.js          # Explore functionality: Map & Charts
│   ├── home.html           # Home Page
│   ├── home.js             # Home Functionality: Countdown, Cards, Saved launches, Refresh
│   ├── rocket.png           # Reusable Rocket Pixel Image for About Page
│   └── style.css            # Styling for All Pages
├── docs/                    # Source code
│   └── README.md            # This file
├── .env/                    # Supabase URL & Key
├── .index.js/               # Routing & API endpoints
├── package.json/            # npm Scripts & Dependencies
├── vercel.json/             # Vercel Deployment Information

```
            
## Installation

### Requirements
 
- [Node.js](https://nodejs.org/)
- A free [Supabase](https://supabase.com/) account
- Git
 
### 1. Get the code and install dependencies
 
```bash
git clone https://github.com/sofiaithomas/377-final-rocket-tracker.git
cd 377-final-rocket-tracker
npm install
```
 
`npm install` reads `package.json` and installs everything needed, including `express`, `@supabase/supabase-js`, `body-parser`, `dotenv`, and `nodemon`.
 
### 2. Create the database tables
 
Create a new Supabase project. Then, in **Table Editor**, create these two tables. Turn **off** Row Level Security for both.
 
**Table: `launches`** (one row per launch)
 
| Column | Type | Notes |
|---|---|---|
| `id` | `text` | **Primary key.** The launch ID from Launch Library 2 |
| `name` | `text` | Launch name, e.g. "Falcon 9 Block 5 \| Starlink Group 15-21" |
| `net` | `timestamptz` | Scheduled launch time ("no earlier than") |
| `status` | `text` | e.g. "Go for Launch", "Launch Successful", "Launch Failure" |
| `provider` | `text` | Company or agency, e.g. "SpaceX" |
| `rocket` | `text` | Rocket name, e.g. "Falcon 9 Block 5" |
| `pad_name` | `text` | Launch pad name |
| `latitude` | `float8` | Launch pad location |
| `longitude` | `float8` | Launch pad location |
| `image` | `text` | Image URL |
| `description` | `text` | Mission description |
 
**Table: `favorites`** (one row per saved launch)
 
| Column | Type | Notes |
|---|---|---|
| `id` | `int8` | **Primary key**, generated automatically |
| `created_at` | `timestamptz` | Set automatically when a launch is saved |
| `launch_id` | `text` | **Unique.** Foreign key to `launches.id` |
 
The foreign key from `favorites.launch_id` to `launches.id` is required. It lets `GET /api/favorites` include each saved launch's name and date.
 
### 3. Add your Supabase keys
 
In the project's main folder (next to `index.js`), create a file named `.env`:
 
```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-supabase-key
```
 
Find both values in Supabase under **Project Settings → API**. The `.env` file is listed in `.gitignore` and must never be committed to Git or pubicly available.
 
## Running the Application
 
### On your computer
 
```bash
npm start
```
 
This starts the server with `nodemon`, which restarts it automatically whenever a file is saved. Open **http://localhost:3000** in a browser.
 
The database starts empty, so click **Refresh data** on the Home page once to load launches.
 
### On Vercel
 
1. Push the code to GitHub.
2. In [Vercel](https://vercel.com/), choose **Add New → Project** and import the repository. `vercel.json` sends every request to `index.js`.
3. Under **Settings → Environment Variables**, add `SUPABASE_URL` and `SUPABASE_KEY` with the same values as your `.env` file. The `.env` file is not on GitHub, so Vercel needs these to reach the database.
4. Deploy. After that, every push to the main branch redeploys automatically.
 
## Running Tests
 
There are no automated tests yet, but there are several able to test by hand:
 
1. Run `npm start`.
2. Open each `GET` endpoint in a browser, for example http://localhost:3000/api/launches/upcoming, and check that it returns JSON.
3. Test the `POST` and `DELETE` endpoints with Insomnia, or by using the app: Refresh data, ☆ to save, Remove.
 
 
## API Reference
 
All endpoints return JSON. When something goes wrong, they return `{ "message": "..." }` with an error status code, and the full error is printed in the terminal.
 
| Method | Endpoint | What it does | Used by |
|---|---|---|---|
| `GET` | `/api/launches/upcoming` | Reads upcoming launches from the database | Home page |
| `GET` | `/api/launches/previous` | Reads past launches from the database | Explore page |
| `POST` | `/api/sync` | Gets launches from Launch Library 2 and saves them to the database | Home page, **Refresh data** button |
| `GET` | `/api/favorites` | Reads saved launches from the database | Home page |
| `POST` | `/api/favorites` | Saves a launch to the database | Home page, **☆** button |
| `DELETE` | `/api/favorites/:id` | Removes a saved launch | Home page, **Remove** button |
 
### `GET /api/launches/upcoming`
 
Returns launches whose launch time (`net`) is after the current time, soonest first. The Home page shows the first one as the "Next launch" with a countdown and the rest as cards.
 
**Example response:**
```json
[
  {
    "id": "3cdb9dee-b5cb-406c-bbd1-06a219930fb7",
    "name": "Falcon 9 Block 5 | Starlink Group 15-21",
    "net": "2026-12-19T16:35:00+00:00",
    "status": "Go for Launch",
    "provider": "SpaceX",
    "rocket": "Falcon 9 Block 5",
    "pad_name": "Space Launch Complex 40",
    "latitude": 28.5618571,
    "longitude": -80.577366,
    "image": "https://...",
    "description": "A batch of satellites for the Starlink mega-constellation..."
  }
]
```
 
### `GET /api/launches/previous`
 
Returns every launch in the database whose launch time is before the current time, most recent first. It uses the same format as `/api/launches/upcoming`. The Explore page uses it for the map and both charts.
 
### `POST /api/sync`
 
Calls the external **Launch Library 2** API twice:
 
- `https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=50`
- `https://ll.thespacedevs.com/2.3.0/launches/previous/?limit=100`
 
It converts each launch into a row matching the `launches` table, removes duplicates, and saves them with an **upsert**. An upsert adds new launches and updates ones already in the table, so clicking Refresh again never creates duplicates.
 
**Request body:** none
 
**Example response:**
```json
{ "message": "Synced 149 launches" }
```
 
**Errors:**
- `502`: Launch Library 2 didn't respond, usually because the 15-requests-per-hour limit was reached
- `500`: saving to the database failed
 
During development, you can change `baseUrl` in this route to `https://lldev.thespacedevs.com`. That's a development server with no rate limit, but its data can be weeks old.
 
### `GET /api/favorites`
 
Returns saved launches, newest first. Each one includes the launch's name, time, provider, and status from the `launches` table.
 
**Example response:**
```json
[
  {
    "id": 1,
    "created_at": "2026-12-18T05:02:34.699186+00:00",
    "launch_id": "3cdb9dee-b5cb-406c-bbd1-06a219930fb7",
    "launches": {
      "name": "Falcon 9 Block 5 | Starlink Group 15-21",
      "net": "2026-12-19T16:35:00+00:00",
      "provider": "SpaceX",
      "status": "Go for Launch"
    }
  }
]
```
 
### `POST /api/favorites`
 
Saves a launch to the `favorites` table.
 
**Request body:**
```json
{ "launch_id": "3cdb9dee-b5cb-406c-bbd1-06a219930fb7" }
```
 
**Response:** the new row from the `favorites` table.
 
**Errors:**
- `400`: `launch_id` is missing
- `500`: the save failed, for example because the launch is already saved or doesn't exist
 
### `DELETE /api/favorites/:id`
 
Removes the saved launch with that `id`. For example, `DELETE /api/favorites/1`.
 
**Response:** `{ "message": "Removed" }`
 
### Page Routes
 
| Route | Page |
|---|---|
| `/` | `public/home.html` |
| `/explore` | `public/explore.html` |
| `/about` | `public/about.html` |
 
## Known Bugs and Limitations
 
- **Rate limit:** Launch Library 2 allows 15 requests per hour without an API key, and each Refresh uses 2. The limit is shared by everyone using the same server, so too many Refresh clicks show an error until the hour resets. Launches already in the database keep working in the meantime.
- **Data only updates when someone clicks Refresh:** if a launch is delayed or scrubbed, the site shows the old time until the next Refresh.
- **Limited history:** each sync saves only the 100 most recent past launches, so the Explore page charts reflect the last few months, not each rocket's full history.
- **Favorites are shared:** there are no user accounts, so every visitor sees and changes the same saved list.
- **Row Level Security is off** on both tables. The app depends on the Supabase key staying private on the server, in `.env` and Vercel's settings.
- **Mobile layout:** the pages work on phones, but the layout isn't fully designed for small screens.
 
## Roadmap
 
1. **Automatic data refresh** Calling `/api/sync` on a schedule, as planned in the original proposal.
2. **Historical data:** load several years of past launches to add a "launches per year, by providers" chart.
3. **Filters** on the Home page by provider, rocket, and country.
4. **"Watch webcast" button** on the next launch, using webcast links from Launch Library 2.
5. **Help page** with usage tips and common questions.
6. **Classroom mode:** a full-screen countdown for projecting in a classroom.
7. **"Last synced" time** in the footer of every page.
8. **Automated tests** for the API routes.
9. **Mobile-friendly layout.**
