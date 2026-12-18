const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

// page routes
// home page
app.get('/', (req, res) => {
  res.sendFile('public/home.html', { root: __dirname });
});

// explore page
app.get('/explore', (req, res) => {
  res.sendFile('public/explore.html', { root: __dirname });
});

// about page
app.get('/about', (req, res) => {
  res.sendFile('public/about.html', { root: __dirname });
});

// getting upcoming launches
app.get('/api/launches/upcoming', async (req, res) => {
  console.log('Attempting to get upcoming launches');

  const { data, error } = await supabase.from('launches').select().gte('net', new Date().toISOString()).order('net', {ascending: true}).limit(15);
  // .gte - launches that are after now (no past launches)
  // .order (soonest is first)

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

// POST/customer route to favorite launch route - writes to the DB (rubric requirment)
app.post('/api/favorites', async (req, res) => {
  console.log('Attempting to add Favorite');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const launchId = req.body.launch_id;

  if (!launchId) {
    console.log('launch_id is missing');
    res.statusCode = 400;
    res.json({
      message: 'launch_id is required',
    });
    return;
  }

// the insert
  const { data, error } = await supabase
    .from('favorites')
    .insert([
      {
        launch_id: launchId,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.get('/api/favorites', async (req, res) => {
  console.log('Attempting to get all Favorites');

  const { data, error } = await supabase
    .from('favorites')
    .select('id, created_at, launch_id, launches(name, net, provider, status)')
    .order('created_at', { ascending: false });

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve favorites',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

// adding routes for app
app.delete('/api/favorites/:id', async (req, res) => {
  console.log(`Attempting to remove Favorite ${req.params.id}`);

  const { error } = await supabase.from('favorites').delete().eq('id', req.params.id);

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occured when attempting to remove the favorite',
    });
  } else {
    res.json({message: 'Removed' });
  }
});

// syncing the launch library to supabase db
app.post('/api/sync', async (req, res) => {
  console.log('Attempting to sync launches from launch library 2');

  // ll2 (limit: 15 reqs per hour)
  const baseUrl = 'https://ll.thespacedevs.com';

  let launches;
  try {
    const upcomingResponse = await fetch(`${baseUrl}/2.3.0/launches/upcoming/?limit=50`);
    const previousResponse = await fetch(`${baseUrl}/2.3.0/launches/previous/?limit=100`);

    if (!upcomingResponse.ok || !previousResponse.ok) {
      throw new Error('Launch library did not respond. may be limited by rate, try again later');
    }

    const upcoming = await upcomingResponse.json();
    const previous = await previousResponse.json();
    launches = [...upcoming.results, ...previous.results];
  } catch (err) {
    console.log(`Error: ${err.message}`);
    res.statusCode = 502;
    res.json({message: err.message });
    return;
  }

  // turn each launch from library to match to the supabase launch table
  const rows = launches.map((l) => ({
    id: l.id,
    name: l.name,
    net: l.net,
    status: l.status?.name,
    provider: l.launch_service_provider?.name,
    rocket: l.rocket?.configuration?.full_name,
    pad_name: l.pad?.name,
    latitude: l.pad?.latitude,
    longitude: l.pad?.longitude,
    image: l.image?.image_url,
    description: l.mission?.description,
  }));

  // doesnt remove duplicates
  // const { data, error } = await supabase.from('launches').upsert(rows).select();

  const uniqueRows = rows.filter((row,index) => rows.findIndex((r) => r.id === row.id) === index);
  const { data, error } = await supabase.from('launches').upsert(uniqueRows).select();


  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occured when attempting to save launches',
    });
  } else {
    console.log(`Saved ${data.length} launches`);
    res.json({message: `Synced ${data.length} launches` });
  }
});

// past launches route for explore page of app
app.get('/api/launches/previous', async (req, res) => {
  console.log('Attempting to get previous launches');

  const { data, error } = await supabase.from('launches').select().lt('net', new Date().toISOString()).order('net', { ascending: false });

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occured when attempting to retrieve previous launches',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});

module.exports = app;
