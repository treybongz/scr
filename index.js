const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const db = require('./database'); 

const app = express();
const PORT = 3000;

// HOME PAGE - SHOWS THE DATABASE CONTENT
app.get('/', (req, res) => {
    const videos = db.getVideos(); 
    let html = `<html><head><style>
        body { background: #121212; color: white; font-family: sans-serif; padding: 20px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 20px; }
        .card { background: #1e1e1e; padding: 10px; border-radius: 8px; border: 1px solid #333; }
        img { width: 100%; border-radius: 4px; }
        a { color: #ff9900; text-decoration: none; font-weight: bold; }
    </style></head><body>
        <h1>🔥 Aggregator</h1>
        <a href="/scrape" style="background:#ff9900; color:black; padding:10px; border-radius:5px;">Scrape New Videos</a>
        <div class="grid">`;

    videos.forEach(v => {
        html += `<div class="card">
            <img src="${v.thumbnail || 'https://via.placeholder.com/300x160'}">
            <p>${v.title}</p>
            <a href="${v.url}" target="_blank">Watch Now →</a>
        </div>`;
    });

    html += `</div></body></html>`;
    res.send(html);
});

// SCRAPE ROUTE - FETCHES NEW DATA
app.get('/scrape', async (req, res) => {
    try {
        const response = await axios.get('https://www.bing.com/videos/search?q=trailers', {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const $ = cheerio.load(response.data);
        
        $('div.mc_vtvc').each((i, el) => {
            const title = $(el).find('strong').text() || $(el).find('.title').text();
            const link = $(el).find('a').attr('href');
            const thumb = $(el).find('img').attr('src');
            
            if (link && title) {
                const fullLink = link.startsWith('http') ? link : 'https://www.bing.com' + link;
                db.saveVideo(title, fullLink, thumb); 
            }
        });
        res.redirect('/'); 
    } catch (e) {
        res.send("Error: " + e.message);
    }
});

app.listen(PORT, () => console.log(`🚀 Live at http://localhost:${PORT}`));