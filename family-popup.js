/* Suyash Family in-page Firebase popup. Loaded by the Pages middleware. */
(function () {
  'use strict';
  var dbUrl = (window.FIREBASE_DB_URL || 'https://suyash-pooja-wedding-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/$/, '');
  var css = ".sf-overlay{position:fixed;inset:0;z-index:99999;background:rgba(29,9,10,.78);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:14px}.sf-overlay.is-open{display:flex}.sf-modal{width:100%;max-width:680px;max-height:90dvh;background:#FFFCF6;border:2px solid #D4AF5A;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.45);color:#2E1410;font-family:'Tiro Devanagari Marathi','Cormorant Garamond',Georgia,serif}.sf-top{background:linear-gradient(135deg,#6B1A24,#4A0F16);color:#FFF7E0;border-bottom:2px solid #D4AF5A;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px}.sf-title{font-family:'Rozha One','Cinzel',Georgia,serif;font-size:clamp(18px,4.4vw,22px);color:#E8D299;margin:0}.sf-btn{border:1.5px solid #D4AF5A;background:rgba(255,252,246,.14);color:#FFF8E8;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;cursor:pointer}.sf-scroll{padding:14px 12px 22px;overflow-y:auto;display:flex;flex-direction:column;gap:12px}.sf-box{background:#FFFDF9;border:1.5px solid #D4AF5A;border-radius:12px;overflow:hidden}.sf-box--hi{border:2.5px solid #D4AF5A;box-shadow:0 6px 18px rgba(107,26,36,.14)}.sf-head{background:#6B1A24;color:#FFF8E6;text-align:center;padding:8px 12px;font-family:'Rozha One','Cinzel',Georgia,serif;font-size:17px;border-bottom:1.5px solid #D4AF5A}.sf-body{padding:12px}.sf-r3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;align-items:center}.sf-r3 .sf-it{text-align:center;font-weight:700;color:#4A0F16;border-right:1px solid rgba(212,175,90,.55);padding:2px 4px;font-size:clamp(13px,3vw,15px)}.sf-r3 .sf-it:last-child{border-right:none}.sf-2c{display:grid;grid-template-columns:1fr 1fr;column-gap:18px;position:relative}.sf-2c:after{content:'';position:absolute;top:0;bottom:0;left:50%;width:1px;transform:translateX(-50%);background:rgba(212,175,90,.55)}.sf-col{display:flex;flex-direction:column;gap:5px;text-align:left}.sf-it{font-size:clamp(13.5px,3.1vw,15.5px);font-weight:600;line-height:1.38;text-align:left}.sf-strip{background:#6B1A24;color:#FFF8E6;text-align:center;padding:11px 12px;font-weight:700;font-size:clamp(14px,3.3vw,16.5px)}.sf-ctr{text-align:center;font-weight:700;color:#6B1A24;font-size:clamp(15px,3.5vw,17.5px);padding:8px 8px 10px;margin-top:8px;border-top:1px solid rgba(212,175,90,.55)}.sf-qt{background:linear-gradient(135deg,#6B1A24,#4A0F16);color:#FFF8E6;border:1.5px solid #D4AF5A;border-radius:10px;padding:12px 14px;text-align:center;font-weight:700;font-size:clamp(15.5px,3.8vw,18.5px);line-height:1.45}.sf-st{text-align:center;padding:30px 16px;font-size:16px;color:#6B1A24;font-weight:700}";
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function init() {
    var trigger = document.getElementById('openSuyashFamilyBtn');
    if (!trigger || document.getElementById('sfOverlay')) return;
    var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    var ov = document.createElement('div'); ov.id = 'sfOverlay'; ov.className = 'sf-overlay'; ov.setAttribute('aria-hidden','true');
    ov.innerHTML = '<div class="sf-modal" role="dialog" aria-modal="true" aria-labelledby="sfTitle"><div class="sf-top"><h2 id="sfTitle" class="sf-title">॥ श्री गणेशाय नमः ॥</h2><div style="display:flex;gap:8px;align-items:center"><button type="button" id="sfLang" class="sf-btn">English</button><button type="button" id="sfClose" class="sf-btn" style="background:#4A0F16">✕</button></div></div><div id="sfBody" class="sf-scroll"><div class="sf-st">Loading…</div></div></div>';
    document.body.appendChild(ov);
    var titleEl = document.getElementById('sfTitle'), bodyEl = document.getElementById('sfBody');
    var langBtn = document.getElementById('sfLang'), closeBtn = document.getElementById('sfClose');
    var cache = null, lang = document.documentElement.lang === 'en' ? 'en' : 'mr', priorOverflow = '';
    function render() {
      if (!cache) return;
      titleEl.textContent = (cache.banner && cache.banner[lang]) || (lang === 'mr' ? '॥ श्री गणेशाय नमः ॥' : '|| Shri Ganeshay Namah ||');
      langBtn.textContent = lang === 'mr' ? 'English' : 'मराठी';
      bodyEl.innerHTML = (cache.sections || []).map(function (sec) {
        var h = esc(sec.heading && sec.heading[lang]), hi = sec.highlight ? ' sf-box--hi' : '';
        if (sec.layout === 'single-row') return '<section class="sf-box'+hi+'"><div class="sf-head">'+h+'</div><div class="sf-body"><div class="sf-r3">'+(sec[lang]||[]).map(function(n){return '<div class="sf-it">'+esc(n)+'</div>';}).join('')+'</div></div></section>';
        if (sec.layout === 'horizontal-strip') return '<section class="sf-box'+hi+'"><div class="sf-head">'+h+'</div><div class="sf-strip">'+(sec[lang]||[]).map(esc).join(' &bull; ')+'</div></section>';
        if (sec.layout === 'welcome') {
          var w = sec[lang] || {};
          return '<section class="sf-box sf-box--hi"><div class="sf-head">'+h+'</div><div class="sf-body"><div class="sf-2c"><div class="sf-col">'+(w.col1||[]).map(function(n){return '<div class="sf-it">'+esc(n)+'</div>';}).join('')+'</div><div class="sf-col">'+(w.col2||[]).map(function(n){return '<div class="sf-it">'+esc(n)+'</div>';}).join('')+'</div></div><div class="sf-ctr">'+esc(w.center||'')+'</div><div class="sf-qt">'+esc(w.quote||'')+'</div></div></section>';
        }
        var d = sec[lang] || {}, c1 = d.col1 || [], c2 = d.col2 || [];
        return '<section class="sf-box'+hi+'"><div class="sf-head">'+h+'</div><div class="sf-body"><div class="sf-2c"><div class="sf-col">'+c1.map(function(n){return '<div class="sf-it">'+esc(n)+'</div>';}).join('')+'</div><div class="sf-col">'+c2.map(function(n){return '<div class="sf-it">'+esc(n)+'</div>';}).join('')+(c1.length>c2.length?'<div class="sf-it">&nbsp;</div>':'')+'</div></div></div></section>';
      }).join('');
    }
    function open(e) {
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
      ov.classList.add('is-open'); ov.setAttribute('aria-hidden','false');
      priorOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
      if (cache) { render(); return; }
      bodyEl.innerHTML = '<div class="sf-st">Loading Suyash Family…</div>';
      fetch(dbUrl + '/suyashFamily.json', {cache:'no-store'}).then(function(r){if(!r.ok) throw new Error('Firebase HTTP '+r.status);return r.json();}).then(function(d){
        if(!d || !Array.isArray(d.sections)) throw new Error('Unexpected Firebase family data');
        cache=d; render();
      }).catch(function(){bodyEl.innerHTML='<div class="sf-st">Could not load family list from Firebase. Please check the database read permissions.</div>';});
    }
    function close() { ov.classList.remove('is-open'); ov.setAttribute('aria-hidden','true'); document.body.style.overflow=priorOverflow; trigger.focus(); }
    trigger.addEventListener('click', open, true);
    langBtn.addEventListener('click', function(){lang=lang==='mr'?'en':'mr';render();});
    closeBtn.addEventListener('click', close);
    ov.addEventListener('click', function(e){if(e.target===ov)close();});
    document.addEventListener('keydown', function(e){if(e.key==='Escape' && ov.classList.contains('is-open'))close();});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();