/** data.js — JSON katmanı. Her fetch try/catch içinde; hata olursa boş veri döner. */
window.AksanData = (() => {
  async function getJson(path, fallback) {
    try {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn(`[AksanData] ${path}:`, err.message);
      return fallback;
    }
  }

  async function loadAll() {
    const [config, discography, videos, socials] = await Promise.all([
      getJson('data/config.json', { bookingEmail: 'aksanmusic@gmail.com' }),
      getJson('data/discography.json', { albums: [] }),
      getJson('data/videos.json', []),
      getJson('data/socials.json', { streaming: [], social: [] })
    ]);
    return {
      config,
      albums: Array.isArray(discography.albums) ? discography.albums : [],
      videos: Array.isArray(videos) ? videos : [],
      socials
    };
  }

  return { loadAll };
})();
