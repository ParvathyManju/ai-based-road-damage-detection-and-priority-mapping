const presets = [
  {
    title: "NH-45 Bypass (Near GH)",
    gps: "10.8050° N, 78.6856° E",
    lat: 10.8050,
    lng: 78.6856,
    roadType: "1.35",
    zoneBonus: "15",
    baseSeverity: 58,
    damageCode: "D40",
    damageName: "Deep Pothole Cluster",
    confidence: 96,
    cost: 18500,
    scene: "potholes",
    boxes: [
      { x: 135, y: 215, w: 165, h: 78, label: "D40 Pothole 96%", color: "#f43f5e" },
      { x: 350, y: 240, w: 130, h: 60, label: "D40 Pothole 89%", color: "#f43f5e" }
    ]
  },
  {
    title: "Main Bazaar Arterial Rd",
    gps: "10.8265° N, 78.6932° E",
    lat: 10.8265,
    lng: 78.6932,
    roadType: "1.20",
    zoneBonus: "8",
    baseSeverity: 52,
    damageCode: "D20",
    damageName: "Alligator Fatigue Cracking",
    confidence: 91,
    cost: 24000,
    scene: "alligator",
    boxes: [
      { x: 165, y: 185, w: 305, h: 120, label: "D20 Alligator Crack 91%", color: "#f59e0b" }
    ]
  },
  {
    title: "Thuvakudi Industrial Link",
    gps: "10.7612° N, 78.8124° E",
    lat: 10.7612,
    lng: 78.8124,
    roadType: "1.00",
    zoneBonus: "0",
    baseSeverity: 48,
    damageCode: "D00",
    damageName: "Longitudinal Linear Crack",
    confidence: 88,
    cost: 7500,
    scene: "linear",
    boxes: [
      { x: 255, y: 165, w: 115, h: 160, label: "D00 Linear Crack 88%", color: "#facc15" }
    ]
  }
];

let defects = [
  { id: "RD-1042", submittedBy: "Citizen", photoName: "nh45_pothole.jpg", location: "Chennai Bypass — Kollidam Approach", lat: 10.8482, lng: 78.7045, code: "D40", type: "Severe Pothole", confidence: 97, score: 94, cost: 22000, status: "OPEN" },
  { id: "RD-1043", submittedBy: "Citizen", photoName: "bazaar_crack.jpg", location: "Bharathidasan Salai — Cantonment", lat: 10.7985, lng: 78.6812, code: "D20", type: "Alligator Cracking", confidence: 92, score: 84, cost: 31000, status: "OPEN" },
  { id: "RD-1044", submittedBy: "Citizen", photoName: "thillai_nagar.jpg", location: "Thillai Nagar Hospital Zone", lat: 10.8221, lng: 78.6829, code: "D40", type: "Utility Cut Pothole", confidence: 94, score: 81, cost: 14500, status: "OPEN" },
  { id: "RD-1045", submittedBy: "Citizen", photoName: "srirangam_rd.jpg", location: "Srirangam Ammamandapam Rd", lat: 10.8540, lng: 78.6938, code: "D10", type: "Transverse Cracking", confidence: 87, score: 68, cost: 11000, status: "OPEN" },
  { id: "RD-1046", submittedBy: "Citizen", photoName: "kk_nagar.jpg", location: "KK Nagar Ring Road", lat: 10.7745, lng: 78.6890, code: "D00", type: "Longitudinal Crack", confidence: 85, score: 45, cost: 8000, status: "OPEN" },
  { id: "RD-1047", submittedBy: "Citizen", photoName: "bus_stand.jpg", location: "Central Bus Stand Entry", lat: 10.7972, lng: 78.6865, code: "D40", type: "Pothole Cluster", confidence: 95, score: 89, cost: 19000, status: "RESOLVED" }
];

let currentRole = null;
let currentUser = "";
let authTab = "USER";
let activePresetIndex = 0;
let uploadedImageObj = null;
let uploadedImageName = "No photo uploaded yet";
let liveCoords = null;
let pickedCoords = null;
let pickedMarker = null;
let currentFilter = "ALL";
let map = null;
let markersLayer = null;

function ensureUserUploadDetailsBox() {
  if (document.getElementById("user-upload-details")) return;
  const canvas = document.getElementById("visionCanvas");
  if (!canvas || !canvas.parentElement) return;

  const box = document.createElement("div");
  box.id = "user-upload-details";
  box.className = "mt-2 bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-xs space-y-1 hidden";
  box.innerHTML = `
    <div class="flex items-center justify-between">
      <span class="text-slate-400">Uploaded Image:</span>
      <span id="detail-photo-name" class="font-mono text-amber-300 truncate max-w-[220px]">No photo uploaded yet</span>
    </div>
    <div class="flex items-center justify-between">
      <span class="text-slate-400">Address:</span>
      <span id="detail-address" class="text-slate-200 truncate max-w-[220px]">Not entered</span>
    </div>
    <div class="flex items-center justify-between">
      <span class="text-slate-400">GPS Status:</span>
      <span id="detail-gps" class="font-mono text-sky-300">Default (Tiruchirappalli)</span>
    </div>
  `;
  canvas.parentElement.insertAdjacentElement("afterend", box);
}

function updateUserUploadDetails() {
  ensureUserUploadDetailsBox();
  const box = document.getElementById("user-upload-details");
  if (!box) return;
  box.classList.toggle("hidden", currentRole !== "USER");

  const addr = document.getElementById("address-input")?.value.trim() || "Not entered";
  const lat = document.getElementById("manual-lat")?.value;
  const lng = document.getElementById("manual-lng")?.value;

  document.getElementById("detail-photo-name").textContent = uploadedImageName;
  document.getElementById("detail-address").textContent = addr;
  document.getElementById("detail-gps").textContent =
    lat && lng ? `${lat}, ${lng}` : "Default (Tiruchirappalli)";
}

function switchAuthTab(role) {
  authTab = role;
  const userTab = document.getElementById("tab-user");
  const adminTab = document.getElementById("tab-admin");
  const nameWrap = document.getElementById("user-name-wrap");
  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-password");
  const errEl = document.getElementById("login-error");

  errEl.classList.add("hidden");

  if (role === "USER") {
    userTab.className = "py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 transition cursor-pointer";
    adminTab.className = "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer";
    nameWrap.classList.remove("hidden");
    emailInput.value = "user@roadguard.in";
    passInput.value = "user123";
  } else {
    adminTab.className = "py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 transition cursor-pointer";
    userTab.className = "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer";
    nameWrap.classList.add("hidden");
    emailInput.value = "admin@roadguard.in";
    passInput.value = "admin123";
  }
}

function handleLogin(event) {
  event.preventDefault();
  const nameVal = document.getElementById("login-name").value.trim();
  const emailVal = document.getElementById("login-email").value.trim().toLowerCase();
  const passVal = document.getElementById("login-password").value;
  const errEl = document.getElementById("login-error");

  if (authTab === "ADMIN") {
    if (emailVal !== "admin@roadguard.in" || passVal !== "admin123") {
      errEl.textContent = "Invalid Admin credentials. Use admin@roadguard.in / admin123";
      errEl.classList.remove("hidden");
      return;
    }
    currentRole = "ADMIN";
    currentUser = "Admin";
  } else {
    if (!passVal) {
      errEl.textContent = "Please enter password.";
      errEl.classList.remove("hidden");
      return;
    }
    currentRole = "USER";
    currentUser = nameVal || emailVal.split("@")[0] || "User";
  }

  errEl.classList.add("hidden");
  applyRoleLayout();
}

function logout() {
  currentRole = null;
  currentUser = "";
  uploadedImageObj = null;
  uploadedImageName = "No photo uploaded yet";
  liveCoords = null;
  pickedCoords = null;
  if (pickedMarker && map) {
    map.removeLayer(pickedMarker);
    pickedMarker = null;
  }
  document.getElementById("auth-section").classList.remove("hidden");
  document.getElementById("app-workspace").classList.add("hidden");
  document.getElementById("session-controls").classList.add("hidden");
  document.getElementById("role-pill").textContent = "Guest";
  switchAuthTab("USER");
}

function applyRoleLayout() {
  const isAdmin = currentRole === "ADMIN";

  document.getElementById("auth-section").classList.add("hidden");
  document.getElementById("app-workspace").classList.remove("hidden");
  document.getElementById("session-controls").classList.remove("hidden");

  const pill = document.getElementById("role-pill");
  pill.textContent = isAdmin ? "Admin Portal" : "User Portal";
  pill.className = isAdmin
    ? "text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30"
    : "text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30";

  document.getElementById("session-user-label").textContent = `${currentRole}: ${currentUser}`;

  document.getElementById("admin-kpis").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-presets").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-scoring-controls").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-map-legend").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-breakdown").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-filters").classList.toggle("hidden", !isAdmin);
  document.getElementById("btn-export-csv").classList.toggle("hidden", !isAdmin);

  const queueCard = document.getElementById("queue-card");
  queueCard.className = isAdmin
    ? "lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col"
    : "lg:col-span-12 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col";

  // Show AI Vision Inspector for BOTH User and Admin
  document.getElementById("panel-title").innerHTML = isAdmin
    ? '<i data-lucide="cpu" class="w-4 h-4 text-amber-400"></i> AI Vision Inspector'
    : '<i data-lucide="cpu" class="w-4 h-4 text-amber-400"></i> AI Vision Inspector (User Upload)';

  document.getElementById("submit-btn-text").textContent = isAdmin
    ? "Log to Priority Map"
    : "Submit Photo & Address";

  document.getElementById("queue-title").innerHTML = isAdmin
    ? '<i data-lucide="list-ordered" class="w-4 h-4 text-rose-400"></i> Road Details & Priority Queue (High / Low)'
    : '<i data-lucide="list-ordered" class="w-4 h-4 text-sky-400"></i> Submitted Road Addresses';

  document.getElementById("table-head-row").innerHTML = isAdmin
    ? `
      <th class="py-2.5 px-3">ID & Road Address</th>
      <th class="py-2.5 px-3">Class</th>
      <th class="py-2.5 px-3">Priority (High/Low)</th>
      <th class="py-2.5 px-3">Est. Cost</th>
      <th class="py-2.5 px-3 text-right">Action</th>
    `
    : `
      <th class="py-2.5 px-3">ID</th>
      <th class="py-2.5 px-3">Photo & Road Address</th>
      <th class="py-2.5 px-3">GPS</th>
      <th class="py-2.5 px-3 text-right">Status</th>
    `;

  if (typeof lucide !== "undefined") lucide.createIcons();

  ensureUserUploadDetailsBox();
  updateUserUploadDetails();

  if (!map) {
    initMap();
  } else {
    setTimeout(() => map.invalidateSize(), 150);
  }

  if (isAdmin) {
    loadPreset(0);
  } else {
    drawVisionCanvas();
  }

  refreshDashboard();
}

function setPickedGPS(lat, lng, labelText) {
  pickedCoords = { lat: +lat.toFixed(4), lng: +lng.toFixed(4) };
  document.getElementById("manual-lat").value = pickedCoords.lat;
  document.getElementById("manual-lng").value = pickedCoords.lng;
  document.getElementById("preview-gps").textContent = `${pickedCoords.lat}° N, ${pickedCoords.lng}° E (${labelText})`;
  updateUserUploadDetails();

  if (map) {
    if (pickedMarker) map.removeLayer(pickedMarker);
    pickedMarker = L.marker([pickedCoords.lat, pickedCoords.lng])
      .addTo(map)
      .bindPopup(`Selected GPS: ${pickedCoords.lat}, ${pickedCoords.lng}`)
      .openPopup();
  }
}

function initMap() {
  if (typeof L === "undefined") return;
  map = L.map("gisMap", { preferCanvas: true }).setView([10.8120, 78.6950], 13);

  const primaryLayer = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Tiles &copy; Esri", maxZoom: 19 }
  );

  const fallbackLayer = L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    { attribution: "&copy; OpenStreetMap &copy; CARTO", maxZoom: 19 }
  );

  let errorCount = 0;
  primaryLayer.on("tileerror", () => {
    errorCount += 1;
    if (errorCount >= 3 && !map.hasLayer(fallbackLayer)) {
      map.removeLayer(primaryLayer);
      fallbackLayer.addTo(map);
    }
  });

  primaryLayer.addTo(map);
  markersLayer = L.layerGroup().addTo(map);

  map.on("click", (e) => {
    setPickedGPS(e.latlng.lat, e.latlng.lng, "Map Picked");
  });

  setTimeout(() => map.invalidateSize(), 250);
  renderMapMarkers();
}

function getLiveGPS() {
  if (!("geolocation" in navigator)) {
    alert("Geolocation is not supported in this browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      liveCoords = { lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4) };
      setPickedGPS(liveCoords.lat, liveCoords.lng, "Live GPS");
      if (map) map.setView([liveCoords.lat, liveCoords.lng], 15);
    },
    () => alert("Location permission denied or unavailable.")
  );
}

function getPriorityMeta(defect) {
  if (defect.status === "RESOLVED") {
    return { label: "RESOLVED", color: "#10b981", badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  }
  if (defect.score >= 60) {
    return { label: "HIGH", color: "#f43f5e", badgeClass: "bg-rose-500/15 text-rose-400 border-rose-500/30" };
  }
  return { label: "LOW", color: "#facc15", badgeClass: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30" };
}

function renderMapMarkers() {
  if (!markersLayer) return;
  markersLayer.clearLayers();
  const isAdmin = currentRole === "ADMIN";

  defects.forEach((d) => {
    const meta = getPriorityMeta(d);
    const fillColor = isAdmin ? meta.color : (d.status === "RESOLVED" ? "#10b981" : "#38bdf8");

    const marker = L.circleMarker([d.lat, d.lng], {
      radius: isAdmin && d.score >= 60 && d.status !== "RESOLVED" ? 10 : 8,
      fillColor,
      color: "#0f172a",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9
    });

    const popupHtml = isAdmin
      ? `
        <div class="p-1 min-w-[210px] space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="font-mono text-xs font-bold text-amber-400">${d.id} • ${d.code}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.badgeClass}">${meta.label} (${d.score})</span>
          </div>
          <div class="text-xs font-semibold text-white">${d.location}</div>
          <div class="text-[11px] text-slate-300">${d.type}</div>
          <div class="text-[11px] font-mono text-slate-200">Est: ₹${d.cost.toLocaleString("en-IN")}</div>
          ${d.status === "OPEN"
            ? `<button onclick="resolveDefect('${d.id}')" class="w-full mt-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[11px] py-1 rounded cursor-pointer">Mark Resolved</button>`
            : `<div class="text-center text-[11px] text-emerald-400 font-semibold pt-1">✓ Resolved</div>`}
        </div>
      `
      : `
        <div class="p-1 min-w-[190px] space-y-1">
          <div class="font-mono text-xs font-bold text-sky-400">${d.id}</div>
          <div class="text-xs font-semibold text-white">${d.location}</div>
          <div class="text-[10px] font-mono text-slate-400">${d.photoName || "photo.jpg"}</div>
          <div class="text-[10px] font-mono text-slate-400">${d.lat}, ${d.lng}</div>
          <div class="text-[11px] text-emerald-400">${d.status === "RESOLVED" ? "Resolved" : "Submitted for Review"}</div>
        </div>
      `;

    marker.bindPopup(popupHtml);
    markersLayer.addLayer(marker);
  });
}

function drawRoadDamageScene(ctx, canvas, scene) {
  const sky = ctx.createLinearGradient(0, 0, 0, 145);
  sky.addColorStop(0, "#1e293b");
  sky.addColorStop(1, "#475569");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, 145);

  ctx.fillStyle = "#27303f";
  ctx.beginPath();
  ctx.moveTo(210, 145);
  ctx.lineTo(430, 145);
  ctx.lineTo(640, 360);
  ctx.lineTo(0, 360);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(320, 150);
  ctx.lineTo(320, 360);
  ctx.stroke();
  ctx.setLineDash([]);

  if (scene === "potholes") {
    [
      { cx: 215, cy: 254, rx: 72, ry: 32 },
      { cx: 415, cy: 270, rx: 56, ry: 24 }
    ].forEach((h) => {
      ctx.fillStyle = "#0b0f17";
      ctx.beginPath();
      ctx.ellipse(h.cx, h.cy, h.rx, h.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  } else if (scene === "alligator") {
    ctx.strokeStyle = "#0b0f17";
    ctx.lineWidth = 2.5;
    for (let x = 180; x <= 450; x += 34) {
      for (let y = 200; y <= 290; y += 28) {
        ctx.strokeRect(x, y, 28, 22);
      }
    }
  } else {
    ctx.strokeStyle = "#0b0f17";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(310, 175);
    ctx.lineTo(302, 230);
    ctx.lineTo(322, 280);
    ctx.lineTo(308, 325);
    ctx.stroke();
  }
}

function drawVisionCanvas() {
  const canvas = document.getElementById("visionCanvas");
  const ctx = canvas.getContext("2d");
  const p = presets[activePresetIndex];
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (uploadedImageObj) {
    ctx.drawImage(uploadedImageObj, 0, 0, canvas.width, canvas.height);
  } else {
    drawRoadDamageScene(ctx, canvas, p.scene);
  }

  if (currentRole === "ADMIN") {
    const boxes = uploadedImageObj
      ? [{ x: 165, y: 155, w: 300, h: 135, label: "D40 Uploaded Damage 93%", color: "#f43f5e" }]
      : p.boxes;

    boxes.forEach((b) => {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.font = "bold 12px 'JetBrains Mono', monospace";
      const w = ctx.measureText(b.label).width;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y - 22, w + 12, 22);
      ctx.fillStyle = "#090d16";
      ctx.fillText(b.label, b.x + 6, b.y - 7);
    });
  }
}

function loadPreset(index) {
  activePresetIndex = index;
  uploadedImageObj = null;
  uploadedImageName = "No photo uploaded yet";
  liveCoords = null;
  pickedCoords = null;
  const p = presets[index];

  document.querySelectorAll(".preset-btn").forEach((btn, i) => {
    btn.className = i === index
      ? "preset-btn text-left p-2 rounded-lg border border-amber-500 bg-amber-500/10 text-xs transition cursor-pointer"
      : "preset-btn text-left p-2 rounded-lg border border-slate-700 bg-slate-800/60 hover:border-slate-600 text-xs transition cursor-pointer";
  });

  document.getElementById("preview-gps").textContent = p.gps;
  document.getElementById("manual-lat").value = p.lat;
  document.getElementById("manual-lng").value = p.lng;
  document.getElementById("calc-road-type").value = p.roadType;
  document.getElementById("calc-zone-bonus").value = p.zoneBonus;
  drawVisionCanvas();
  recalculatePreviewScore();
  updateUserUploadDetails();
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  uploadedImageName = file.name;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      uploadedImageObj = img;
      drawVisionCanvas();
      updateUserUploadDetails();
      if (currentRole === "ADMIN") recalculatePreviewScore();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function recalculatePreviewScore() {
  const p = presets[activePresetIndex];
  const base = uploadedImageObj ? 56 : p.baseSeverity;
  const weight = parseFloat(document.getElementById("calc-road-type").value);
  const bonus = parseInt(document.getElementById("calc-zone-bonus").value, 10);
  const score = Math.min(100, Math.round(base * weight + bonus));

  const badge = document.getElementById("live-score-badge");
  if (score >= 60) {
    badge.className = "text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40";
    badge.textContent = `HIGH (${score})`;
  } else {
    badge.className = "text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 border border-yellow-500/40";
    badge.textContent = `LOW (${score})`;
  }
  return score;
}

function pushDetectionToMap() {
  const addressVal = document.getElementById("address-input").value.trim();
  if (!uploadedImageObj && !addressVal && currentRole === "USER") {
    document.getElementById("submit-status").textContent = "Please upload a photo or enter address.";
    return;
  }

  const p = presets[activePresetIndex];
  const isAdmin = currentRole === "ADMIN";
  const score = isAdmin ? recalculatePreviewScore() : 45;

  const mLat = parseFloat(document.getElementById("manual-lat")?.value);
  const mLng = parseFloat(document.getElementById("manual-lng")?.value);
  const hasManual = !Number.isNaN(mLat) && !Number.isNaN(mLng);

  const baseLat = hasManual ? mLat : (pickedCoords ? pickedCoords.lat : (liveCoords ? liveCoords.lat : p.lat));
  const baseLng = hasManual ? mLng : (pickedCoords ? pickedCoords.lng : (liveCoords ? liveCoords.lng : p.lng));
  const jitter = (hasManual || pickedCoords) ? 0 : (Math.random() - 0.5) * 0.004;

  const newDefect = {
    id: `RD-${1042 + defects.length}`,
    submittedBy: currentUser || "User",
    photoName: uploadedImageObj ? uploadedImageName : "preset_scene.jpg",
    location: addressVal || (isAdmin ? p.title : "User Photo Report"),
    lat: +(baseLat + jitter).toFixed(4),
    lng: +(baseLng + jitter).toFixed(4),
    code: isAdmin ? p.damageCode : "PENDING",
    type: isAdmin ? p.damageName : "User Submitted Damage",
    confidence: isAdmin ? p.confidence : 0,
    score,
    cost: isAdmin ? p.cost : 0,
    status: "OPEN"
  };

  defects.unshift(newDefect);
  document.getElementById("address-input").value = "";
  document.getElementById("submit-status").textContent = `Saved ${newDefect.id}`;
  updateUserUploadDetails();
  refreshDashboard();
  if (map) map.flyTo([newDefect.lat, newDefect.lng], 14);
}

function resolveDefect(id) {
  if (currentRole !== "ADMIN") return;
  const item = defects.find((d) => d.id === id);
  if (item) {
    item.status = "RESOLVED";
    refreshDashboard();
  }
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.className = "filter-btn px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer";
  });
  document.getElementById(`filter-${filter}`).className =
    "filter-btn px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-semibold cursor-pointer";
  renderTable();
}

function renderKPIs() {
  if (currentRole !== "ADMIN") return;
  const open = defects.filter((d) => d.status === "OPEN");
  document.getElementById("kpi-total").textContent = defects.length;
  document.getElementById("kpi-high").textContent = open.filter((d) => d.score >= 60).length;
  document.getElementById("kpi-low").textContent = open.filter((d) => d.score < 60).length;
  document.getElementById("kpi-budget").textContent = "₹" + open.reduce((s, d) => s + d.cost, 0).toLocaleString("en-IN");
  document.getElementById("kpi-resolved").textContent = defects.filter((d) => d.status === "RESOLVED").length;
}

function renderClassBreakdown() {
  if (currentRole !== "ADMIN") return;
  const classes = [
    { code: "D40", name: "Potholes", color: "bg-rose-500" },
    { code: "D20", name: "Alligator Cracks", color: "bg-amber-500" },
    { code: "D10", name: "Transverse Cracks", color: "bg-sky-400" },
    { code: "D00", name: "Longitudinal Cracks", color: "bg-yellow-400" }
  ];
  const total = defects.length || 1;
  document.getElementById("class-bars").innerHTML = classes.map((c) => {
    const count = defects.filter((d) => d.code === c.code).length;
    const pct = Math.round((count / total) * 100);
    return `
      <div>
        <div class="flex justify-between text-slate-300 mb-1">
          <span><strong class="font-mono text-white">${c.code}</strong> — ${c.name}</span>
          <span class="font-mono text-slate-400">${count} (${pct}%)</span>
        </div>
        <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div class="${c.color} h-full rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

function renderTable() {
  const isAdmin = currentRole === "ADMIN";
  const sorted = [...defects].sort((a, b) => (a.status !== b.status ? (a.status === "OPEN" ? -1 : 1) : b.score - a.score));

  const filtered = sorted.filter((d) => {
    if (!isAdmin || currentFilter === "ALL") return true;
    if (currentFilter === "RESOLVED") return d.status === "RESOLVED";
    if (currentFilter === "HIGH") return d.status === "OPEN" && d.score >= 60;
    if (currentFilter === "LOW") return d.status === "OPEN" && d.score < 60;
    return true;
  });

  document.getElementById("work-order-tbody").innerHTML = filtered.map((d) => {
    const meta = getPriorityMeta(d);

    if (!isAdmin) {
      return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="py-3 px-3 font-mono font-semibold text-white">${d.id}</td>
          <td class="py-3 px-3">
            <div class="text-slate-200">${d.location}</div>
            <div class="text-[11px] font-mono text-amber-300">${d.photoName || "photo.jpg"}</div>
          </td>
          <td class="py-3 px-3 font-mono text-slate-400">${d.lat}, ${d.lng}</td>
          <td class="py-3 px-3 text-right">
            <span class="text-xs font-mono ${d.status === "RESOLVED" ? "text-emerald-400" : "text-sky-400"}">
              ${d.status === "RESOLVED" ? "Resolved" : "Submitted"}
            </span>
          </td>
        </tr>
      `;
    }

    return `
      <tr class="hover:bg-slate-800/40 transition">
        <td class="py-3 px-3">
          <div class="font-mono font-semibold text-white">${d.id}</div>
          <div class="text-slate-400 text-[11px]">${d.location}</div>
        </td>
        <td class="py-3 px-3 font-mono text-amber-400">${d.code}</td>
        <td class="py-3 px-3">
          <span class="inline-flex px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${meta.badgeClass}">
            ${meta.label} (${d.score})
          </span>
        </td>
        <td class="py-3 px-3 font-mono text-slate-200">₹${d.cost.toLocaleString("en-IN")}</td>
        <td class="py-3 px-3 text-right">
          ${d.status === "OPEN"
            ? `<button onclick="resolveDefect('${d.id}')" class="bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 border border-slate-700 px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer">Resolve</button>`
            : `<span class="text-emerald-400 font-mono text-[11px]">✓ Done</span>`}
        </td>
      </tr>
    `;
  }).join("");
}

function exportCSV() {
  if (currentRole !== "ADMIN") return;
  const headers = ["ID,Location,Photo,Lat,Lng,RDD_Class,Priority_Score,Est_Cost_INR,Status"];
  const rows = defects.map((d) => `"${d.id}","${d.location}","${d.photoName || ""}","${d.lat}",${d.lng},"${d.code}",${d.score},${d.cost},"${d.status}"`);
  const blob = new Blob([headers.concat(rows).join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "RoadGuard_AI_Admin_Report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function refreshDashboard() {
  renderKPIs();
  renderClassBreakdown();
  renderTable();
  renderMapMarkers();
}

window.addEventListener("DOMContentLoaded", () => {
  if (typeof lucide !== "undefined") lucide.createIcons();
  switchAuthTab("USER");
  document.getElementById("address-input")?.addEventListener("input", updateUserUploadDetails);
  document.getElementById("manual-lat")?.addEventListener("input", updateUserUploadDetails);
  document.getElementById("manual-lng")?.addEventListener("input", updateUserUploadDetails);
});