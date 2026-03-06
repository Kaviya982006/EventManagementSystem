/* ═══════════════════════════════════════════════════════
   EduEvents v4 — App JavaScript
   Professional interactions & real-time features
═══════════════════════════════════════════════════════ */

'use strict';

// ─── Socket.IO real-time ─────────────────────────────────
(function initSocket() {
  if (typeof io === 'undefined') return;
  const socket = io({ reconnectionAttempts: 3 });
  const studentId = document.body.dataset.studentId;
  if (studentId) {
    socket.emit('register_student', studentId);
    socket.on('notification', notif => {
      showToast(notif.title, notif.message || '', notif.type || 'info');
      updateNotifBadge(1);
      refreshNotifPreview();
    });
  }
})();

// ─── Toast Notification ──────────────────────────────────
function showToast(title, message = '', type = 'success') {
  const container = document.getElementById('toast-container') ||
    (() => { const el = document.createElement('div'); el.className = 'toast-container'; document.body.appendChild(el); return el; })();

  const icons   = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const borders = { success: '#34d399', error: '#f87171', info: '#60a5fa', warning: '#fbbf24' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div style="flex-shrink:0;font-size:1.1rem">${icons[type]||'ℹ️'}</div>
    <div style="flex:1;min-width:0">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
    </div>
    <button onclick="this.closest('.toast').remove()" style="background:none;border:none;color:rgba(255,255,255,.4);cursor:pointer;font-size:1.1rem;padding:0;line-height:1;flex-shrink:0">✕</button>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all .3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// ─── Notification Badge ──────────────────────────────────
async function updateNotifBadge(increment = 0) {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  try {
    const data = await fetch('/api/notifications/unread-count').then(r => r.json());
    const count = (data.count || 0) + increment;
    badge.textContent = count > 99 ? '99+' : count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  } catch { /* silent */ }
}

// ─── Notification Preview Dropdown ──────────────────────
async function refreshNotifPreview() {
  const preview = document.getElementById('notif-preview');
  if (!preview) return;
  try {
    const notifs = await fetch('/api/notifications/recent').then(r => r.json());
    if (!notifs.length) {
      preview.innerHTML = '<div style="padding:2rem;text-align:center;color:#94a3b8;font-size:13px">No notifications yet</div>';
      return;
    }
    preview.innerHTML = notifs.slice(0, 5).map(n => {
      const icons = { event_new:'🆕', winner_announced:'🏆', deadline_reminder:'⏰', follow_new_event:'🏛', registration_confirmed:'✅' };
      return `
        <div class="notif-drop-item ${n.is_read ? '' : 'unread'}">
          <div style="width:34px;height:34px;border-radius:8px;background:${n.is_read?'#f1f5f9':'#e0e7ff'};display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:.95rem">
            ${icons[n.type]||'🔔'}
          </div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:12.5px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n.title||'Notification'}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:1px">${timeAgo(n.created_at)}</div>
          </div>
          ${n.link ? `<a href="${n.link}" style="font-size:11px;color:#4f46e5;font-weight:700;white-space:nowrap">View →</a>` : ''}
        </div>`;
    }).join('');
  } catch { /* silent */ }
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Favorite Toggle ─────────────────────────────────────
document.addEventListener('click', async function(e) {
  const btn = e.target.closest('.fav-btn');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();

  const eventId = btn.dataset.eventId;
  const wasActive = btn.classList.contains('active');

  // Optimistic UI
  btn.classList.toggle('active', !wasActive);
  btn.textContent = !wasActive ? '❤️' : '🤍';
  btn.style.transform = 'scale(1.3)';
  setTimeout(() => btn.style.transform = '', 200);

  try {
    const resp = await fetch(`/events/${eventId}/favorite`, { method: 'POST' });
    const data = await resp.json();
    if (!resp.ok) {
      if (resp.status === 401) { window.location.href = '/auth/login'; return; }
      // Revert
      btn.classList.toggle('active', wasActive);
      btn.textContent = wasActive ? '❤️' : '🤍';
    } else {
      showToast(data.message || (data.favorited ? 'Added to favorites' : 'Removed from favorites'), '', data.favorited ? 'success' : 'info');
      // Remove from favorites page if unfavorited
      if (!data.favorited) {
        const card = btn.closest('[id^="fav-card-"]');
        if (card) {
          card.style.transition = 'all .3s ease';
          card.style.opacity = '0';
          card.style.transform = 'scale(.9)';
          setTimeout(() => card.remove(), 300);
        }
      }
    }
  } catch {
    btn.classList.toggle('active', wasActive);
    btn.textContent = wasActive ? '❤️' : '🤍';
    showToast('Network error', 'Please try again', 'error');
  }
});

// ─── Scroll Animations ───────────────────────────────────
(function initScrollAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.feature-card, .event-card, .edu-card, .kpi-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity .5s ease, transform .5s ease';
    observer.observe(el);
  });
})();

// ─── Counter Animation ───────────────────────────────────
(function initCounters() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count || el.textContent) || 0;
      if (!target) return;
      let start = 0;
      const dur = 1400;
      const step = (timestamp) => {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / dur, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(ease * target) + (el.textContent.includes('+') ? '+' : '');
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.hero-stat-num[data-count], .stat-big-num').forEach(el => {
    observer.observe(el);
  });
})();

// ─── Smooth page search ──────────────────────────────────
(function initSearch() {
  const input = document.querySelector('#hero-search-input, input[name="q"]');
  if (!input || !input.closest('form')) return;
  // Submit on Enter (already handled by form), nothing extra needed
})();

// ─── Admin: Attendance Mark ──────────────────────────────
document.addEventListener('click', async function(e) {
  const btn = e.target.closest('.mark-attendance-btn');
  if (!btn) return;
  const regId = btn.dataset.regId;
  btn.disabled = true;
  btn.textContent = 'Marking…';
  try {
    const resp = await fetch(`/admin/registrations/${regId}/attendance`, { method: 'POST' });
    const data = await resp.json();
    if (data.ok) {
      btn.closest('tr')?.querySelector('.status-cell')?.classList.add('status-attended');
      btn.textContent = '✅ Attended';
      btn.style.background = '#dcfce7';
      btn.style.color = '#166534';
      showToast('Attendance marked', '', 'success');
    }
  } catch { btn.disabled = false; btn.textContent = 'Mark'; }
});

// ─── Card number formatting ──────────────────────────────
document.addEventListener('input', function(e) {
  if (e.target.id === 'card-number') {
    e.target.value = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19);
  }
  if (e.target.id === 'card-expiry') {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length >= 2) v = v.slice(0,2) + '/' + v.slice(2,4);
    e.target.value = v;
  }
});

// ─── Payment method selector ─────────────────────────────
document.addEventListener('click', function(e) {
  const opt = e.target.closest('.payment-method-option');
  if (!opt) return;
  document.querySelectorAll('.payment-method-option').forEach(o => o.classList.remove('selected'));
  opt.classList.add('selected');
  const method = opt.dataset.method;
  document.querySelectorAll('.payment-details').forEach(d => d.style.display = 'none');
  const details = document.getElementById(`details-${method}`);
  if (details) details.style.display = 'block';
  const hiddenInput = document.querySelector('input[name="payment_method"]');
  if (hiddenInput) hiddenInput.value = method;
});

// ─── Auto-dismiss flash messages ─────────────────────────
document.querySelectorAll('.flash-success, .flash-error').forEach(el => {
  setTimeout(() => {
    el.style.transition = 'opacity .4s ease';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 400);
  }, 5000);
});

// ─── Smooth scroll for anchor links ──────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
});

// ─── Init on load ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNotifBadge();
  // Load notif preview on hover
  const notifItem = document.querySelector('.notif-nav-item');
  if (notifItem) {
    let loaded = false;
    notifItem.addEventListener('mouseenter', () => {
      if (!loaded) { loaded = true; refreshNotifPreview(); }
    });
  }
});
