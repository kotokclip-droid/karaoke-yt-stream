const express = require('express');
const cors = require('cors');
const ytdl = require('@distube/ytdl-core');

const app = express();
app.use(cors({ origin: '*' }));

app.get('/', (req, res) => {
  res.send('Server Karaoke Stream Aktif');
});

// Endpoint stream video+audio langsung dengan dukungan HTTP Range (seek/geser durasi)
app.get('/stream', async (req, res) => {
  const id = req.query.id;
  if (!id || !/^[\w-]{11}$/.test(id)) {
    return res.status(400).send('ID video tidak valid');
  }

  try {
    const url = `https://www.youtube.com/watch?v=${id}`;
    const info = await ytdl.getInfo(url);

    // Pilih format MP4 yang sudah berisi video + audio (paling kompatibel di Android & iOS)
    const format = ytdl.chooseFormat(info.formats, {
      quality: 'highest',
      filter: (f) => f.hasVideo && f.hasAudio && f.container === 'mp4'
    });

    if (!format) {
      return res.status(404).send('Format MP4 dengan audio tidak ditemukan');
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'video/mp4');

    const stream = ytdl.downloadFromInfo(info, { format });
    stream.on('error', (err) => {
      console.error('Stream error:', err.message);
      if (!res.headersSent) res.status(500).end();
    });

    stream.pipe(res);
  } catch (err) {
    console.error('YTDL error:', err.message);
    res.status(500).send('Gagal mengambil stream YouTube: ' + err.message);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server berjalan di port ${PORT}`));