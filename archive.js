// Public archive renderer. Configure these values after creating the Supabase project.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const gallery = document.getElementById("archiveGallery");
const years = Array.from({length: new Date().getFullYear()-2019}, (_,i)=>2020+i).reverse();
if (!SUPABASE_URL.startsWith("https://") || SUPABASE_ANON_KEY.startsWith("YOUR_")) {
  gallery.innerHTML = '<p style="color:var(--muted)">The archive is ready for connection. Approved albums will appear here after the Foundation connects its media library.</p>';
} else {
  loadArchive();
}
async function loadArchive(){
  try {
    const response = await fetch(SUPABASE_URL + "/functions/v1/archive-feed", {headers:{"apikey":SUPABASE_ANON_KEY}});
    if(!response.ok) throw new Error("Archive feed unavailable");
    const data = await response.json();
    const albums = data.albums || [];
    if(!albums.length){gallery.innerHTML='<p style="color:var(--muted)">No public albums have been published yet. Approved memories will appear here.</p>';return;}
    const grouped = new Map();
    for(const album of albums){if(!grouped.has(album.year)) grouped.set(album.year,[]);grouped.get(album.year).push(album);}
    gallery.innerHTML = [...grouped.entries()].sort((a,b)=>b[0]-a[0]).map(([year,items])=>`
      <section class="archive-year" style="margin:34px 0"><h3 class="serif" style="font-size:2rem;color:var(--green);margin-bottom:18px">${year}</h3>
      <div class="archive-albums" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px">${items.map(album=>`
        <article class="story-card"><div class="story-image" style="height:190px">${album.cover_url ? `<img src="${escapeAttr(album.cover_url)}" alt="">` : '<div style="height:100%;background:#e9dfd1;display:grid;place-items:center;color:#1E3A2F">Eleyon Foundation</div>'}</div>
        <div class="story-body"><span class="story-tag">${escapeHtml(album.event_date || String(year))}</span><h3>${escapeHtml(album.title)}</h3><p>${escapeHtml(album.description || "")}</p><button class="btn btn-dark btn-small" data-album="${escapeAttr(album.id)}">View memories ↗</button></div></article>`).join("")}</div></section>`).join("");
    gallery.querySelectorAll("[data-album]").forEach(btn=>btn.addEventListener("click",()=>showAlbum(albums.find(a=>a.id===btn.dataset.album))));
  } catch(e){gallery.innerHTML='<p style="color:var(--muted)">The media archive could not load just now. Please try again later.</p>';}
}
async function showAlbum(album){
  const old=document.getElementById("albumModal"); if(old) old.remove();
  const modal=document.createElement("div");modal.id="albumModal";modal.style.cssText="position:fixed;inset:0;background:#101b17ed;z-index:1000;overflow:auto;padding:5vh 18px;color:white";
  modal.innerHTML=`<div style="max-width:1000px;margin:auto"><button id="closeAlbum" class="btn btn-primary">Close ✕</button><h2 class="serif" style="margin-top:25px">${escapeHtml(album.title)}</h2><p>${escapeHtml(album.description||"")}</p><div id="albumItems" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px"></div></div>`;
  document.body.appendChild(modal);modal.querySelector("#closeAlbum").onclick=()=>modal.remove();
  const host=modal.querySelector("#albumItems");
  try{
    const response=await fetch(SUPABASE_URL+`/functions/v1/archive-feed?album_id=${encodeURIComponent(album.id)}`,{headers:{"apikey":SUPABASE_ANON_KEY}});
    if(!response.ok) throw new Error(); const data=await response.json();
    host.innerHTML=(data.media||[]).map(m=>m.media_type==="video"?`<video controls playsinline preload="metadata" style="width:100%;border-radius:12px;background:#000" src="${escapeAttr(m.url)}"></video>`:`<a href="${escapeAttr(m.url)}" target="_blank" rel="noopener"><img loading="lazy" src="${escapeAttr(m.url)}" alt="${escapeAttr(m.alt_text||"Foundation archive photo")}" style="width:100%;height:250px;border-radius:12px"></a>`).join("")||"<p>No published media in this album yet.</p>";
  }catch(e){host.textContent="This album could not be loaded right now.";}
}
function escapeHtml(v=""){return String(v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function escapeAttr(v=""){return escapeHtml(v).replace(/'/g,"&#39;");}
