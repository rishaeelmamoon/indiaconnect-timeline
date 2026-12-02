const http = require('http');
const fs = require('fs');
const path = require('path');

const SERVER_PORT = 3001;

// 1. Server-Side Validation 
const verifyDataIntegrity = (jsonData) => {
    if (!jsonData || !Array.isArray(jsonData.historical_events)) return false;
    return jsonData.historical_events.every(record => {
        return typeof record.year === 'string' && /^\d{4}$/.test(record.year) &&
               typeof record.title === 'string';
    });
};

const server = http.createServer((request, response) => {
    
    // --- API: Get History (GET) ---
    if (request.url === '/api/get-history' && request.method === 'GET') {
        try {
            const fileContent = fs.readFileSync('./data.json', 'utf8');
            const jsonContent = JSON.parse(fileContent);

            if (verifyDataIntegrity(jsonContent)) {
                response.writeHead(200, { 'Content-Type': 'application/json' });
                response.end(fileContent);
            } else {
                throw new Error("Data structure mismatch");
            }
        } catch (error) {
            response.writeHead(500, { 'Content-Type': 'application/json' });
            response.end(JSON.stringify({ error: 'Server Data Error' }));
        }
        return;
    }

    // API: Submit Feedback 
    if (request.url === '/api/submit-feedback' && request.method === 'POST') {
        let body = '';
        request.on('data', chunk => {
            body += chunk.toString();
        });
        request.on('end', () => {
            console.log("New Feedback Received:", body); 
            
            response.writeHead(200, { 'Content-Type': 'application/json' });
            response.end(JSON.stringify({ message: 'Feedback received successfully' }));
        });
        return;
    }

    //  Static File Handling 
    let filePath = '.' + (request.url === '/' ? '/index.html' : request.url);
    const ext = path.extname(filePath);
    
    const mimeTypes = { 
        '.html': 'text/html', 
        '.js': 'text/javascript', 
        '.css': 'text/css', 
        '.json': 'application/json',
        '.jpg': 'image/jpeg', 
        '.png': 'image/png'
    };

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                fs.readFile('./404.html', (error, page) => {
                    response.writeHead(404, { 'Content-Type': 'text/html' });
                    response.end(page || '404 Not Found');
                });
            } else {
                response.writeHead(500);
                response.end('Server Error: ' + err.code);
            }
        } else {
            response.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain' });
            response.end(content, 'utf-8');
        }
    });
});

server.listen(SERVER_PORT, () => {
    console.log(`IndiaConnect Server running at http://localhost:${SERVER_PORT}/`);
});