     const videoElement = document.getElementById('videoElement');
const canvasElement = document.getElementById('canvasElement');
const photoElement = document.getElementById('photoElement');
const startButton = document.getElementById('startButton');
const captureButton = document.getElementById('captureButton');

let stream;
/*
async function startWebcam() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoElement.srcObject = stream;
        startButton.disabled = true;
        captureButton.disabled = false;
    } catch (error) {
        console.error('Error accessing webcam:', error);
    }
}

startButton.addEventListener('click', startWebcam);
function capturePhoto() {
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;
    canvasElement.getContext('2d').drawImage(videoElement, 0, 0);
    const photoDataUrl = canvasElement.toDataURL('image/jpeg');
    photoElement.src = photoDataUrl;
    photoElement.style.display = 'block';
    
    
    //imgData = getBase64Image(photoElement.src);
    localStorage.setItem("imgData", photoElement.src);
   document.getElementById("output").innerHTML=localStorage.getItem("imgData");
    
}

captureButton.addEventListener('click', capturePhoto);

function getBase64Image(img) {
    var canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;

    var ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);

    var dataURL = canvas.toDataURL("image/png");

    return dataURL.replace(/^data:image\/(png|jpg);base64,/, "");
}
*/
 let incidents = [];
    let markers = [];
let map;
window.addEventListener('DOMContentLoaded', ()=>{

    map = L.map('map').setView([50.087, 14.421], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);

setTimeout(() => map.invalidateSize(), 200);
   
    loadIncidents();
document.getElementById('submitButton').addEventListener('click', async (e)=>{

    e.preventDefault();

const reporterName = document.getElementById('reporterName').value;
const reporterEmail = document.getElementById('reporterEmail').value;
const category = document.getElementById('category').value;
const location = document.getElementById('location').value;
const description = document.getElementById('description').value;
const gps = document.getElementById('gps').value;


const splitGps = gps.split(',');
    
if(splitGps.length!=2){  alert('spatny format gps');}
else{
    const lat = splitGps[0].trim();
    const lon = splitGps[1].trim();
    
    if(!check_lat_lon(lat,lon)){
    alert('spatny format gps');
    }

}

let imageBase64 =null;

const imageFile = document.getElementById('image').files[0];
if (imageFile) {
    imageBase64 = await imageToBase64(imageFile);
}

/*
const imageFile = Array.from(document.getElementById('image').files);
if(imageFile.length > 3){alert('Max 3 obrazky');}
if(imageFile){
    imageBase64 = await imageToBase64(imageFile)
}

if (imageFiles.length > 0) {
imageBase64 = await Promise.all(
        imageFiles.map(file => imageToBase64(file))
    );
}
*/
const data =JSON.stringify({
reporterName,
reporterEmail,
category,
location,
description,
gps,
imageBase64
});
    await fetch("http://wa3lm.dev.spsejecna.net/incident/api.php", {
method: "POST",
headers: {
"Content-Type": "application/json"
},
body: data
});
console.log('odesílám:', data);

});
const toggleButton =document.getElementById('toggleButton');
 let operator=false;

toggleButton.addEventListener('click', ()=>{
   

    const operatorSection =document.querySelector('.operatorSection');
const reportingSection =document.querySelector('.reportingSection');
operator=!operator;
if (operator) {
    operatorSection.style.display = 'flex';
    reportingSection.style.display = 'none';
    toggleButton.innerHTML = 'Switch to reporting';
    setTimeout(() => map.invalidateSize(), 200);
} else {
    operatorSection.style.display = 'none';
    reportingSection.style.display = 'flex';
    toggleButton.innerHTML = 'Switch to operator';
}
});


document.getElementById('search').addEventListener('input', function () {
    const q = this.value.toLowerCase();
    const filtered = incidents.filter(inc =>
        Object.values(inc).some(val =>
            String(val).toLowerCase().includes(q)
        )
    );
    renderTable(filtered);
    renderMarkers(filtered);
});

});

function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); // bez .split(',')[1]
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

//tohle je ze stack overflow
function check_lat_lon(lat, lon) {
const regexLat = /^(-?[1-8]?\d(?:\.\d{1,18})?|90(?:\.0{1,18})?)$/;
const regexLon = /^(-?(?:1[0-7]|[1-9])?\d(?:\.\d{1,18})?|180(?:\.0{1,18})?)$/;

  let validLat = regexLat.test(lat);
  let validLon = regexLon.test(lon);
  return validLat && validLon;
}



async function loadIncidents() {
    const res = await fetch('http://wa3lm.dev.spsejecna.net/incident/select.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            select: ['id', 'reporter_name', 'reporter_email', 'category', 'location', 'description', 'gps', 'created_at'],
            orderBy: { column: 'created_at', direction: 'DESC' }
        })
    });

    try {
        const json = await res.json();
        incidents = json.data;
        console.log(incidents[0]);
       renderTable(incidents);
        renderMarkers(incidents);
        buildDatalist(incidents);
    } catch (e) {
        console.error('Chyba:', e);
    }
}

    function renderTable(data) {
        const tbody = document.getElementById('tableBody');
        tbody.innerHTML = '';
        data.forEach(record => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${record.reporter_name ?? '-'}</td>
                <td>${record.reporter_email ?? '-'}</td>
                <td>${record.category ?? '-'}</td>
                <td>${record.location ?? '-'}</td>
                <td>${record.gps ?? '-'}</td>
                <td>${record.description ?? '-'}</td>
                <td>${record.created_at ?? '-'}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderMarkers(data) {
        markers.forEach(m => map.removeLayer(m));
        markers = [];
        data.forEach(inc => {
            if (!inc.gps) return;
            const parts = inc.gps.split(',').map(Number);
            if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) return;
            const marker = L.marker([parts[0], parts[1]])
                .addTo(map)
                .bindPopup(`<b>${inc.category ?? 'Incident'}</b><br>${inc.location ?? ''}<br>${inc.reporterName ?? ''}`);
            markers.push(marker);
        });
    }

    function buildDatalist(data) {
    const datalist = document.getElementById('suggestions');
    const values = new Set();
    data.forEach(inc => {
        if (inc.reporter_name) values.add(inc.reporter_name);
        if (inc.location) values.add(inc.location);
        if (inc.category) values.add(inc.category);
        if (inc.created_at) values.add(inc.created_at.split(' ')[0]); // jen datum
    });
    datalist.innerHTML = [...values].map(v => `<option value="${v}">`).join('');
}

