/**
 * Export & Share Page
 * Displays the finalized photocard rendered in the Editor along with:
 * - High-Res Unified Photocard PNG Download & Individual Shots Download
 * - Print-Ready Output with CSS @media print
 * - Social Media Sharing (Web Share API, Clipboard Copy, WhatsApp, Twitter/X, Facebook)
 */

import { router } from '../router.js';
import { icon } from '../utils/icons.js';
import { showToast } from '../components/toast.js';
import { showModal, closeModal } from '../components/modal.js';
import { CAPTURE_MODE, CAPTURE_CONFIG } from '../utils/constants.js';

export function createExportPage(data = {}) {
  const routerData = router.getData();
  const finalPhotocard = data.finalPhotocard || routerData.finalPhotocard || null;
  const finalPhotos = data.finalPhotos || routerData.finalPhotos || [];
  const mode = data.mode || routerData.mode || CAPTURE_MODE.SINGLE;
  const config = CAPTURE_CONFIG[mode] || CAPTURE_CONFIG[CAPTURE_MODE.SINGLE];

  const page = document.createElement('div');
  page.className = 'export-page';

  if (!finalPhotocard?.dataUrl) {
    page.innerHTML = `
      <div class="export-header">
        <button class="btn btn-ghost" id="btn-back">
          ${icon('arrowLeft', 20)}
          <span>Editor</span>
        </button>
        <span class="export-title">Export &amp; Share</span>
        <div></div>
      </div>
      <div class="export-content" style="justify-content: center; text-align: center;">
        <div style="font-size: 48px;">🖼️</div>
        <h3 style="font-family: var(--font-display); font-size: var(--text-xl);">No Final Photocard Found</h3>
        <p style="color: var(--text-secondary); max-width: 360px;">
          Please capture and style your photos in the studio editor first.
        </p>
        <button class="btn btn-primary" id="btn-go-home" style="margin-top: var(--space-4);">
          ${icon('camera', 18)} Start New Session
        </button>
      </div>
    `;

    requestAnimationFrame(() => {
      page.querySelector('#btn-back')?.addEventListener('click', () => router.navigate('editor'));
      page.querySelector('#btn-go-home')?.addEventListener('click', () => router.navigate('home'));
    });

    return page;
  }

  const photoCount = finalPhotos.length;

  page.innerHTML = `
    <!-- Header -->
    <div class="export-header no-print">
      <button class="btn btn-ghost" id="btn-back">
        ${icon('arrowLeft', 18)}
        <span>Editor</span>
      </button>
      <div class="export-header-center">
        <span class="export-title">Export &amp; Share</span>
        <span class="badge export-mode-badge" style="gap: 6px;">${icon(config.iconName || 'camera', 13)} <span>${config.label}</span></span>
      </div>
      <button class="btn btn-ghost" id="btn-new">
        <span>New Session</span>
      </button>
    </div>

    <!-- Workspace: Left/Center Photocard Preview + Right Sidebar (Desktop) / Bottom Actions (Mobile) -->
    <div class="export-workspace">
      <div class="export-preview-area">
        <!-- Fixed Photocard Preview Container (Print Target) -->
        <div class="export-preview print-content" id="export-preview-card" style="display: flex; justify-content: center; background: transparent; box-shadow: none; border: none;">
          <img id="photocard-preview-img" src="${finalPhotocard.dataUrl}" alt="Final Photocard" />
        </div>
      </div>

      <!-- Export & Share Sidebar -->
      <aside class="export-sidebar no-print">
        <div class="export-sidebar-header">
          <span class="export-sidebar-title">Export &amp; Share</span>
          <span class="export-sidebar-sub">Your photocard is ready</span>
        </div>

        <!-- Action Buttons Grid -->
        <div class="export-actions">
          <button class="export-action-btn" id="btn-download" title="Save Photocard PNG">
            <div class="export-action-icon download">${icon('download', 22)}</div>
            <div class="export-action-text">
              <div class="export-action-label">Download</div>
              <div class="export-action-desc">High-Res PNG</div>
            </div>
          </button>

          <button class="export-action-btn" id="btn-print" title="Print physical photocard">
            <div class="export-action-icon print">${icon('printer', 22)}</div>
            <div class="export-action-text">
              <div class="export-action-label">Print</div>
              <div class="export-action-desc">Print Ready</div>
            </div>
          </button>

          <button class="export-action-btn" id="btn-share" title="Share to social media">
            <div class="export-action-icon share">${icon('share', 22)}</div>
            <div class="export-action-text">
              <div class="export-action-label">Share</div>
              <div class="export-action-desc">Socials &amp; Copy</div>
            </div>
          </button>
        </div>

        <!-- Secondary Download: Individual Raw Photos -->
        ${photoCount > 1 ? `
          <button class="secondary-download-btn" id="btn-download-individual">
            Download individual photos (${photoCount} shots)
          </button>
        ` : ''}
      </aside>
    </div>
  `;

  requestAnimationFrame(() => {
    // --- Back to Editor ---
    page.querySelector('#btn-back')?.addEventListener('click', () => {
      router.navigate('editor');
    });

    // --- Start New Session ---
    page.querySelector('#btn-new')?.addEventListener('click', () => {
      if (confirm('Start a new photobooth session?')) {
        router.navigate('home');
      }
    });

    // --- Download Compiled Photocard ---
    page.querySelector('#btn-download')?.addEventListener('click', () => {
      const filename = `PhotoStudio_${Date.now()}.png`;
      const link = document.createElement('a');
      link.download = filename;
      link.href = finalPhotocard.dataUrl;
      link.click();

      showToast('Photocard downloaded in high resolution!', 'success');
    });

    // --- Download Individual Photos ---
    page.querySelector('#btn-download-individual')?.addEventListener('click', () => {
      finalPhotos.forEach((src, idx) => {
        const link = document.createElement('a');
        link.download = `PhotoStudio_shot_${Date.now()}_${idx + 1}.png`;
        link.href = src;
        link.click();
      });
      showToast(`Downloaded ${photoCount} individual shots!`, 'success');
    });

    // --- Print Photocard ---
    page.querySelector('#btn-print')?.addEventListener('click', () => {
      window.print();
    });

    // --- Share Action (Web Share or Fallback Modal) ---
    page.querySelector('#btn-share')?.addEventListener('click', async () => {
      if (!finalPhotocard?.blob) {
        showToast('Photocard is not ready yet', 'warning');
        return;
      }

      const file = new File([finalPhotocard.blob], `PhotoStudio_${Date.now()}.png`, { type: 'image/png' });

      // Mobile Native Web Share API
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'My Photo Studio Photocard',
            text: 'Look at my minimalist noir photocard! Made with Photo Studio #PhotoStudio #Noir',
            files: [file],
          });
          showToast('Shared successfully!', 'success');
          return;
        } catch (err) {
          if (err.name !== 'AbortError') {
            console.debug('Web share cancelled or unsupported:', err);
          } else {
            return;
          }
        }
      }

      // Desktop / Fallback Share Modal
      openShareModal(finalPhotocard);
    });
  });

  return page;
}

/**
 * Open Desktop / Fallback Share Modal
 */
function openShareModal(photocard) {
  const shareText = encodeURIComponent('Look at my minimalist noir photocard! Made with Photo Studio #PhotoStudio #Noir');
  const shareUrl = encodeURIComponent(window.location.origin);

  const modalBody = document.createElement('div');
  modalBody.className = 'share-options';
  modalBody.innerHTML = `
    <!-- Copy Image to Clipboard -->
    <div class="share-option" id="opt-copy-image">
      <div class="share-option-icon copy">${icon('image', 20)}</div>
      <div>
        <div class="share-option-name">Copy Image</div>
        <div style="font-size: 11px; color: var(--text-muted);">Paste in chat / Discord</div>
      </div>
    </div>

    <!-- WhatsApp Intent -->
    <a href="https://api.whatsapp.com/send?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-option">
      <div class="share-option-icon">${icon('message', 20)}</div>
      <div>
        <div class="share-option-name">WhatsApp</div>
        <div style="font-size: 11px; color: var(--text-muted);">Send to friend/status</div>
      </div>
    </a>

    <!-- Twitter / X Intent -->
    <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-option">
      <div class="share-option-icon">${icon('twitter', 20)}</div>
      <div>
        <div class="share-option-name">Twitter / X</div>
        <div style="font-size: 11px; color: var(--text-muted);">Post a tweet</div>
      </div>
    </a>

    <!-- Facebook Intent -->
    <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer" class="share-option">
      <div class="share-option-icon">${icon('facebook', 20)}</div>
      <div>
        <div class="share-option-name">Facebook</div>
        <div style="font-size: 11px; color: var(--text-muted);">Share to timeline</div>
      </div>
    </a>
  `;

  modalBody.querySelector('#opt-copy-image')?.addEventListener('click', async () => {
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': photocard.blob }),
        ]);
        showToast('Photocard image copied to clipboard! Ready to paste (Ctrl+V).', 'success', 3500);
        closeModal();
      } catch (err) {
        console.warn('Clipboard write image failed:', err);
        showToast('Browser blocked clipboard image write. Use Download instead.', 'warning');
      }
    } else {
      showToast('Clipboard image write not supported on this browser', 'info');
    }
  });

  showModal('Share Photocard', modalBody);
}
