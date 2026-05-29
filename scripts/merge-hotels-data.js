const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const targetPath = path.join(root, 'hotels-data.json');
const sourcePath = path.join(root, 'hotels2.json');

const target = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
const source = fs.existsSync(sourcePath)
  ? JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
  : {hotels: []};

const byId = new Map();

for (const hotel of target.hotels || []) {
  byId.set(String(hotel.id || hotel.hotel_id), hotel);
}

for (const hotel of source.hotels || []) {
  byId.set(String(hotel.id || hotel.hotel_id), hotel);
}

const merged = {
  hotels: Array.from(byId.values()),
  deals: target.deals || [],
  popularSearches: target.popularSearches || [],
  reservations: target.reservations || []
};

fs.writeFileSync(targetPath, `${JSON.stringify(merged, null, 2)}\n`);
