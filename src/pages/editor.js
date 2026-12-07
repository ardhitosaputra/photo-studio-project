/**
 * Interactive Canvas Editor Page
 * Restructured 4-Stage Workflow:
 * 1. Retake Photo (per-slot live camera retake or upload)
 * 2. Filter Photo (monochrome & noir presets, per-slot or apply all)
 * 3. Layout & Frame (Polaroid/Strip/Grid/Duo, monochrome card theme, custom memo)
 * 4. Stickers & Text (placed directly onto the assembled layout & frame)
 */

import { router } from '../router.js';
import { icon } from '../utils/icons.js';
import { showToast } from '../components/toast.js';
import { showModal, closeModal } from '../components/modal.js';
import {
  CAPTURE_MODE,
  CAPTURE_CONFIG,
  FILTERS,
  STICKERS,
  TEXT_FONTS,
  LAYOUT_OPTIONS,
  CAMERA_DEFAULTS,
} from '../utils/constants.js';
import { applyFilterToDataUrl, compositeStickersOnCanvas, loadImage } from '../utils/canvas-utils.js';
import { renderPhotocard, CARD_THEMES } from '../utils/photocard.js';

export function createEditorPage(data = {}) {
  const routerData = router.getData();
  const initialPhotos = data.photos || routerData.photos || [];
  const mode = data.mode || routerData.mode || CAPTURE_MODE.SINGLE;
  const config = CAPTURE_CONFIG[mode] || CAPTURE_CONFIG[CAPTURE_MODE.SINGLE];

  const page = document.createElement('div');
  page.className = 'editor-page';

  if (!initialPhotos.length) {
    page.innerHTML = `
      <div class="editor-header">
        <button class="btn btn-ghost" id="btn-back">
          ${icon('arrowLeft', 20)}
          <span>Back</span>
        </button>
        <span class="editor-title">Studio Editor</span>
        <div></div>
      </div>
      <div class="editor-canvas-area" style="flex-direction: column; gap: var(--space-4); text-align: center;">
        <div style="font-size: 48px;">📷</div>
        <h3 style="font-family: var(--font-display); font-size: var(--text-xl);">No Photos to Edit</h3>
        <p style="color: var(--text-secondary); max-width: 380px;">
          Please capture or upload photos from the camera first.
        </p>
        <button class="btn btn-primary" id="btn-go-camera" style="margin-top: var(--space-4);">
          ${icon('camera', 18)} Go to Camera
        </button>
      </div>
    `;

    requestAnimationFrame(() => {
      page.querySelector('#btn-back')?.addEventListener('click', () => router.navigate('home'));
      page.querySelector('#btn-go-camera')?.addEventListener('click', () => router.navigate('camera', { mode }));
    });

    return page;
  }

  // --- Editor State ---
  const rawPhotos = [...initialPhotos];
  const photoCount = rawPhotos.length;
  const availableLayouts = LAYOUT_OPTIONS[photoCount] ||
    (photoCount === 2 ? LAYOUT_OPTIONS[2] : (photoCount >= 4 ? LAYOUT_OPTIONS[4] : LAYOUT_OPTIONS[1]));

  let activeIndex = 0;
  let activeTab = 'retake'; // 'retake' | 'filters' | 'layout' | 'stickers' | 'text'
  let activeStickerCategory = 'symbols';
  let selectedStickerId = null;
  let isCompositing = false;
  let isRenderingLayout = false;

  // Layout, Frame & Typography state (moved here from export.js)
  let selectedLayout = availableLayouts[0]?.id || 'polaroid';
  let selectedThemeId = 'white';
  let memoText = '';

  // Text tool state
  let activeFontId = 'space';
  let activeTextColor = '#ffffff';
  let textInputValue = '';

  // Per-photo filter state & card-level stickers/text
  const photoEdits = rawPhotos.map(() => ({ filter: 'none' }));
  let cardStickers = []; // Placed directly on top of the assembled layout & frame

  // Pre-load image elements for fast switching
  const loadedImages = [];
  rawPhotos.forEach((src, idx) => {
    const img = new Image();
    img.src = src;
    loadedImages[idx] = img;
  });

  page.innerHTML = `
    <!-- Header -->
    <div class="editor-header">
      <button class="btn btn-ghost" id="btn-back" title="Back to Camera">
        ${icon('arrowLeft', 18)}
        <span class="header-btn-label">Camera</span>
      </button>
      <div class="editor-header-center">
        <span class="editor-title">Studio Editor</span>
        <span class="badge editor-mode-badge">${icon(config.iconName || 'camera', 13)} <span>${config.label}</span></span>
      </div>
      <button class="btn btn-primary btn-sm" id="btn-done">
        ${icon('check', 16)}
        <span id="btn-done-text">Done</span>
      </button>
    </div>

    <!-- Multi-slot Photo Selector (Visible on Retake & Filters steps) -->
    ${rawPhotos.length > 1 ? `
      <div class="photo-slot-bar" id="photo-slot-bar">
        ${rawPhotos.map((src, i) => `
          <div class="photo-slot-item ${i === activeIndex ? 'active' : ''}" data-index="${i}">
            <img src="${src}" alt="Slot ${i + 1}" />
            <span class="photo-slot-badge">#${i + 1}</span>
          </div>
        `).join('')}
        <button class="apply-all-btn" id="btn-apply-all-filter" title="Apply active filter to all photos">
          Apply Filter All
        </button>
      </div>
    ` : ''}

    <!-- Main Editor Canvas Area -->
    <div class="editor-canvas-area" id="canvas-area">
      <div class="editor-canvas-wrapper" id="canvas-wrapper">
        <canvas id="editor-canvas"></canvas>
        <div class="sticker-canvas" id="sticker-container" style="display: none;"></div>
      </div>
    </div>

    <!-- Bottom Drawer Panels -->
    <div class="editor-panel open" id="editor-panel">
      <div class="editor-panel-inner" id="panel-content">
        <!-- Rendered dynamically depending on active tab -->
      </div>
    </div>

    <!-- Toolbar (Flow: Retake -> Filters -> Layout -> Stickers -> Text) -->
    <div class="editor-toolbar">
      <div class="toolbar">
        <div class="toolbar-item ${activeTab === 'retake' ? 'active' : ''}" data-tab="retake">
          ${icon('retake', 18)}
          <span>Retake</span>
        </div>
        <div class="toolbar-item ${activeTab === 'filters' ? 'active' : ''}" data-tab="filters">
          ${icon('palette', 18)}
          <span>Filters</span>
        </div>
        <div class="toolbar-item ${activeTab === 'layout' ? 'active' : ''}" data-tab="layout">
          ${icon('frame', 18)}
          <span>Layout</span>
        </div>
        <div class="toolbar-item ${activeTab === 'stickers' ? 'active' : ''}" data-tab="stickers">
          ${icon('sticker', 18)}
          <span>Stickers</span>
        </div>
        <div class="toolbar-item ${activeTab === 'text' ? 'active' : ''}" data-tab="text">
          ${icon('type', 18)}
          <span>Text</span>
        </div>
      </div>
    </div>

    <input type="file" id="retake-file-input" accept="image/*" style="display:none;" />
  `;

  requestAnimationFrame(() => {
    const canvas = page.querySelector('#editor-canvas');
    const wrapper = page.querySelector('#canvas-wrapper');
    const stickerContainer = page.querySelector('#sticker-container');
    const panel = page.querySelector('#editor-panel');
    const panelContent = page.querySelector('#panel-content');
    const slotBar = page.querySelector('#photo-slot-bar');
    const retakeFileInput = page.querySelector('#retake-file-input');

    const isCardMode = () => activeTab === 'layout' || activeTab === 'stickers' || activeTab === 'text';

    // Initial render
    syncSlotBarVisibility();
    renderMainCanvas();
    renderStickerOverlay();
    renderPanel();

    function syncSlotBarVisibility() {
      if (slotBar) {
        slotBar.style.display = isCardMode() ? 'none' : 'flex';
      }
      if (stickerContainer) {
        stickerContainer.style.display = isCardMode() ? 'block' : 'none';
      }
    }

    function updateSlotThumbnails() {
      if (!slotBar) return;
      slotBar.querySelectorAll('.photo-slot-item').forEach((el, i) => {
        el.classList.toggle('active', i === activeIndex);
        const imgEl = el.querySelector('img');
        if (imgEl && rawPhotos[i]) {
          imgEl.src = rawPhotos[i];
        }
      });
    }

    // --- Keyboard Shortcuts ---
    const handleEditorKeyDown = (e) => {
      if (e.target.matches('input, textarea')) return;

      // Delete selected sticker/text
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedStickerId && isCardMode()) {
        e.preventDefault();
        cardStickers = cardStickers.filter(s => s.id !== selectedStickerId);
        selectedStickerId = null;
        renderStickerOverlay();
        showToast('Item deleted', 'info', 1200);
        return;
      }

      // Escape deselects
      if (e.key === 'Escape' && selectedStickerId) {
        selectedStickerId = null;
        renderStickerOverlay();
        return;
      }

      // 1-4 switch photo slot when in Retake or Filters mode
      if (!isCardMode() && ['1', '2', '3', '4'].includes(e.key)) {
        const slotIdx = parseInt(e.key, 10) - 1;
        if (slotIdx >= 0 && slotIdx < rawPhotos.length && slotIdx !== activeIndex) {
          activeIndex = slotIdx;
          updateSlotThumbnails();
          renderMainCanvas();
          renderPanel();
        }
      }
    };
    window.addEventListener('keydown', handleEditorKeyDown);

    // --- Back to Camera Handler ---
    page.querySelector('#btn-back')?.addEventListener('click', () => {
      if (confirm('Start camera session again? Current edits will be lost.')) {
        window.removeEventListener('keydown', handleEditorKeyDown);
        router.navigate('camera', { mode });
      }
    });

    // --- Helper: Build filtered photos array ---
    async function getFilteredPhotos() {
      const results = [];
      for (let i = 0; i < rawPhotos.length; i++) {
        const filterObj = FILTERS.find(f => f.id === photoEdits[i].filter);
        const filterCSS = filterObj?.css || 'none';
        results.push(await applyFilterToDataUrl(rawPhotos[i], filterCSS));
      }
      return results;
    }

    // --- Done / Finish Handler ---
    page.querySelector('#btn-done')?.addEventListener('click', async () => {
      if (isCompositing) return;
      isCompositing = true;

      const doneBtnText = page.querySelector('#btn-done-text');
      if (doneBtnText) doneBtnText.textContent = 'Rendering...';

      try {
        showToast('Rendering final photocard...', 'info', 1500);

        const filteredPhotos = await getFilteredPhotos();
        const photocard = await renderPhotocard({
          photos: filteredPhotos,
          layout: selectedLayout,
          themeId: selectedThemeId,
          memoText,
        });

        const displayWidth = isCardMode() ? (canvas.clientWidth || 480) : 480;
        const finalPhotocard = await compositeStickersOnCanvas(
          photocard.canvas,
          cardStickers,
          displayWidth
        );

        window.removeEventListener('keydown', handleEditorKeyDown);
        showToast('Photocard ready!', 'success');
        router.navigate('export', {
          finalPhotocard: {
            dataUrl: finalPhotocard.dataUrl,
            blob: finalPhotocard.blob,
          },
          finalPhotos: filteredPhotos,
          mode,
        });
      } catch (err) {
        console.error('Compositing error:', err);
        showToast('Failed to render photocard. Please try again.', 'error');
      } finally {
        isCompositing = false;
        if (doneBtnText) doneBtnText.textContent = 'Done';
      }
    });

    // --- Photo Slot Switching ---
    if (slotBar) {
      slotBar.addEventListener('click', (e) => {
        const item = e.target.closest('.photo-slot-item');
        if (!item) return;

        const newIndex = parseInt(item.dataset.index, 10);
        if (newIndex === activeIndex) return;

        activeIndex = newIndex;
        updateSlotThumbnails();
        renderMainCanvas();
        renderPanel();
      });

      // Apply Filter to All
      page.querySelector('#btn-apply-all-filter')?.addEventListener('click', () => {
        const currentFilter = photoEdits[activeIndex].filter;
        photoEdits.forEach(p => (p.filter = currentFilter));
        showToast(`Filter applied to all ${rawPhotos.length} photos!`, 'success');
      });
    }

    // --- Replace Photo via File Upload ---
    retakeFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const dataUrl = await readFileAsDataURL(file);
      replacePhotoAtSlot(activeIndex, dataUrl);
      retakeFileInput.value = '';
      showToast(`Photo #${activeIndex + 1} replaced!`, 'success', 1800);
    });

    function replacePhotoAtSlot(index, dataUrl) {
      rawPhotos[index] = dataUrl;
      const img = new Image();
      img.src = dataUrl;
      loadedImages[index] = img;
      updateSlotThumbnails();
      renderMainCanvas();
      renderPanel();
    }

    // --- Toolbar Tabs Switching ---
    page.querySelector('.toolbar')?.addEventListener('click', (e) => {
      const item = e.target.closest('.toolbar-item');
      if (!item) return;

      const tab = item.dataset.tab;
      if (activeTab === tab) {
        panel.classList.toggle('open');
      } else {
        const wasCardMode = isCardMode();
        activeTab = tab;
        panel.classList.add('open');
        page.querySelectorAll('.toolbar-item').forEach(el => el.classList.remove('active'));
        item.classList.add('active');

        syncSlotBarVisibility();
        if (wasCardMode !== isCardMode()) {
          renderMainCanvas();
        }
        renderStickerOverlay();
        renderPanel();
      }
    });

    // --- Render Main Canvas (Individual Shot in Retake/Filters, Full Photocard in Layout/Stickers/Text) ---
    async function renderMainCanvas() {
      if (isCardMode()) {
        if (isRenderingLayout) return;
        isRenderingLayout = true;
        try {
          const filteredPhotos = await getFilteredPhotos();
          const photocard = await renderPhotocard({
            photos: filteredPhotos,
            layout: selectedLayout,
            themeId: selectedThemeId,
            memoText,
          });
          canvas.width = photocard.canvas.width;
          canvas.height = photocard.canvas.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(photocard.canvas, 0, 0);
        } catch (err) {
          console.error('Layout preview render error:', err);
        } finally {
          isRenderingLayout = false;
        }
        return;
      }

      const img = loadedImages[activeIndex];
      if (!img || !img.complete) {
        loadImage(rawPhotos[activeIndex]).then(loadedImg => {
          loadedImages[activeIndex] = loadedImg;
          if (!isCardMode()) renderMainCanvas();
        });
        return;
      }

      const w = img.naturalWidth || img.width || 1280;
      const h = img.naturalHeight || img.height || 960;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      const edit = photoEdits[activeIndex];
      const filterObj = FILTERS.find(f => f.id === edit.filter);

      ctx.save();
      if (filterObj && filterObj.css) {
        ctx.filter = filterObj.css;
      }
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    }

    // --- Render Interactive Sticker & Text Overlay (on Layout/Frame) ---
    function renderStickerOverlay() {
      stickerContainer.innerHTML = '';
      if (!isCardMode()) return;

      cardStickers.forEach((sticker) => {
        const el = document.createElement('div');
        const isText = sticker.type === 'text';
        el.className = `sticker-item ${isText ? 'text-item' : ''} ${sticker.id === selectedStickerId ? 'selected' : ''}`;
        el.dataset.id = sticker.id;

        el.style.left = `${sticker.x}%`;
        el.style.top = `${sticker.y}%`;
        el.style.transform = `translate(-50%, -50%) rotate(${sticker.rotation || 0}deg)`;
        el.style.fontSize = `${sticker.size || (isText ? 34 : 44)}px`;

        if (isText) {
          el.innerHTML = `
            <span style="font-family: ${sticker.font || "'Space Grotesk', sans-serif"}; color: ${sticker.color || '#ffffff'}; text-shadow: 0 2px 8px ${sticker.color === '#000000' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.85)'}; font-weight: 600; white-space: nowrap; line-height: 1.1; user-select: none;">
              ${sticker.content}
            </span>
            <div class="sticker-delete" title="Delete text">✕</div>
            <div class="sticker-resize" title="Resize text"></div>
          `;
        } else {
          el.innerHTML = `
            <span>${sticker.content}</span>
            <div class="sticker-delete" title="Delete sticker">✕</div>
            <div class="sticker-resize" title="Resize sticker"></div>
          `;
        }

        setupStickerInteractions(el, sticker, wrapper);
        stickerContainer.appendChild(el);
      });
    }

    // --- Setup Sticker Drag & Resize ---
    function setupStickerInteractions(el, sticker, container) {
      let isDragging = false;
      let isResizing = false;
      let startX = 0, startY = 0;
      let startSize = sticker.size || 44;

      el.addEventListener('pointerdown', (e) => {
        if (e.target.classList.contains('sticker-delete')) {
          e.stopPropagation();
          cardStickers = cardStickers.filter(s => s.id !== sticker.id);
          selectedStickerId = null;
          renderStickerOverlay();
          return;
        }

        if (e.target.classList.contains('sticker-resize')) {
          e.stopPropagation();
          isResizing = true;
          startX = e.clientX;
          startSize = sticker.size || 44;
          el.setPointerCapture(e.pointerId);
          return;
        }

        isDragging = true;
        selectedStickerId = sticker.id;
        startX = e.clientX;
        startY = e.clientY;
        el.setPointerCapture(e.pointerId);

        container.querySelectorAll('.sticker-item').forEach(s => s.classList.remove('selected'));
        el.classList.add('selected');
      });

      el.addEventListener('pointermove', (e) => {
        if (isDragging) {
          const rect = container.getBoundingClientRect();
          const deltaX = ((e.clientX - startX) / rect.width) * 100;
          const deltaY = ((e.clientY - startY) / rect.height) * 100;

          sticker.x = Math.max(5, Math.min(95, sticker.x + deltaX));
          sticker.y = Math.max(5, Math.min(95, sticker.y + deltaY));

          startX = e.clientX;
          startY = e.clientY;

          el.style.left = `${sticker.x}%`;
          el.style.top = `${sticker.y}%`;
        } else if (isResizing) {
          const delta = e.clientX - startX;
          const newSize = Math.max(20, Math.min(130, startSize + delta));
          sticker.size = newSize;
          el.style.fontSize = `${newSize}px`;
        }
      });

      const stopInteraction = (e) => {
        if (isDragging || isResizing) {
          isDragging = false;
          isResizing = false;
          try {
            el.releasePointerCapture(e.pointerId);
          } catch {}
        }
      };

      el.addEventListener('pointerup', stopInteraction);
      el.addEventListener('pointercancel', stopInteraction);
    }

    // --- Quick Camera Retake Modal ---
    function openRetakeModal(slotIndex) {
      let modalStream = null;
      let facing = CAMERA_DEFAULTS.facingMode;

      const modalBody = document.createElement('div');
      modalBody.className = 'retake-modal-body';
      modalBody.innerHTML = `
        <div class="retake-video-box">
          <video id="retake-video" autoplay playsinline muted></video>
          <canvas id="retake-canvas" style="display:none;"></canvas>
        </div>
        <div class="retake-modal-actions">
          <button class="btn btn-secondary btn-sm" id="btn-retake-flip" title="Flip Camera">
            ${icon('flipCamera', 16)} Flip
          </button>
          <button class="btn btn-primary" id="btn-retake-snap">
            ${icon('camera', 18)} Capture Shot #${slotIndex + 1}
          </button>
        </div>
      `;

      const videoEl = modalBody.querySelector('#retake-video');
      const canvasEl = modalBody.querySelector('#retake-canvas');
      const flipBtn = modalBody.querySelector('#btn-retake-flip');
      const snapBtn = modalBody.querySelector('#btn-retake-snap');

      const stopModalStream = () => {
        if (modalStream) {
          modalStream.getTracks().forEach(t => t.stop());
          modalStream = null;
        }
      };

      const startModalStream = async () => {
        stopModalStream();
        try {
          modalStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: facing,
              width: { ideal: CAMERA_DEFAULTS.width },
              height: { ideal: CAMERA_DEFAULTS.height },
            },
            audio: false,
          });
          videoEl.srcObject = modalStream;
          videoEl.style.transform = facing === 'user' ? 'scaleX(-1)' : 'none';
        } catch (err) {
          console.warn('Retake camera unavailable:', err);
          showToast('Camera unavailable. Try replacing from file instead.', 'warning');
          stopModalStream();
          closeModal();
        }
      };

      flipBtn.addEventListener('click', () => {
        facing = facing === 'user' ? 'environment' : 'user';
        startModalStream();
      });

      snapBtn.addEventListener('click', () => {
        const vw = videoEl.videoWidth || 1280;
        const vh = videoEl.videoHeight || 960;
        const targetAspect = 4 / 3;
        let sx = 0, sy = 0, sw = vw, sh = vh;
        if (vw / vh > targetAspect) {
          sw = vh * targetAspect;
          sx = (vw - sw) / 2;
        } else {
          sh = vw / targetAspect;
          sy = (vh - sh) / 2;
        }

        canvasEl.width = 1280;
        canvasEl.height = 960;
        const ctx = canvasEl.getContext('2d');
        if (facing === 'user') {
          ctx.translate(canvasEl.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, canvasEl.width, canvasEl.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        const newDataUrl = canvasEl.toDataURL('image/png');
        stopModalStream();
        closeModal();
        replacePhotoAtSlot(slotIndex, newDataUrl);
        showToast(`Photo #${slotIndex + 1} updated!`, 'success', 1800);
      });

      showModal(`Retake Photo #${slotIndex + 1}`, modalBody);
      startModalStream();

      // Ensure stream stops if user closes modal via X, backdrop, or Escape
      const modalOverlay = document.getElementById('modal-overlay');
      if (modalOverlay) {
        const observer = new MutationObserver(() => {
          if (!modalOverlay.classList.contains('active')) {
            stopModalStream();
            observer.disconnect();
          }
        });
        observer.observe(modalOverlay, { attributes: true, attributeFilter: ['class'] });
      }
    }

    // --- Render Bottom Panel (Drawer Tabs) ---
    function renderPanel() {
      const edit = photoEdits[activeIndex];

      if (activeTab === 'retake') {
        panelContent.innerHTML = `
          <div class="editor-panel-header">
            <span class="editor-panel-title">1. Retake Photo</span>
            <span style="font-size: var(--text-xs); color: var(--text-muted);">Slot #${activeIndex + 1} of ${rawPhotos.length}</span>
          </div>
          <div class="retake-panel-content">
            ${rawPhotos.length > 1 ? `
              <div class="retake-slot-pills" id="retake-slot-pills">
                ${rawPhotos.map((_, i) => `
                  <button class="sticker-category-btn ${i === activeIndex ? 'active' : ''}" data-slot="${i}">
                    Shot #${i + 1}
                  </button>
                `).join('')}
              </div>
            ` : ''}
            <div class="retake-action-row">
              <button class="btn btn-primary btn-sm" id="btn-open-retake-cam">
                ${icon('camera', 16)} Retake Photo #${activeIndex + 1}
              </button>
              <button class="btn btn-secondary btn-sm" id="btn-replace-upload">
                ${icon('upload', 16)} Replace from File
              </button>
            </div>
          </div>
        `;

        panelContent.querySelector('#retake-slot-pills')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-slot]');
          if (!btn) return;
          activeIndex = parseInt(btn.dataset.slot, 10);
          updateSlotThumbnails();
          renderMainCanvas();
          renderPanel();
        });

        panelContent.querySelector('#btn-open-retake-cam')?.addEventListener('click', () => {
          openRetakeModal(activeIndex);
        });

        panelContent.querySelector('#btn-replace-upload')?.addEventListener('click', () => {
          retakeFileInput?.click();
        });

      } else if (activeTab === 'filters') {
        panelContent.innerHTML = `
          <div class="editor-panel-header">
            <span class="editor-panel-title">2. Photo Filters (${FILTERS.length})</span>
            <span style="font-size: var(--text-xs); color: var(--text-muted);">Shot #${activeIndex + 1}</span>
          </div>
          <div class="filter-list" id="filter-list">
            ${FILTERS.map(f => `
              <div class="filter-item ${f.id === edit.filter ? 'active' : ''}" data-filter="${f.id}">
                <div class="filter-thumb">
                  <div style="width: 100%; height: 100%; background: var(--bg-surface-hover); filter: ${f.css || 'none'}; border-radius: var(--radius-md);">
                    <img src="${rawPhotos[activeIndex]}" style="width: 100%; height: 100%; object-fit: cover;" />
                  </div>
                </div>
                <span class="filter-name">${f.name}</span>
              </div>
            `).join('')}
          </div>
        `;

        panelContent.querySelector('#filter-list')?.addEventListener('click', (e) => {
          const item = e.target.closest('.filter-item');
          if (!item) return;

          edit.filter = item.dataset.filter;
          panelContent.querySelectorAll('.filter-item').forEach(el => el.classList.remove('active'));
          item.classList.add('active');
          renderMainCanvas();
        });

      } else if (activeTab === 'layout') {
        panelContent.innerHTML = `
          <div class="editor-panel-header">
            <span class="editor-panel-title">3. Layout &amp; Frame</span>
            <span style="font-size: var(--text-xs); color: var(--text-muted);">${photoCount} ${photoCount === 1 ? 'Shot' : 'Shots'}</span>
          </div>
          <div class="editor-layout-controls">
            <div class="editor-layout-options" id="editor-layout-options">
              ${availableLayouts.map(l => `
                <button class="editor-layout-btn ${l.id === selectedLayout ? 'active' : ''}" data-layout="${l.id}">
                  ${icon(l.iconName || 'frame', 18)}
                  <span>${l.name}</span>
                </button>
              `).join('')}
            </div>

            <div class="editor-theme-memo-row">
              <div class="theme-swatches" id="editor-theme-swatches">
                ${CARD_THEMES.map(t => `
                  <button class="theme-swatch ${t.id === selectedThemeId ? 'active' : ''}"
                          data-theme="${t.id}"
                          title="${t.name}"
                          style="background-color: ${t.bg}; border: 1px solid ${t.border};">
                  </button>
                `).join('')}
              </div>
              <input type="text" class="custom-text-input" id="editor-memo-input" placeholder="Caption / Memo (optional)" maxlength="45" value="${memoText}" />
            </div>
          </div>
        `;

        panelContent.querySelector('#editor-layout-options')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-layout]');
          if (!btn) return;
          selectedLayout = btn.dataset.layout;
          panelContent.querySelectorAll('.editor-layout-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          renderMainCanvas();
        });

        panelContent.querySelector('#editor-theme-swatches')?.addEventListener('click', (e) => {
          const swatch = e.target.closest('[data-theme]');
          if (!swatch) return;
          selectedThemeId = swatch.dataset.theme;
          panelContent.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
          swatch.classList.add('active');
          renderMainCanvas();
        });

        let memoTimer = null;
        panelContent.querySelector('#editor-memo-input')?.addEventListener('input', (e) => {
          memoText = e.target.value;
          clearTimeout(memoTimer);
          memoTimer = setTimeout(() => {
            renderMainCanvas();
          }, 250);
        });

      } else if (activeTab === 'stickers') {
        const categoryList = Object.keys(STICKERS);

        panelContent.innerHTML = `
          <div class="editor-panel-header">
            <span class="editor-panel-title">4. Stickers on Frame</span>
            <span style="font-size: var(--text-xs); color: var(--text-muted);">${cardStickers.filter(s => s.type !== 'text').length} added</span>
          </div>

          <div class="sticker-categories" id="sticker-categories">
            ${categoryList.map(cat => `
              <button class="sticker-category-btn ${cat === activeStickerCategory ? 'active' : ''}" data-category="${cat}">
                ${cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            `).join('')}
          </div>

          <div class="sticker-grid" id="sticker-grid">
            ${(STICKERS[activeStickerCategory] || []).map(s => `
              <div class="sticker-picker-item ripple" data-content="${s.content}" title="${s.label}">
                <span>${s.content}</span>
              </div>
            `).join('')}
          </div>
        `;

        panelContent.querySelector('#sticker-categories')?.addEventListener('click', (e) => {
          const btn = e.target.closest('.sticker-category-btn');
          if (!btn) return;
          activeStickerCategory = btn.dataset.category;
          renderPanel();
        });

        panelContent.querySelector('#sticker-grid')?.addEventListener('click', (e) => {
          const item = e.target.closest('.sticker-picker-item');
          if (!item) return;

          const content = item.dataset.content;
          const newSticker = {
            id: 'stk_' + Date.now(),
            content,
            x: 45 + Math.random() * 10,
            y: 45 + Math.random() * 10,
            size: 44,
            rotation: 0,
          };

          cardStickers.push(newSticker);
          selectedStickerId = newSticker.id;
          renderStickerOverlay();
          showToast(`Sticker ${content} placed on frame! Drag to move.`, 'info', 1800);
        });

      } else if (activeTab === 'text') {
        panelContent.innerHTML = `
          <div class="editor-panel-header">
            <span class="editor-panel-title">4. Text on Frame</span>
            <span style="font-size: var(--text-xs); color: var(--text-muted);">${cardStickers.filter(s => s.type === 'text').length} texts</span>
          </div>

          <div class="text-editor-controls">
            <div class="text-input-group">
              <input type="text" class="custom-text-input" id="custom-text-input" placeholder="Type text here..." maxlength="40" value="${textInputValue}" />
              <button class="btn btn-primary btn-sm" id="btn-add-custom-text">
                ${icon('check', 16)} Add
              </button>
            </div>

            <div class="font-options-row" id="font-options-row">
              ${TEXT_FONTS.map(f => `
                <button class="font-option-btn ${f.id === activeFontId ? 'active' : ''}" data-font="${f.id}" style="font-family: ${f.fontFamily};">
                  ${f.name}
                </button>
              `).join('')}
            </div>

            <div class="text-color-row">
              <span style="font-size: var(--text-xs); color: var(--text-secondary); font-weight: 500;">Color:</span>
              <div class="text-color-swatches" id="text-color-swatches">
                <button class="text-color-btn ${activeTextColor === '#ffffff' ? 'active' : ''}" data-color="#ffffff" title="White" style="background: #ffffff;"></button>
                <button class="text-color-btn ${activeTextColor === '#000000' ? 'active' : ''}" data-color="#000000" title="Black" style="background: #000000; border: 1px solid #555;"></button>
              </div>
            </div>
          </div>
        `;

        const textInput = panelContent.querySelector('#custom-text-input');
        const addBtn = panelContent.querySelector('#btn-add-custom-text');
        const fontRow = panelContent.querySelector('#font-options-row');
        const colorSwatches = panelContent.querySelector('#text-color-swatches');

        textInput?.addEventListener('input', (e) => {
          textInputValue = e.target.value;
        });

        textInput?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addBtn?.click();
          }
        });

        fontRow?.addEventListener('click', (e) => {
          const btn = e.target.closest('.font-option-btn');
          if (!btn) return;
          activeFontId = btn.dataset.font;
          fontRow.querySelectorAll('.font-option-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });

        colorSwatches?.addEventListener('click', (e) => {
          const btn = e.target.closest('.text-color-btn');
          if (!btn) return;
          activeTextColor = btn.dataset.color;
          colorSwatches.querySelectorAll('.text-color-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });

        addBtn?.addEventListener('click', () => {
          const content = (textInput?.value || textInputValue).trim();
          if (!content) {
            showToast('Please type some text first', 'warning');
            textInput?.focus();
            return;
          }

          const selectedFontObj = TEXT_FONTS.find(f => f.id === activeFontId) || TEXT_FONTS[0];
          const newTextSticker = {
            id: 'txt_' + Date.now(),
            type: 'text',
            content,
            font: selectedFontObj.fontFamily,
            color: activeTextColor,
            x: 50,
            y: 50,
            size: 34,
            rotation: 0,
          };

          cardStickers.push(newTextSticker);
          selectedStickerId = newTextSticker.id;
          textInputValue = '';
          if (textInput) textInput.value = '';

          renderStickerOverlay();
          showToast(`Added text "${content}" to frame! Drag to move.`, 'success', 2000);
        });
      }
    }
  });

  return page;
}

function readFileAsDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}
