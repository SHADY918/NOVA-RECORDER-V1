const container = document.getElementById("videos");

let db;

document.getElementById("back").onclick = () => {
    window.close();
};

const request = indexedDB.open("novaDB",1);

request.onupgradeneeded = e=>{
    const db = e.target.result;

    if(!db.objectStoreNames.contains("videos")){
        db.createObjectStore("videos",{keyPath:"id",autoIncrement:true});
    }
};

request.onsuccess = e=>{
    db = e.target.result;
    load();
};

function load(){

    const tx = db.transaction("videos","readonly");
    const store = tx.objectStore("videos");

    const req = store.getAll();

    req.onsuccess = ()=>{

        const videos = req.result;

        container.innerHTML="";

        if(!videos.length){
            container.innerHTML="<h2>Aucune vidéo</h2>";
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
}

// 🗑 DELETE FIXÉ
document.addEventListener("click", e=>{

    if(e.target.classList.contains("delete")){

        const id = Number(e.target.dataset.id);

        const tx = db.transaction("videos","readwrite");
        const store = tx.objectStore("videos");

        store.delete(id);

        tx.oncomplete = load;
    }
});