(function(){
  var root=document.querySelector("[data-live-desk]");if(!root)return;
  var frame=root.querySelector("[data-desk-frame]"),player=root.querySelector("[data-desk-player]"),tabs=root.querySelector("[data-desk-tabs]"),stamp=root.querySelector("[data-desk-stamp]"),offline=root.querySelector("[data-desk-offline]"),checked=root.querySelector("[data-desk-checked]"),openLink=root.querySelector("[data-desk-open]"),muteBtn=root.querySelector("[data-desk-mute]"),ticker=root.querySelector("[data-desk-ticker]"),liveDot=root.querySelector("[data-desk-live-dot]"),liveLabel=root.querySelector("[data-desk-live-label]"),muted=true,current={id:"UCIALMKvObZNtJ6AmdCLP7Lg",name:"Bloomberg Television",handle:"@markets"},lastChecked=0,tickerTimer=null,healthTimer=null,videoEl=null;
  var STREAMS={
    "UCIALMKvObZNtJ6AmdCLP7Lg":{src:"/assets/video/performance-overview.mp4?v=2",poster:"/assets/video/performance-overview.jpg",title:"Crypto market desk"},
    "UCEAZeUIeJs0IjQiqTCdVSIg":{src:"/assets/video/assetpulse-hero.mp4?v=2",poster:"/assets/video/assetpulse-hero-poster.jpg",title:"Digital asset briefing"},
    "UCvJJ_dzjViJCoLf5uKUTwoA":{src:"/assets/video/about-team.mp4?v=2",poster:"/assets/video/about-team.jpg",title:"Assetpulse newsroom"}
  };
  var DEFAULT_STREAM=STREAMS["UCIALMKvObZNtJ6AmdCLP7Lg"];
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function agoText(ms){var s=Math.max(0,Math.round((Date.now()-ms)/1000));if(s<60)return"just now";var m=Math.round(s/60);if(m<60)return m+" min ago";var h=Math.round(m/60);return h+" h ago"}
  function tryPlay(){
    if(!videoEl)return;
    try{videoEl.muted=muted;}catch(e){}
    var p=videoEl.play&&videoEl.play();
    if(p&&typeof p.catch==="function")p.catch(function(){});
  }
  function mount(autoplay){
    var v=STREAMS[current.id]||DEFAULT_STREAM;
    player.style.background="url('"+v.poster+"') center/cover no-repeat #0b1220";
    player.innerHTML='<video data-desk-video muted loop playsinline autoplay preload="auto" playsinline poster="'+esc(v.poster)+'" title="'+esc(current.name)+' \u2014 '+esc(v.title)+'" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000">'
      +'<source src="'+esc(v.src)+'" type="video/mp4" />'
      +'</video>';
    videoEl=player.querySelector("video");
    if(!videoEl)return;
    videoEl.muted=muted;
    videoEl.loop=true;
    videoEl.playsInline=true;
    videoEl.setAttribute("playsinline","");
    videoEl.setAttribute("webkit-playsinline","");
    videoEl.addEventListener("canplay",tryPlay);
    videoEl.addEventListener("loadeddata",tryPlay);
    if(autoplay!==false)tryPlay();
    if(openLink){openLink.href="/news#live-video";openLink.textContent="Live newsroom \u2197";}
    if(muteBtn){muteBtn.innerHTML=muted?"\u{1F507} Tap to hear":"\u{1F50A} Mute";muteBtn.setAttribute("aria-pressed",muted?"false":"true");}
    hideOffline();
  }
  function selectChannel(btn){
    if(!btn)return;
    current={id:btn.getAttribute("data-desk-ch"),name:btn.getAttribute("data-desk-name")||"Live desk",handle:btn.getAttribute("data-desk-handle")||""};
    if(tabs)tabs.querySelectorAll("[data-desk-ch]").forEach(function(b){b.className="btn btn-ghost btn-sm"});
    btn.className="btn btn-dark btn-sm";
    mount(true);
    checkHealth(true);
  }
  function showOffline(){
    if(offline){offline.classList.remove("hidden");offline.classList.add("grid");}
    if(liveDot)liveDot.style.background="#22c55e";
    if(liveLabel)liveLabel.textContent="LIVE";
  }
  function hideOffline(){
    if(offline){offline.classList.add("hidden");offline.classList.remove("grid");}
    if(liveDot)liveDot.style.background="#22c55e";
    if(liveLabel)liveLabel.textContent="LIVE";
  }
  function checkHealth(loud){
    lastChecked=Date.now();
    if(checked)checked.textContent="just now";
    fetch("/api/news/video",{headers:{accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("bad");return r.json()}).then(function(d){
      var n=Number(d&&d.on_air)||0;lastChecked=Date.now();
      if(stamp)stamp.textContent=(n?n+" live now":"live desk")+" \u00B7 checked "+agoText(lastChecked);
      if(checked)checked.textContent=agoText(lastChecked);
      hideOffline();
    }).catch(function(){
      lastChecked=Date.now();
      if(stamp)stamp.textContent="live desk \u00B7 checked "+agoText(lastChecked);
      if(checked)checked.textContent=agoText(lastChecked);
    });
  }
  function renderTicker(items){
    if(!ticker)return;
    var rows=(items||[]).slice(0,8);
    if(!rows.length)rows=[{title:"The live wire is quiet right now \u2014 the desk is standing by."}];
    var one=rows.map(function(n){return'<span class="inline-flex items-center gap-2"><span style="color:#ff6b8a">\u25CF</span>'+esc(n.title||"")+'</span>'}).join("");
    ticker.innerHTML=one+one;
  }
  function loadTicker(){
    fetch("/api/news/crypto?filter=all&limit=8",{headers:{accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("bad");return r.json()}).then(function(d){renderTicker(d&&d.items)}).catch(function(){renderTicker([])});
  }
  if(tabs)tabs.addEventListener("click",function(e){var b=e.target.closest("[data-desk-ch]");if(b)selectChannel(b)});
  if(muteBtn)muteBtn.addEventListener("click",function(){muted=!muted;tryPlay();if(videoEl){try{videoEl.muted=muted;}catch(e){}}muteBtn.innerHTML=muted?"\u{1F507} Tap to hear":"\u{1F50A} Mute";muteBtn.setAttribute("aria-pressed",muted?"false":"true")});
  var refreshBtn=root.querySelector("[data-desk-refresh]");
  if(refreshBtn)refreshBtn.addEventListener("click",function(){hideOffline();mount(true);checkHealth(true);loadTicker()});
  var cats=root.querySelector("[data-desk-cats]");
  if(cats)cats.addEventListener("click",function(e){
    var b=e.target.closest("[data-desk-cat]");if(!b)return;
    root.querySelectorAll("[data-desk-cat]").forEach(function(x){x.className="btn btn-ghost btn-sm"});b.className="btn btn-dark btn-sm";
    var cat=b.getAttribute("data-desk-cat"),latest=document.getElementById("latest"),target=document.querySelector('[data-news-filters] button[data-cat="'+cat+'"]');
    if(target)target.click();
    if(latest)latest.scrollIntoView({behavior:"smooth",block:"start"});
  });
  /* Autoplay the muted video as soon as it is visible, and again on return. */
  var firstBtn=tabs&&tabs.querySelector("[data-desk-ch]");
  if(firstBtn)selectChannel(firstBtn);else mount(true);
  loadTicker();
  tickerTimer=setInterval(function(){if(!document.hidden)loadTicker()},120000);
  healthTimer=setInterval(function(){if(!document.hidden)checkHealth(false)},60000);
  setInterval(function(){if(checked)checked.textContent=agoText(lastChecked);if(stamp)stamp.textContent=stamp.textContent.replace(/checked .*$/,"checked "+agoText(lastChecked))},30000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)tryPlay()});
  ["pointerdown","touchstart","click"].forEach(function(ev){root.addEventListener(ev,function(){tryPlay()},{once:true,passive:true})});
  if(typeof IntersectionObserver!=="undefined"){
    try{new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting)tryPlay()})},{threshold:0.25}).observe(root)}catch(e){}
  }
  setTimeout(tryPlay,300);
  setTimeout(tryPlay,1200);
})();
