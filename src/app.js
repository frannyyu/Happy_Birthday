/**
 * src/app.js
 * Main orchestrator for Birthday Starlight Post (Simplified Chinese + Huawei/WeChat Ready).
 * Connects config.js, Tone.js sound engine, 3D Abstract Particle Birthday Cake,
 * Accessible Native <dialog> Modals, IME-safe Wish Workshop, Prominently Featured
 * Birthday Letter, Mystery Gift Artwork Reveal, and HD Main-Page Poster Export.
 */

(function () {
  'use strict';

  const CONFIG = window.BIRTHDAY_CONFIG || {};
  const STORAGE_KEY_WISHES = 'bday_starlight_wishes_sc_v2';

  const $ = (id) => document.getElementById(id);
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // --------------------------------------------------------------------------
  // Safe Array / Clone Helpers (guarantees zero errors on older Huawei WebViews)
  // --------------------------------------------------------------------------
  function cloneList(arr) {
    if (typeof structuredClone === 'function') {
      return structuredClone(arr);
    }
    return arr.slice();
  }

  function removeAtIndex(arr, idx) {
    if (typeof arr.toSpliced === 'function') {
      return arr.toSpliced(idx, 1);
    }
    return [...arr.slice(0, idx), ...arr.slice(idx + 1)];
  }

  // --------------------------------------------------------------------------
  // Modern Web Guidance: Top-layer exit animation & light-dismiss fallbacks
  // --------------------------------------------------------------------------
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = typeof dialog.getAnimations === 'function'
        ? dialog.getAnimations({ subtree: true })
        : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 600)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function enhanceAllDialogs() {
    const dialogs = document.querySelectorAll('dialog.luxury-dialog');
    const needsClosedByFallback = !('closedBy' in HTMLDialogElement.prototype);

    const isOutsideDialog = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    dialogs.forEach((dialog) => {
      dialog.addEventListener('cancel', (event) => {
        if (!supportsTopLayerExit()) {
          event.preventDefault();
          closeTopLayer(dialog);
        }
      });

      dialog.addEventListener('close', () => {
        dialog.removeAttribute('data-closing');
        dialog.returnValue = '';
      });

      if (needsClosedByFallback && dialog.getAttribute('closedby') === 'any') {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = isOutsideDialog(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && isOutsideDialog(e, dialog)) {
            closeTopLayer(dialog);
          }
          pressedOutside = false;
        });
      }
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = $(btn.dataset.closeDialog);
        if (target) closeTopLayer(target);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------
  function formatToday() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  let toastTimer = null;
  function showToast(message) {
    const el = $('toastBanner');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.hidden = true;
    }, 3000);
  }

  function markMedallionDone(badgeId) {
    const dot = $(badgeId);
    if (!dot) return;
    dot.classList.add('is-done');
    dot.textContent = '✓';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // --------------------------------------------------------------------------
  // Application State
  // --------------------------------------------------------------------------
  const state = {
    envelopeOpened: false,
    wishes: [],
    letterTypedOnce: false,
    letterTypingTimer: null,
    giftUnwrapped: false,
    motionPaused: false,
    captureRatio: window.innerHeight >= window.innerWidth ? 'portrait' : 'landscape',
    currentCapture: null,
  };

  let cakeScene = null;
  let audio = null;

  // --------------------------------------------------------------------------
  // Wishes Persistence & Rendering
  // --------------------------------------------------------------------------
  function loadInitialWishes() {
    const fromConfig = Array.isArray(CONFIG.wishes?.initialWishes)
      ? CONFIG.wishes.initialWishes.filter((s) => typeof s === 'string' && s.trim())
      : [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY_WISHES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, 16);
        }
      }
    } catch {
      // Ignore storage errors
    }
    return cloneList(fromConfig);
  }

  function saveWishes() {
    try {
      localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(state.wishes));
    } catch {
      // Ignore
    }
  }

  function renderLitWishesList() {
    const listEl = $('litWishesList');
    const headingEl = $('litWishesHeading');
    headingEl.textContent = `蛋糕上已点亮 ${state.wishes.length} 个星愿`;

    const items = state.wishes.map((wish, idx) => {
      const li = document.createElement('li');
      li.className = 'lit-wish-item';

      const left = document.createElement('span');
      left.className = 'lit-wish-left';
      const bullet = document.createElement('span');
      bullet.className = 'lit-wish-bullet';
      bullet.setAttribute('aria-hidden', 'true');
      bullet.textContent = '✦';
      const txt = document.createElement('span');
      txt.textContent = wish;
      left.append(bullet, txt);

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'lit-wish-remove';
      rm.setAttribute('aria-label', `移除愿望：${wish}`);
      rm.textContent = '✕';
      rm.addEventListener('click', () => {
        state.wishes = removeAtIndex(state.wishes, idx);
        saveWishes();
        renderLitWishesList();
        if (cakeScene) cakeScene.setWishes(state.wishes);
      });

      li.append(left, rm);
      return li;
    });

    listEl.replaceChildren(...items);
  }

  // --------------------------------------------------------------------------
  // Hydrate Copy & Artwork from config.js
  // --------------------------------------------------------------------------
  function hydrateFromConfig() {
    const palette = CONFIG.theme?.envelopePalette || 'velvet-wine';
    document.documentElement.setAttribute('data-envelope-palette', palette);

    const recipientName = CONFIG.recipient?.name || '妈妈';
    document.title = `生日星光邮局 · 致最亲爱的${recipientName}`;

    // Envelope
    $('envPostmark').textContent = CONFIG.envelope?.postmark || 'BIRTHDAY POST · 生日专递';
    $('envTitlePrefix').textContent = CONFIG.envelope?.titlePrefix || 'To';
    $('envRecipientName').textContent = recipientName;
    $('envSubtitle').textContent = CONFIG.envelope?.subtitle || '你有一封来自专属星光邮局的生日来信';
    $('envHint').textContent = CONFIG.envelope?.hint || '点击蜡封开启 · 建议开启声音';
    $('envSealGlyph').textContent = CONFIG.envelope?.sealText || '寿';

    // Stage header & featured Letter prompt
    $('stageHeadline').textContent = CONFIG.stage?.headline || 'Happy Birthday';
    const subTemplate = CONFIG.stage?.subtitle || '致 {recipient} · 愿岁月温柔，平安喜乐常伴';
    $('stageSubtitle').textContent = subTemplate.replace('{recipient}', recipientName);
    $('cakeCue').textContent = CONFIG.stage?.cakeClickHint || '轻触蛋糕可撒落星光，拖动可微调视角';
    $('letterSpotlightPill').textContent =
      CONFIG.stage?.letterSpotlightPrompt || '有一封专属来信 · 点击拆阅 ✦';

    // Wish Workshop
    $('wishBadge').textContent = CONFIG.wishes?.modalBadge || 'GIFT 1 / 3';
    $('wishDialogTitle').textContent = CONFIG.wishes?.modalTitle || '许愿工坊';
    $('wishDesc').textContent = CONFIG.wishes?.modalDesc || '';
    $('wishInput').placeholder = CONFIG.wishes?.placeholder || '写下一个今年的小心愿……';

    const wishChips = (CONFIG.wishes?.quickSuggestions || []).map((text) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggestion-chip';
      btn.textContent = `+ ${text}`;
      btn.addEventListener('click', () => {
        const input = $('wishInput');
        input.value = text.slice(0, 40);
        $('wishCharCount').textContent = `${input.value.length} / 40`;
        input.focus();
      });
      return btn;
    });
    $('wishSuggestions').replaceChildren(...wishChips);

    // Birthday Letter
    $('letterHeaderTag').textContent = CONFIG.letter?.headerTag || 'BIRTHDAY POST · 生日特快';
    $('letterSalutation').textContent = CONFIG.recipient?.salutation || `亲爱的${recipientName}：`;
    $('letterWithLove').textContent = CONFIG.sender?.withLove || 'With Love,';
    $('letterSenderSign').textContent = `—— ${CONFIG.sender?.signature || '永远爱你的孩子'}`;
    $('letterDate').textContent = CONFIG.sender?.date || formatToday();
    $('letterSealGlyph').textContent = CONFIG.envelope?.sealText || '寿';
    $('btnLetterTreasure').textContent = CONFIG.letter?.treasureButtonText || '珍藏这份祝福';
    $('btnLetterGoGift').textContent = CONFIG.letter?.goGiftButtonText || '去拆开神秘礼物 ✦';

    // Mystery Gift
    const gift = CONFIG.mysteryGift || {};
    $('giftMedallionTitle').textContent = gift.medallionTitle || '神秘礼物';
    $('giftMedallionDesc').textContent = gift.medallionDesc || '拆开专属惊喜';
    $('giftModalBadge').textContent = gift.modalBadge || 'GIFT 3 / 3 · MYSTERY GIFT';
    $('giftDialogTitle').textContent = gift.modalTitle || '一份为你亲手设计的神秘礼物';
    $('giftModalSubtitle').textContent = gift.modalSubtitle || '';
    $('giftCurtainTitle').textContent = gift.curtainTitle || '神秘礼物已就绪';
    $('giftCurtainBtnText').textContent = gift.curtainButtonText || '点击拆开神秘礼物 ✦';
    $('btnGiftCloseAction').textContent = gift.closeButtonText || '收下这份惊喜';

    const imgUrl = gift.imageUrl || './images/sample.png';
    const imgAlt = gift.imageAlt || '神秘生日礼物画作';
    const giftImg = $('giftImage');
    const lightboxImg = $('giftLightboxImg');
    giftImg.src = imgUrl;
    giftImg.alt = imgAlt;
    lightboxImg.src = imgUrl;
    lightboxImg.alt = imgAlt;

    giftImg.addEventListener('error', () => {
      $('btnZoomGift').hidden = true;
      $('giftFallbackError').hidden = false;
    });
    giftImg.addEventListener('load', () => {
      $('btnZoomGift').hidden = false;
      $('giftFallbackError').hidden = true;
    });

    if (gift.caption) {
      $('giftCaption').textContent = gift.caption;
    }

    if (gift.useRevealCurtain === false) {
      state.giftUnwrapped = true;
    }
  }

  // --------------------------------------------------------------------------
  // Envelope Unsealing -> 3D Particle Cake Genesis + Tone.js Sound Choreography
  // --------------------------------------------------------------------------
  function openEnvelopeCeremony() {
    if (state.envelopeOpened) return;
    state.envelopeOpened = true;

    // Trigger Tone.js synchronously inside direct click gesture (crucial on Huawei WeChat!)
    audio.startMusic();
    audio.playUnsealChime();
    syncSoundButtonUI();

    const envStage = $('envelopeStage');
    const veil = $('transitionVeil');

    if (!reducedMotionQuery.matches) {
      veil.classList.add('is-active');
    }
    envStage.classList.add('is-opening');

    window.setTimeout(() => {
      envStage.classList.add('is-hidden');
      cakeScene.beginGenesis();
      if (!reducedMotionQuery.matches) {
        audio.playSpiralRise();
      }
      veil.classList.remove('is-active');
    }, reducedMotionQuery.matches ? 140 : 520);
  }

  function handleGenesisComplete() {
    audio.playStarburstBloom();
    $('stageHeader').classList.add('is-visible');
    $('medallionDock').classList.add('is-visible');
    $('exportSceneBtn').hidden = false;
  }

  // --------------------------------------------------------------------------
  // Dialog 1: Wish Workshop (IME-safe Enter submit)
  // --------------------------------------------------------------------------
  function openWishDialog() {
    audio.playUiClick();
    renderLitWishesList();
    const dlg = $('wishDialog');
    if (!dlg.open) dlg.showModal();
  }

  function setupWishWorkshop() {
    const form = $('wishForm');
    const input = $('wishInput');

    input.addEventListener('input', () => {
      $('wishCharCount').textContent = `${input.value.length} / 40`;
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) {
          return;
        }
        form.requestSubmit();
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }

      state.wishes = [...state.wishes, text].slice(-16);
      saveWishes();
      input.value = '';
      $('wishCharCount').textContent = '0 / 40';
      renderLitWishesList();
      markMedallionDone('badgeWishes');

      closeTopLayer($('wishDialog')).then(() => {
        audio.playWishSparkle();
        cakeScene.addWish(text);
        showToast(`星愿「${text}」已点亮并挂上星光蛋糕 ✦`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Dialog 2: Prominently Highlighted Birthday Letter
  // --------------------------------------------------------------------------
  function openBirthdayLetterDialog() {
    audio.playPaperOpen();

    const dlg = $('letterDialog');
    if (!dlg.open) dlg.showModal();

    $('btnOpenLetter').classList.add('is-read');
    markMedallionDone('badgeLetter');

    const bodyEl = $('letterBody');
    const footerEl = $('letterFooter');
    const paragraphs = Array.isArray(CONFIG.letter?.paragraphs)
      ? CONFIG.letter.paragraphs
      : ['生日快乐！'];

    if (state.letterTypedOnce || reducedMotionQuery.matches) {
      renderFullBirthdayLetter(paragraphs);
      return;
    }

    clearInterval(state.letterTypingTimer);
    footerEl.classList.remove('is-visible');
    bodyEl.replaceChildren();

    const paraNodes = paragraphs.map(() => {
      const p = document.createElement('p');
      bodyEl.appendChild(p);
      return p;
    });

    const charLists = paragraphs.map((str) => Array.from(str));
    let pIdx = 0;
    let cIdx = 0;

    state.letterTypingTimer = window.setInterval(() => {
      if (pIdx >= charLists.length) {
        clearInterval(state.letterTypingTimer);
        state.letterTypedOnce = true;
        footerEl.classList.add('is-visible');
        return;
      }
      cIdx += 1;
      paraNodes[pIdx].textContent = charLists[pIdx].slice(0, cIdx).join('');
      const scrollArea = $('letterScrollArea');
      scrollArea.scrollTop = scrollArea.scrollHeight;
      if (cIdx >= charLists[pIdx].length) {
        pIdx += 1;
        cIdx = 0;
      }
    }, 34);
  }

  function renderFullBirthdayLetter(paragraphs) {
    clearInterval(state.letterTypingTimer);
    state.letterTypedOnce = true;
    const bodyEl = $('letterBody');
    const nodes = paragraphs.map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    });
    bodyEl.replaceChildren(...nodes);
    $('letterFooter').classList.add('is-visible');
  }

  function setupBirthdayLetter() {
    $('letterScrollArea').addEventListener('click', () => {
      if (!state.letterTypedOnce) {
        renderFullBirthdayLetter(CONFIG.letter?.paragraphs || []);
      }
    });

    $('btnLetterTreasure').addEventListener('click', () => {
      closeTopLayer($('letterDialog')).then(() => {
        audio.playWishSparkle();
        cakeScene.triggerSparkleRipple(window.innerWidth * 0.5, window.innerHeight * 0.45);
        showToast('这份生日祝福已收入星光珍藏 ✦');
      });
    });

    $('btnLetterGoGift').addEventListener('click', () => {
      closeTopLayer($('letterDialog')).then(() => {
        openMysteryGiftDialog();
      });
    });
  }

  // --------------------------------------------------------------------------
  // Dialog 3 & 4: Mystery Gift Artwork Reveal & Lightbox
  // --------------------------------------------------------------------------
  function syncGiftRevealState({ animateReveal = false } = {}) {
    const curtain = $('btnUnwrapGift');
    const artworkFrame = $('giftArtworkFrame');
    const caption = $('giftCaption');
    const actions = $('giftActions');
    const stage = $('giftStage');

    if (state.giftUnwrapped) {
      curtain.hidden = true;
      artworkFrame.hidden = false;
      caption.hidden = !Boolean((CONFIG.mysteryGift?.caption || '').trim());
      actions.hidden = false;
      if (animateReveal) {
        stage.classList.remove('is-just-revealed');
        void stage.offsetWidth;
        stage.classList.add('is-just-revealed');
      }
    } else {
      curtain.hidden = false;
      curtain.classList.remove('is-unwrapping');
      artworkFrame.hidden = true;
      caption.hidden = true;
      actions.hidden = true;
    }
  }

  function openMysteryGiftDialog() {
    audio.playGiftOpen();
    syncGiftRevealState({ animateReveal: false });
    const dlg = $('giftDialog');
    if (!dlg.open) dlg.showModal();
  }

  function unwrapMysteryGift() {
    if (state.giftUnwrapped) return;
    const curtain = $('btnUnwrapGift');
    curtain.classList.add('is-unwrapping');
    audio.playGiftReveal();

    cakeScene.launchFirework(0.22, 0.24, false);
    window.setTimeout(() => cakeScene.launchFirework(0.78, 0.22, false), 260);

    window.setTimeout(() => {
      state.giftUnwrapped = true;
      markMedallionDone('badgeGift');
      syncGiftRevealState({ animateReveal: true });
    }, reducedMotionQuery.matches ? 80 : 420);
  }

  function openGiftLightbox() {
    audio.playUiClick();
    const lb = $('giftLightboxDialog');
    if (!lb.open) lb.showModal();
  }

  function setupMysteryGift() {
    $('btnUnwrapGift').addEventListener('click', unwrapMysteryGift);
    $('btnZoomGift').addEventListener('click', openGiftLightbox);
    $('btnGiftZoomAction').addEventListener('click', openGiftLightbox);
    $('btnGiftCloseAction').addEventListener('click', () => {
      closeTopLayer($('giftDialog')).then(() => {
        audio.playWishSparkle();
        cakeScene.triggerSparkleRipple(window.innerWidth * 0.5, window.innerHeight * 0.45);
        showToast('神秘礼物已收入今天的快乐记忆 ✦');
      });
    });
  }

  // --------------------------------------------------------------------------
  // Dialog 5: Top-Right Export Main Cake Scene Poster (.png — Huawei Ready!)
  // --------------------------------------------------------------------------
  function renderCurrentScenePoster(ratio) {
    state.captureRatio = ratio;
    $('btnRatioPortrait').setAttribute('aria-pressed', String(ratio === 'portrait'));
    $('btnRatioLandscape').setAttribute('aria-pressed', String(ratio === 'landscape'));

    const recipientName = CONFIG.recipient?.name || '妈妈';
    const headline = CONFIG.stage?.headline || 'Happy Birthday';
    const subTemplate = CONFIG.stage?.subtitle || '致 {recipient} · 愿岁月温柔，平安喜乐常伴';
    const subtitle = subTemplate.replace('{recipient}', recipientName);
    const dateLabel = CONFIG.sender?.date || formatToday();
    const footerText = `BIRTHDAY POST · ${dateLabel}`;

    const rendered = cakeScene.renderPosterCanvas({
      ratio,
      headline,
      subtitle,
      wishes: state.wishes,
      footerText,
    });
    state.currentCapture = rendered;
    $('capturePreviewImg').src = rendered.dataUrl;
  }

  function openSceneCaptureDialog() {
    audio.playWishSparkle();
    const defaultRatio = window.innerHeight >= window.innerWidth ? 'portrait' : 'landscape';
    renderCurrentScenePoster(defaultRatio);

    const shareBtn = $('btnShareCapture');
    shareBtn.hidden = !(typeof navigator.share === 'function' && typeof navigator.canShare === 'function');

    const dlg = $('captureDialog');
    if (!dlg.open) dlg.showModal();
  }

  function setupSceneCapture() {
    $('exportSceneBtn').addEventListener('click', openSceneCaptureDialog);

    $('btnRatioPortrait').addEventListener('click', () => {
      audio.playUiClick();
      renderCurrentScenePoster('portrait');
    });

    $('btnRatioLandscape').addEventListener('click', () => {
      audio.playUiClick();
      renderCurrentScenePoster('landscape');
    });

    $('btnDownloadCapture').addEventListener('click', async () => {
      if (!state.currentCapture) return;
      const blob = await state.currentCapture.toBlob();
      if (!blob) return;
      const suffix = state.captureRatio === 'portrait' ? '竖版' : '横版';
      downloadBlob(blob, `生日星光蛋糕纪念图_${suffix}_${formatToday()}.png`);
      showToast('高清星光纪念图已开始下载！华为／微信端也可直接长按图片保存。');
    });

    $('btnShareCapture').addEventListener('click', async () => {
      if (!state.currentCapture) return;
      try {
        const blob = await state.currentCapture.toBlob();
        const file = new File([blob], `生日星光蛋糕纪念图_${formatToday()}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: '生日星光蛋糕纪念图',
            text: '送你一张闪闪发光的星光生日蛋糕画面 ✦',
            files: [file],
          });
        } else {
          showToast('请直接长按上方图片保存到相册，再发给微信好友。');
        }
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          showToast('请直接长按上方图片保存到相册。');
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // Top Controls & Huawei / Mobile Visibility Lifecycle
  // --------------------------------------------------------------------------
  function syncSoundButtonUI() {
    const muted = audio.isMuted();
    $('soundIcon').textContent = muted ? '✕' : '♪';
    $('soundLabel').textContent = muted ? '静音中' : '声音开启';
  }

  function setupTopControls() {
    $('soundToggleBtn').addEventListener('click', () => {
      if (!audio.started) {
        audio.startMusic();
        audio.setMuted(false);
      } else {
        audio.toggle();
      }
      syncSoundButtonUI();
    });

    $('motionToggleBtn').addEventListener('click', () => {
      state.motionPaused = !state.motionPaused;
      cakeScene.setPaused(state.motionPaused);
      $('motionIcon').textContent = state.motionPaused ? '▶' : '❚❚';
      $('motionLabel').textContent = state.motionPaused ? '继续星光' : '暂停星光';
    });

    // Smooth background pause/resume on Huawei HarmonyOS & WeChat app switching
    document.addEventListener('visibilitychange', () => {
      if (!cakeScene) return;
      if (document.hidden) {
        cakeScene.setPaused(true);
      } else if (!state.motionPaused) {
        cakeScene.setPaused(false);
      }
    });

    // WeChat JSBridge audio readiness hook (for Android / Huawei WeChat WebView)
    document.addEventListener('WeixinJSBridgeReady', () => {
      if (state.envelopeOpened && audio && !audio.isMuted()) {
        audio.setMuted(false);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  function init() {
    enhanceAllDialogs();
    hydrateFromConfig();

    state.wishes = loadInitialWishes();
    renderLitWishesList();

    audio = new window.BirthdayAudio({
      enabledByDefault: CONFIG.music?.enabledByDefault !== false,
      musicEnabled: CONFIG.music?.musicEnabled !== false,
      sfxEnabled: CONFIG.music?.sfxEnabled !== false,
      volume: CONFIG.music?.volume ?? 0.72,
      customAudioUrl: CONFIG.music?.customAudioUrl || '',
    });
    syncSoundButtonUI();

    cakeScene = new window.BirthdayCakeScene($('cakeCanvas'), {
      wishLayer: $('wishOrbitLayer'),
      palette: CONFIG.theme?.cakePalette || 'champagne-rose',
      reducedMotion: reducedMotionQuery.matches,
      onGenesisComplete: handleGenesisComplete,
      onCakeTap: () => audio.playTapChime(),
      onFireworkBurst: (softMini) => audio.playFirework(softMini),
    });
    cakeScene.setWishes(state.wishes);
    cakeScene.start();

    $('openEnvelopeBtn').addEventListener('click', openEnvelopeCeremony);
    $('btnOpenWishes').addEventListener('click', openWishDialog);
    $('btnOpenLetter').addEventListener('click', openBirthdayLetterDialog);
    $('btnOpenGift').addEventListener('click', openMysteryGiftDialog);

    setupWishWorkshop();
    setupBirthdayLetter();
    setupMysteryGift();
    setupSceneCapture();
    setupTopControls();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
