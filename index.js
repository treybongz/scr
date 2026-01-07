const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const ollama = require('ollama').default;
const db = require('./database'); 

const app = express();
const PORT = 3000;

// 1. HOME PAGE
app.get('/', (req, res) => {
    const videos = db.getVideos(); 
    let html = `<html><head><style>
        body { background: #121212; color: white; font-family: sans-serif; padding: 20px; }
        .search-box { background: #1e1e1e; padding: 20px; border-radius: 10px; margin-bottom: 30px; border: 1px solid #333; }
        input { padding: 10px; width: 300px; border-radius: 5px; border: 1px solid #444; background: #000; color: white; }
        button { padding: 10px 20px; background: #ff9900; border: none; border-radius: 5px; font-weight: bold; cursor: pointer; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 20px; }
        .card { background: #1e1e1e; padding: 10px; border-radius: 8px; border: 1px solid #333; }
        img { width: 100%; height: 150px; object-fit: cover; border-radius: 4px; }
        a { color: #ff9900; text-decoration: none; font-weight: bold; }
    </style></head><body>
        <h1>🔥 AI Video Aggregator</h1>
     // Add this inside your HTML <body> after the search form:
<div class="search-box" style="display: flex; gap: 10px;">
    <form action="/scrape" method="GET">
        <input type="text" name="q" placeholder="Search...">
        <select name="site" style="padding: 10px; background: black; color: white;">
            <option value="pornhub">Pornhub</option>
            <option value="redtube">RedTube</option>
            <option value="xvideos">XVideos</option>
        </select>
        <button type="submit">Scrape Channel</button>
    </form>
    
    <a href="/tv-channel" target="_blank">
        <button style="background: #e50914;">📺 SURF CHANNELS</button>
    </a>
</div>
        <div class="grid">`;

    videos.forEach(v => {
        html += `<div class="card">
            <img src="${v.thumbnail || 'https://via.placeholder.com/150'}" alt="thumb">
            <p>${v.title}</p>
            <a href="${v.url}" target="_blank">Watch Video</a>
        </div>`;
    });

    html += `</div></body></html>`;
    res.send(html);
});

// 2. SCRAPE ROUTE
app.get('/scrape', async (req, res) => {
    try {
        const query = req.query.q || 'random';
        const site = req.query.site || 'pornhub'; // Default channel
        let targetUrl, selectors;

        // Channel Logic
        if (site === 'redtube') {
            targetUrl = `https://www.redtube.com/?search=${encodeURIComponent(query)}`;
            selectors = { item: '.video_thumb', title: '.video_title a', link: '.video_title a', img: 'img' };
        } else if (site === 'xvideos') {
            targetUrl = `https://www.xvideos.com/?k=${encodeURIComponent(query)}`;
            selectors = { item: '.mozaique .thumb-block', title: 'p.title a', link: 'p.title a', img: 'img' };
        } else {
            targetUrl = `https://www.pornhub.com/video/search?search=${encodeURIComponent(query)}`;
            selectors = { item: 'ul#videoSearchResult li.pcVideoListItem', title: 'span.title a', link: 'span.title a', img: 'img' };
        }

        const response = await axios.get(targetUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        const $ = cheerio.load(response.data);
        const videoElements = $(selectors.item).toArray();

        for (let i = 0; i < Math.min(videoElements.length, 3); i++) {
            const el = videoElements[i];
            const title = $(el).find(selectors.title).text().trim();
            let link = $(el).find(selectors.link).attr('href');
            const thumb = $(el).find(selectors.img).attr('src');

            if (link && title) {
                // Ensure link is full URL
                if (!link.startsWith('http')) {
                    const domain = new URL(targetUrl).origin;
                    link = domain + link;
                }

                // AI Analysis
                const aiMsg = await ollama.chat({
                    model: 'dolphin-llama3:8b', 
                    messages: [{ role: 'user', content: `Describe this title in 5 words: ${title}` }],
                });
                
                db.saveVideo(`${site.toUpperCase()}: ${title} | AI: ${aiMsg.message.content}`, link, thumb);
            }
        }
        res.redirect('/');
    } catch (e) {
        res.status(500).send("Error: " + e.message);
    }
});


app.get('/tv-channel', (req, res) => {
    const videos = db.getVideos();
    if (videos.length === 0) return res.send("No channels found. Scrape some content first!");
    
    // Pick a random video from the database
    const randomVideo = videos[Math.floor(Math.random() * videos.length)];
    
    // Redirect to the video URL
    res.redirect(randomVideo.url);
});

// 3. LISTEN (Keep this at the very bottom)
app.listen(PORT, () => console.log(`🚀 Live at http://localhost:${PORT}`));