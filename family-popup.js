/* Suyash Family popup: loads the approved bilingual family page from this same site.
   No Firebase dependency: the standalone family page is already committed alongside index.html. */
(function () {
  'use strict';
  function init() {
    var trigger = document.getElementById('openSuyashFamilyBtn');
    if (!trigger || document.getElementById('sfOverlay')) return;
    var style = document.createElement('style');
    style.textContent = '.sf-overlay{position:fixed;inset:0;z-index:99999;background:rgba(29,9,10,.78);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:12px}.sf-overlay.is-open{display:flex}.sf-modal{width:100%;max-width:760px;height:94dvh;max-height:94dvh;background:#FFFCF6;border:2px solid #D4AF5A;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.45)}.sf-top{flex:0 0 auto;background:linear-gradient(135deg,#6B1A24,#4A0F16);border-bottom:2px solid #D4AF5A;padding:7px 12px;display:flex;justify-content:flex-end}.sf-close{border:1.5px solid #D4AF5A;background:#4A0F16;color:#FFF8E8;border-radius:999px;width:42px;height:42px;font-size:25px;line-height:1;cursor:pointer}.sf-frame{display:block;border:0;width:100%;height:100%;flex:1 1 auto;background:#FFFCF6}';
    document.head.appendChild(style);
    var overlay = document.createElement('div');
    overlay.id = 'sfOverlay';
    overlay.className = 'sf-overlay';
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML = '<div class="sf-modal" role="dialog" aria-modal="true" aria-label="Suyash Family"><div class="sf-top"><button type="button" id="sfClose" class="sf-close" aria-label="Close family list">×</button></div><iframe class="sf-frame" title="Suyash Family Marathi and English" src="/suyash-pooja-family-v2.html"></iframe></div>';
    document.body.appendChild(overlay);
    var closeBtn = document.getElementById('sfClose');
    var priorOverflow = '';
    function open(e) {
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
      priorOverflow = document.body.style.overflow;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden','false');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden','true');
      document.body.style.overflow = priorOverflow;
      trigger.focus();
    }
    trigger.addEventListener('click', open, true);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function(e){ if(e.target === overlay) close(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && overlay.classList.contains('is-open')) close(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
