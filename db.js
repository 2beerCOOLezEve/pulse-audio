const DB_NAME = 'PulseAudioDB';
const STORE_NAME = 'tracks';

function openPulseDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

window.saveTrackToDB = async function(trackObj, audioBlob, coverBlob = null) {
  const db = await openPulseDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id: trackObj.id,
      title: trackObj.title,
      artist: trackObj.artist,
      icon: trackObj.icon,
      color: trackObj.color,
      audioBlob: audioBlob,
      coverBlob: coverBlob
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

window.deleteTrackFromDB = async function(id) {
  const db = await openPulseDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).delete(id);
};

window.loadAllTracksFromDB = async function() {
  const db = await openPulseDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const saved = (req.result || []).map(item => ({
        id: item.id,
        title: item.title,
        artist: item.artist,
        icon: item.icon,
        color: item.color,
        isSaved: true,
        coverUrl: item.coverBlob ? URL.createObjectURL(item.coverBlob) : null,
        url: URL.createObjectURL(item.audioBlob)
      }));
      resolve(saved);
    };
  });
};
