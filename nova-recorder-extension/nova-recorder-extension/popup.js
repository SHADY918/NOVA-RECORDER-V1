let recorder;
let chunks = [];
let stream;

let timer = null;
let seconds = 0;

// VUES
const homeView = document.getElementById("homeView");
const libraryView = document.getElementById("libraryView");
const container = document.getElementById("videos");

const timerEl = document.getElementById("timer");

// ---------------- TIMER ----------------
function updateTimer(){
    const m = String(Math.floor(seconds/60)).padStart(2,"0");
    const s = String(seconds%60).padStart(2,"0");
    timerEl.textContent = `${m}:${s}`;
}

function startTimer(){
    if(timer) return;
    timer = setInterval(()=>{
        seconds++;
        updateTimer();
    },1000);
}

function stopTimer(){
    clearInterval(timer);
    timer = null;
}

function resetTimer(){
    stopTimer();
    seconds = 0;
    updateTimer();
}

// ---------------- START ----------------
document.getElementById("start").onclick = async () => {

    stream = await navigator.mediaDevices.getDisplayMedia({
        video:true,
        audio:true
    });

    recorder = new MediaRecorder(stream);
    chunks = [];

    recorder.ondataavailable = e=>{
        chunks.push(e.data);
    };

    recorder.onstop = () => {

        const blob = new Blob(chunks,{type:"video/webm"});

        saveVideo(blob);

        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = "NovaRecorder.webm";
        a.click();

        stream.getTracks().forEach(t=>t.stop());
    };

    recorder.start();
    startTimer();
};

// ---------------- STOP ----------------
document.getElementById("stop").onclick = () => {
    if(recorder) recorder.stop();
    resetTimer();
};

// ---------------- PAUSE ----------------
document.getElementById("pause").onclick = () => {
    if(recorder && recorder.state==="recording"){
        recorder.pause();
        stopTimer();
    }
};

// ---------------- RESUME ----------------
document.getElementById("resume").onclick = () => {
    if(recorder && recorder.state==="paused"){
        recorder.resume();
        startTimer();
    }
};

// ---------------- LIBRARY OPEN ----------------
document.getElementById("openLibrary").onclick = () => {
    homeView.style.display = "none";
    libraryView.style.display = "block";
    loadVideos();
};

// ---------------- BACK ----------------
document.getElementById("back").onclick = () => {
    libraryView.style.display = "none";
    homeView.style.display = "block";
};

// ---------------- DISCORD ----------------
document.getElementById("discord").onclick = () => {
    window.open("https://discord.gg/pKvqWZe8d", "_blank");
};

// ---------------- SAVE ----------------
function saveVideo(blob){

    const request = indexedDB.open("novaDB",1);

    request.onupgradeneeded = e=>{
        const db = e.target.result;

        if(!db.objectStoreNames.contains("videos")){
            db.createObjectStore("videos",{keyPath:"id",autoIncrement:true});
        }
    };

    request.onsuccess = e=>{
        const db = e.target.result;

        const tx = db.transaction("videos","readwrite");
        const store = tx.objectStore("videos");

        store.add({
            blob:blob,
            date:Date.now()
        });
    };
}

// ---------------- LOAD ----------------
function loadVideos(){

    const request = indexedDB.open("novaDB",1);

    request.onsuccess = e=>{
        const db = e.target.result;

        const tx = db.transaction("videos","readonly");
        const store = tx.objectStore("videos");

        const req = store.getAll();

        req.onsuccess = ()=>{

            const videos = req.result;

            container.innerHTML = "";

            if(!videos.length){
                container.innerHTML = "<h3>Aucune vidéo</h3>";
                return;
            }

            videos.forEach(v=>{

                const url = URL.createObjectURL(v.blob);

                const div = document.createElement("div");
                div.className = "card";

                div.innerHTML = `
                    <video controls src="${url}"></video>
                    <button class="delete" data-id="${v.id}">🗑 Supprimer</button>
                `;

                container.appendChild(div);
            });
        };
    };
}

// ---------------- DELETE ----------------
document.addEventListener("click",e=>{

    if(e.target.classList.contains("delete")){

        const id = Number(e.target.dataset.id);

        const request = indexedDB.open("novaDB",1);

        request.onsuccess = e=>{
            const db = e.target.result;

            const tx = db.transaction("videos","readwrite");
            const store = tx.objectStore("videos");

            store.delete(id);

            tx.oncomplete = loadVideos;
        };
    }
});