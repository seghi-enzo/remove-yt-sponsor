const ALLOWED_CATEGORIES = new Set(['sponsor', 'product_placement']); // catégories à skip

async function waitForVideo() {
  return new Promise(resolve => {
    const check = setInterval(() => {
      const v = document.querySelector("video");
      if (v) {
        clearInterval(check);
        resolve(v);
      }
    }, 300);
  });
}

function getVideoId() {
  const params = new URLSearchParams(location.search);
  return params.get("v");
}

async function fetchSegments(videoId) {
  const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${videoId}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

function filterSegments(rawSegments) {
  if (!Array.isArray(rawSegments)) return [];
  return rawSegments
    .filter(s => {
      const cat = s.category || s.categories || s.type || null;
      const cats = Array.isArray(cat) ? cat : (typeof cat === 'string' ? [cat] : []);
      const allowed = cats.some(c => ALLOWED_CATEGORIES.has(c));
      if (!allowed) return false;
      if (!Array.isArray(s.segment) || s.segment.length < 2) return false;
      const [start, end] = s.segment;
      if (typeof start !== 'number' || typeof end !== 'number') return false;
      if (end <= start) return false;
      return true;
    })
    .map(s => ({ ...s, start: s.segment[0], end: s.segment[1] }))
    .sort((a, b) => a.start - b.start);
}

function skipSegment(player, s) {
  const target = Math.min(s.end + 0.05, player.duration || s.end + 0.05);
  player.currentTime = target;
}

function showSkipPrompt(player, segment) {
  if (document.getElementById("skipPrompt")) return; // éviter doublons

  const wrapper = document.createElement("div");
  wrapper.id = "skipPrompt";
  wrapper.innerHTML = `
    <div style="
      position:fixed;
      bottom:20px;
      right:20px;
      background:#222;
      color:white;
      padding:14px 18px;
      border-radius:10px;
      z-index:999999;
      font-size:14px;
      font-family:sans-serif;
      box-shadow:0 3px 10px rgba(0,0,0,0.5);
    ">
      Segment sponsor détecté.<br>
      <div style="margin-top:8px;display:flex;gap:8px;">
        <button id="skipYes" style="background:#28a745;color:white;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;">Skip</button>
        <button id="skipNo" style="background:#555;color:white;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;">Ne pas skip</button>
      </div>
    </div>
  `;

  document.body.appendChild(wrapper);

  document.getElementById("skipYes").onclick = () => {
    skipSegment(player, segment);
    wrapper.remove();
  };

  document.getElementById("skipNo").onclick = () => {
    wrapper.remove();
  };
}


async function initForVideo() {
  const { enabled, autoSkip } = await chrome.storage.sync.get({
    enabled: true,
    autoSkip: true
  });
  console.log("enabled", enabled)
  console.log("autoSkip", autoSkip)

  if (!enabled) return;

  const videoId = getVideoId();
  if (!videoId) return;

  const raw = await fetchSegments(videoId);
  const segments = filterSegments(raw);
  if (!segments.length) return;

  const player = await waitForVideo();
  let skipping = false;

  player.addEventListener("timeupdate", () => {
  const t = player.currentTime;

    for (const s of segments) {
      if (t >= s.start && t < s.end) {
        if (autoSkip) {
          // Skip immédiat
          skipSegment(player, s);
        } else {
          // Mode manuel : afficher popup si pas déjà visible
          showSkipPrompt(player, s);
        }
        // Une fois qu'on a trouvé un segment actif, on sort de la boucle
        break;
      }
    }
  });
}

// détecte le changement d'URL sur YouTube (SPA)
let lastVideoId = null;
async function watchUrl() {
  const vid = getVideoId();
  if (vid && vid !== lastVideoId) {
    lastVideoId = vid;
    initForVideo();
  }
}

if (location.pathname.startsWith("/watch"))
  initForVideo();

setInterval(watchUrl, 800);
