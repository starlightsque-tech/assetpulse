(function(){
  var root=document.querySelector("[data-live-desk]");if(!root)return;
  var frame=root.querySelector("[data-desk-frame]"),player=root.querySelector("[data-desk-player]"),tabs=root.querySelector("[data-desk-tabs]"),stamp=root.querySelector("[data-desk-stamp]"),offline=root.querySelector("[data-desk-offline]"),checked=root.querySelector("[data-desk-checked]"),openLink=root.querySelector("[data-desk-open]"),muteBtn=root.querySelector("[data-desk-mute]"),ticker=root.querySelector("[data-desk-ticker]"),liveDot=root.querySelector("[data-desk-live-dot]"),liveLabel=root.querySelector("[data-desk-live-label]"),muted=true,current={id:"UCIALMKvObZNtJ6AmdCLP7Lg",name:"Bloomberg Television",handle:"@markets"},lastChecked=0,tickerTimer=null,healthTimer=null,reelTimer=null,reelIdx=0,data={feature:null,videos:[],news:[],ticker:[]};
  var CHANNEL_LIVE={
    "UCIALMKvObZNtJ6AmdCLP7Lg":"https://www.youtube.com/@markets/live",
    "UCEAZeUIeJs0IjQiqTCdVSIg":"https://www.youtube.com/@YahooFinance/live",
    "UCvJJ_dzjViJCoLf5uKUTwoA":"https://www.youtube.com/@CNBC/live"
  };
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function agoText(ms){var s=Math.max(0,Math.round((Date.now()-ms)/1000));if(s<60)return"just now";var m=Math.round(s/60);if(m<60)return m+" min ago";var h=Math.round(m/60);return h+" h ago"}
  function setStamp(text){if(stamp)stamp.textContent=text;if(checked)checked.textContent=agoText(lastChecked||Date.now())}
  function showOffline(msg){
    if(offline){offline.classList.remove("hidden");offline.classList.add("grid");var t=offline.querySelector("[data-desk-offline-title]");if(t&&msg)t.textContent=msg;}
    if(liveDot)liveDot.style.background="#ef4444";
    if(liveLabel)liveLabel.textContent="OFF AIR";
  }
  function hideOffline(){
    if(offline){offline.classList.add("hidden");offline.classList.remove("grid");}
    if(liveDot)liveDot.style.background="#22c55e";
    if(liveLabel)liveLabel.textContent="LIVE";
  }
  function channelEmbed(id){
    var v=(data.videos||[]).find(function(x){return x.embed&&(String(x.name||"").toLowerCase().indexOf(current.name.toLowerCase().split(" ")[0])>=0||String(x.title||"").toLowerCase().indexOf("live")>=0)});
    if(v&&v.embed)return v.embed;
    return "https://www.youtube.com/embed/live_stream?channel="+encodeURIComponent(id)+"&autoplay=1&mute=1&playsinline=1&rel=0";
  }
  function mountIframe(src,title,watch){
    if(reelTimer){clearInterval(reelTimer);reelTimer=null;}
    player.innerHTML='<iframe src="'+esc(src)+'" title="'+esc(title||"Live crypto news")+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="eager" referrerpolicy="strict-origin-when-cross-origin" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000"></iframe>';
    if(openLink&&watch){openLink.href=watch;openLink.textContent="Open live stream \u2197";}
    hideOffline();
  }
  function mountReel(){
    var news=(data.news||[]).filter(function(n){return n.title;});
    if(!news.length){showOffline("NO LIVE VIDEO AVAILABLE");return;}
    function draw(){
      var n=news[reelIdx%news.length];reelIdx++;
      var img=n.image?'<img src="'+esc(n.image)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.85" onerror="this.style.display=\'none\'">':"";
      player.innerHTML=img+'<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,12,20,.15),rgba(8,12,20,.88))"></div>'
        +'<div style="position:absolute;left:14px;right:14px;bottom:46px;z-index:2">'
        +'<div style="display:inline-block;border-radius:4px;padding:3px 8px;background:#e0245e;color:#fff;font-size:9.5px;font-weight:800;letter-spacing:.06em">LIVE CRYPTO NEWS</div>'
        +'<div style="margin-top:6px;font:800 15px/1.3 Inter,sans-serif;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)">'+esc(n.title)+'</div>'
        +'<div style="margin-top:4px;font-size:10.5px;font-weight:600;color:rgba(255,255,255,.75)">'+esc(n.source||"Assetpulse wire")+' \u00b7 '+esc(agoText(Date.parse(n.published_at)||Date.now()))+'</div>'
        +'</div>';
      if(openLink&&n.url){openLink.href=n.url;openLink.textContent="Read story \u2197";}
    }
    draw();reelTimer=setInterval(function(){if(!document.hidden)draw()},6500);
    hideOffline();
  }
  function mount(){
    var feature=data.feature;
    if(feature&&feature.embed){
      mountIframe(feature.embed,feature.name+" \u2014 "+(feature.title||"Live crypto news"),feature.watch||CHANNEL_LIVE[current.id]||"https://www.youtube.com/live");
      return;
    }
    if(CHANNEL_LIVE[current.id]){mountIframe(channelEmbed(current.id),current.name+" live",CHANNEL_LIVE[current.id]);return;}
    mountReel();
  }
  function selectChannel(btn){
    if(!btn)return;
    current={id:btn.getAttribute("data-desk-ch"),name:btn.getAttribute("data-desk-name")||"Live desk",handle:btn.getAttribute("data-desk-handle")||""};
    if(tabs)tabs.querySelectorAll("[data-desk-ch]").forEach(function(b){b.className="btn btn-ghost btn-sm"});
    btn.className="btn btn-dark btn-sm";
    mount();
    checkHealth(true);
  }
  function loadData(){
    return fetch("/api/news/video",{headers:{accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("bad");return r.json()}).then(function(d){
      if(d&&d.ok){data.feature=d.feature||null;data.videos=Array.isArray(d.videos)?d.videos:[];data.news=Array.isArray(d.news)?d.news:[];data.ticker=Array.isArray(d.ticker)?d.ticker:[];}
      if(data.ticker&&data.ticker.length)renderTicker(data.ticker.map(function(t){return{title:t}}));
      lastChecked=Date.now();
      var n=Number(d&&d.on_air)||0;
      setStamp((n?n+" live now":"live desk")+" \u00b7 checked "+agoText(lastChecked));
      return d;
    }).catch(function(){lastChecked=Date.now();setStamp("live desk \u00b7 checked "+agoText(lastChecked));return null;});
  }
  function checkHealth(loud){
    lastChecked=Date.now();setStamp(stamp?stamp.textContent.replace(/checked .*$/,"checked just now"):"");
    fetch("/api/news/video",{headers:{accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("bad");return r.json()}).then(function(d){
      var n=Number(d&&d.on_air)||0;lastChecked=Date.now();
      if(d&&d.ok){data.feature=d.feature||data.feature;data.videos=Array.isArray(d.videos)&&d.videos.length?d.videos:data.videos;data.news=Array.isArray(d.news)&&d.news.length?d.news:data.news;data.ticker=Array.isArray(d.ticker)&&d.ticker.length?d.ticker:data.ticker;}
      setStamp((n?n+" live now":"live desk")+" \u00b7 checked "+agoText(lastChecked));
      if(loud)mount();
    }).catch(function(){lastChecked=Date.now();setStamp("live desk \u00b7 checked "+agoText(lastChecked));});
  }
  function renderTicker(items){
    if(!ticker)return;
    var rows=(items||[]).slice(0,8);
    if(!rows.length)rows=[{title:"The live wire is quiet right now \u2014 the desk is standing by."}];
    var one=rows.map(function(n){return'<span class="inline-flex items-center gap-2"><span style="color:#ff6b8a">\u25CF</span>'+esc(n.title||"")+'</span>'}).join("");
    ticker.innerHTML=one+one;
  }
  function loadTicker(){
    if(data.ticker&&data.ticker.length)renderTicker(data.ticker.map(function(t){return{title:t}}));
    fetch("/api/news/crypto?filter=all&limit=8",{headers:{accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("bad");return r.json()}).then(function(d){
      if(d&&Array.isArray(d.items)&&d.items.length){data.ticker=d.items.map(function(x){return x.title});renderTicker(d.items);}
    }).catch(function(){if(!(data.ticker&&data.ticker.length))renderTicker([])});
  }
  if(tabs)tabs.addEventListener("click",function(e){var b=e.target.closest("[data-desk-ch]");if(b)selectChannel(b)});
  if(muteBtn)muteBtn.addEventListener("click",function(){muted=!muted;var f=player.querySelector("iframe");if(f){var s=f.getAttribute("src")||"";s=s.replace(/([?&])mute=\d/,"$1mute="+(muted?"1":"0"));if(!/[?&]mute=/.test(s))s+=(s.indexOf("?")>=0?"&":"?")+"mute="+(muted?"1":"0");f.setAttribute("src",s);}muteBtn.innerHTML=muted?"\u{1F507} Tap to hear":"\u{1F50A} Mute";muteBtn.setAttribute("aria-pressed",muted?"false":"true")});
  var refreshBtn=root.querySelector("[data-desk-refresh]");
  if(refreshBtn)refreshBtn.addEventListener("click",function(){loadData().then(mount);loadTicker()});
  var cats=root.querySelector("[data-desk-cats]");
  if(cats)cats.addEventListener("click",function(e){
    var b=e.target.closest("[data-desk-cat]");if(!b)return;
    root.querySelectorAll("[data-desk-cat]").forEach(function(x){x.className="btn btn-ghost btn-sm"});b.className="btn btn-dark btn-sm";
    var cat=b.getAttribute("data-desk-cat"),latest=document.getElementById("latest"),target=document.querySelector('[data-news-filters] button[data-cat="'+cat+'"]');
    if(target)target.click();
    if(latest)latest.scrollIntoView({behavior:"smooth",block:"start"});
  });
  loadTicker();
  tickerTimer=setInterval(function(){if(!document.hidden)loadTicker()},120000);
  healthTimer=setInterval(function(){if(!document.hidden)checkHealth(false)},60000);
  setInterval(function(){if(checked)checked.textContent=agoText(lastChecked);if(stamp)stamp.textContent=stamp.textContent.replace(/checked .*$/,"checked "+agoText(lastChecked))},30000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)mount()});
  var firstBtn=tabs&&tabs.querySelector("[data-desk-ch]");
  loadData().then(function(){if(firstBtn)selectChannel(firstBtn);else mount();});
})();
