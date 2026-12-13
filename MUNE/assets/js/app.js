(() => {
  'use strict';

  const formatKRW = (n) => `₩${Number(n).toLocaleString('ko-KR')}`;

  // =========================================================
  // 1. TOP BROWSER-TAB SWITCHER (PRODUCT vs PRESENTATION)
  // =========================================================
  const tabButtons = document.querySelectorAll('.browser-tab');
  const panelProduct = document.getElementById('panelProduct');
  const panelPresentation = document.getElementById('panelPresentation');
  const productSubNav = document.getElementById('productSubNav');

  function switchMainTab(target) {
    const isProduct = target === 'product';
    tabButtons.forEach((btn) => {
      const active = btn.dataset.maintab === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (panelProduct) panelProduct.hidden = !isProduct;
    if (productSubNav) productSubNav.hidden = !isProduct;
    if (panelPresentation) panelPresentation.hidden = isProduct;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchMainTab(btn.dataset.maintab));
  });

  // =========================================================
  // 2. HERO BASE IMAGE ANGLE SWITCHER (CLEAN BASE BAG)
  // =========================================================
  const heroBaseImg = document.getElementById('heroBaseImg');
  const heroNoteEl = document.querySelector('.stage-note');
  const heroViewBtns = document.querySelectorAll('.hero-view-btn');

  heroViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      heroViewBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (heroBaseImg && btn.dataset.src) {
        heroBaseImg.style.opacity = '0.25';
        setTimeout(() => {
          heroBaseImg.src = btn.dataset.src;
          if (heroNoteEl && btn.dataset.note) {
            heroNoteEl.textContent = btn.dataset.note;
          }
          heroBaseImg.style.opacity = '1';
        }, 140);
      }
    });
  });

  // =========================================================
  // 3. INITIALIZE 3D VIEWERS (BAG + 6x6.3cm CLIP DISPLAY)
  // =========================================================
  const bag3D = window.MUNE3D ? window.MUNE3D.initBagViewer() : null;
  const display3D = window.MUNE3D ? window.MUNE3D.initDisplayViewer() : null;

  // Bag 3D Color Picker (4 Colors)
  const colorSelectBtns = document.querySelectorAll('.color-select-btn');
  colorSelectBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      colorSelectBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (bag3D) {
        bag3D.setColor(btn.dataset.color, btn.dataset.handle);
      }
    });
  });

  // Bag 3D Angle Buttons
  const bagAngleBtns = document.querySelectorAll('[data-bag-angle]');
  bagAngleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      bagAngleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (bag3D) bag3D.setAngle(btn.dataset.bagAngle);
    });
  });

  // Bag 3D Display Attach Toggle
  const bagDisplayOffBtn = document.getElementById('bagDisplayOffBtn');
  const bagDisplayOnBtn = document.getElementById('bagDisplayOnBtn');
  if (bagDisplayOffBtn && bagDisplayOnBtn) {
    bagDisplayOffBtn.addEventListener('click', () => {
      bagDisplayOffBtn.classList.add('active');
      bagDisplayOnBtn.classList.remove('active');
      if (bag3D) bag3D.setDisplayAttached(false);
    });
    bagDisplayOnBtn.addEventListener('click', () => {
      bagDisplayOnBtn.classList.add('active');
      bagDisplayOffBtn.classList.remove('active');
      if (bag3D) bag3D.setDisplayAttached(true);
    });
  }

  // Bag 3D Auto Spin
  const bagAutoSpinBtn = document.getElementById('bagAutoSpinBtn');
  let isBagSpinning = false;
  if (bagAutoSpinBtn) {
    bagAutoSpinBtn.addEventListener('click', () => {
      isBagSpinning = !isBagSpinning;
      bagAutoSpinBtn.classList.toggle('active', isBagSpinning);
      bagAutoSpinBtn.textContent = isBagSpinning ? '360° 자동 회전 끄기' : '360° 자동 회전 켜기';
      if (bag3D) bag3D.setAutoSpin(isBagSpinning);
    });
  }

  // =========================================================
  // 4. INTERACTIVE SIMULATOR + 6x6.3cm DISPLAY (2D & 3D)
  // =========================================================
  const MART_ITEMS = [
    { id: 'milk', name: '저지방 우유 900ml', category: '유제품', price: 1980, originalPrice: 2480, saleLabel: '홈플러스 세일', checklist: true },
    { id: 'tomato', name: '완숙 토마토 1kg', category: '신선식품', price: 3980, originalPrice: 5980, saleLabel: '이마트 세일', checklist: true },
    { id: 'lettuce', name: '국내산 양상추 1입', category: '신선식품', price: 2480, originalPrice: 2990, saleLabel: '롯데마트 세일', checklist: true },
    { id: 'apple', name: '고당도 사과 4입', category: '신선식품', price: 3980, originalPrice: 5400, saleLabel: '이마트 세일', checklist: false },
    { id: 'olive', name: '엑스트라버진 올리브유', category: '식료품', price: 14900, originalPrice: 17500, saleLabel: '15% 할인', checklist: false },
    { id: 'detergent', name: '친환경 세탁세제 1.5L', category: '생활용품', price: 11500, originalPrice: 11500, saleLabel: '', checklist: true }
  ];

  let budgetLimit = 35000;
  let cart = [
    { ...MART_ITEMS[0], uid: 1 },
    { ...MART_ITEMS[1], uid: 2 },
    { ...MART_ITEMS[2], uid: 3 }
  ];
  let uidSeq = 4;
  let activeScreenTab = 'budget';
  let activeAlerts = [];
  let extraChecklistItems = [];

  const martGrid = document.getElementById('martItemsGrid');
  const receiptList = document.getElementById('receiptList');
  const totalCountText = document.getElementById('totalCountText');
  const totalSavedText = document.getElementById('totalSavedText');
  const totalSpentText = document.getElementById('totalSpentText');
  const budgetRange = document.getElementById('budgetLimitRange');
  const budgetLimitText = document.getElementById('budgetLimitText');
  const scannerFlashBar = document.getElementById('scannerFlashBar');
  const scannerLogText = document.getElementById('scannerLogText');
  const scrStatusTag = document.getElementById('scrStatusTag');
  const scrBody = document.getElementById('scrBody');
  const alertCountBadge = document.getElementById('alertCountBadge');
  const liveAlertBox = document.getElementById('liveAlertBox');
  const alertTitle = document.getElementById('alertTitle');
  const alertMessage = document.getElementById('alertMessage');

  function recomputeAlerts() {
    activeAlerts = [];
    const total = cart.reduce((s, i) => s + i.price, 0);

    const counts = {};
    cart.forEach((item) => {
      counts[item.id] = (counts[item.id] || 0) + 1;
    });
    Object.entries(counts).forEach(([id, qty]) => {
      if (qty > 1) {
        const ref = MART_ITEMS.find((m) => m.id === id);
        if (ref) {
          activeAlerts.push({
            type: 'warn',
            title: '중복 구매 경고 알림',
            msg: `'${ref.name}' 상품이 ${qty}개 담겼습니다. 중복 구매인지 확인해 주세요.`
          });
        }
      }
    });

    if (total > budgetLimit) {
      activeAlerts.push({
        type: 'danger',
        title: '목표 예산 초과 경고!',
        msg: `설정한 예산(${formatKRW(budgetLimit)})을 ${formatKRW(total - budgetLimit)} 초과했습니다.`
      });
    } else if (total >= budgetLimit * 0.85 && cart.length > 0) {
      activeAlerts.push({
        type: 'warn',
        title: '예산 85% 도달 안내',
        msg: `현재 남은 예산은 ${formatKRW(budgetLimit - total)}입니다.`
      });
    }
  }

  function renderMartGrid() {
    if (!martGrid) return;
    martGrid.innerHTML = MART_ITEMS.map((item) => `
      <button type="button" class="mart-item-btn" data-add-item="${item.id}">
        <div class="mi-top">
          <span>${item.category}</span>
          ${item.saleLabel ? `<span class="mi-sale">${item.saleLabel}</span>` : ''}
        </div>
        <span class="mi-name">${item.name}</span>
        <span class="mi-price">${formatKRW(item.price)}</span>
      </button>
    `).join('');

    martGrid.querySelectorAll('[data-add-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = MART_ITEMS.find((m) => m.id === btn.dataset.addItem);
        if (found) addItemToCart(found);
      });
    });
  }

  function addItemToCart(item) {
    cart.push({ ...item, uid: uidSeq++ });
    if (scannerFlashBar && scannerLogText) {
      scannerFlashBar.classList.add('flash');
      scannerLogText.textContent = `스캔 완료: ${item.name} (${formatKRW(item.price)})`;
      setTimeout(() => scannerFlashBar.classList.remove('flash'), 700);
    }
    if (bag3D) bag3D.pulseScanner();
    updateSimulator(item.name);
  }

  function renderDisplayScreen(lastName) {
    const total = cart.reduce((s, i) => s + i.price, 0);
    const ratio = budgetLimit > 0 ? Math.min(100, Math.round((total / budgetLimit) * 100)) : 0;
    const isOver = total > budgetLimit;
    const remain = budgetLimit - total;

    if (alertCountBadge) alertCountBadge.textContent = String(activeAlerts.length);
    if (scrStatusTag) {
      scrStatusTag.textContent = isOver ? '예산 초과!' : (activeAlerts.length > 0 ? '알림 확인' : '실시간 스캔');
    }

    if (display3D) {
      display3D.updateScreen({
        spent: total,
        budget: budgetLimit,
        itemCount: cart.length,
        lastName: lastName || (cart.length ? cart[cart.length - 1].name : ''),
        isOver
      });
    }

    if (!scrBody) return;
    if (activeScreenTab === 'budget') {
      scrBody.innerHTML = `
        <div class="lcd-main-price">${formatKRW(total)}</div>
        <div class="lcd-sub-item">${cart.length > 0 ? `최근 스캔: ${cart[cart.length - 1].name}` : '가방에 상품을 넣어 스캔해 보세요'}</div>
        <div class="lcd-progress">
          <div class="lcd-progress-fill ${isOver ? 'over' : ''}" style="width:${ratio}%"></div>
        </div>
        <div class="lcd-remain ${isOver ? 'over' : ''}">
          <span>${isOver ? '초과 금액' : '남은 예산'}</span>
          <span>${isOver ? '+' + formatKRW(Math.abs(remain)) : formatKRW(remain)}</span>
        </div>
      `;
    } else if (activeScreenTab === 'checklist') {
      const checklistItems = [
        ...MART_ITEMS.filter((i) => i.checklist),
        ...extraChecklistItems.map((name) => ({ id: name, name }))
      ];
      scrBody.innerHTML = `
        <div class="lcd-check-list">
          ${checklistItems.map((item) => {
            const done = cart.some((c) => c.id === item.id || c.name === item.name);
            return `<div class="lcd-check-row ${done ? 'done' : ''}">
              <span>${done ? '☑' : '☐'} ${item.name}</span>
              <span>${done ? '담음' : '미구매'}</span>
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      scrBody.innerHTML = activeAlerts.length === 0
        ? `<div class="lcd-sub-item">현재 경고 알림이 없습니다. 계획적인 소비 중입니다!</div>`
        : `<div class="lcd-alert-list">
            ${activeAlerts.map((a) => `
              <div class="lcd-alert-card ${a.type === 'danger' ? 'danger' : ''}">
                <strong>${a.title}</strong><br />${a.msg}
              </div>
            `).join('')}
          </div>`;
    }
  }

  function renderReceipt() {
    if (!receiptList) return;
    if (cart.length === 0) {
      receiptList.innerHTML = `<div class="sim-helper" style="padding:20px; text-align:center;">아직 스캔한 상품이 없습니다.</div>`;
    } else {
      receiptList.innerHTML = cart.map((item) => `
        <div class="receipt-row">
          <div class="r-info">
            <strong>${item.name}</strong>
            <span>${item.category}${item.saleLabel ? ' · ' + item.saleLabel : ''}</span>
          </div>
          <div class="r-right">
            <strong>${formatKRW(item.price)}</strong>
            <button type="button" class="r-remove-btn" data-remove-uid="${item.uid}" aria-label="${item.name} 삭제">×</button>
          </div>
        </div>
      `).join('');

      receiptList.querySelectorAll('[data-remove-uid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = Number(btn.dataset.removeUid);
          cart = cart.filter((c) => c.uid !== uid);
          updateSimulator();
        });
      });
    }

    const total = cart.reduce((s, i) => s + i.price, 0);
    const saved = cart.reduce((s, i) => s + Math.max(0, (i.originalPrice || i.price) - i.price), 0);
    if (totalCountText) totalCountText.textContent = `${cart.length}개`;
    if (totalSavedText) totalSavedText.textContent = `-${formatKRW(saved)}`;
    if (totalSpentText) totalSpentText.textContent = formatKRW(total);
  }

  function renderLiveAlertBanner() {
    if (!liveAlertBox || !alertTitle || !alertMessage) return;
    if (activeAlerts.length === 0) {
      liveAlertBox.hidden = true;
      return;
    }
    const topAlert = activeAlerts[activeAlerts.length - 1];
    liveAlertBox.hidden = false;
    liveAlertBox.classList.toggle('danger', topAlert.type === 'danger');
    alertTitle.textContent = topAlert.title;
    alertMessage.textContent = topAlert.msg;
  }

  function updateSimulator(lastName) {
    recomputeAlerts();
    renderDisplayScreen(lastName);
    renderReceipt();
    renderLiveAlertBanner();
    // Keep smartphone app history synced if user is viewing history!
    if (activeAppTab === 'history' || activeAppTab === 'home') {
      renderPhoneScreen(activeAppTab);
    }
  }

  // Screen Tab Clicks
  document.querySelectorAll('.lcd-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lcd-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeScreenTab = btn.dataset.scrtab;
      renderDisplayScreen();
    });
  });

  // Budget Slider
  if (budgetRange && budgetLimitText) {
    budgetRange.addEventListener('input', () => {
      budgetLimit = Number(budgetRange.value);
      budgetLimitText.textContent = formatKRW(budgetLimit);
      updateSimulator();
    });
  }

  // Reset Cart
  const simResetBtn = document.getElementById('simResetBtn');
  if (simResetBtn) {
    simResetBtn.addEventListener('click', () => {
      cart = [];
      if (scannerLogText) scannerLogText.textContent = '장바구니가 초기화되었습니다. 상품을 클릭해 스캔하세요.';
      updateSimulator();
    });
  }

  // Display Live vs 3D Mode Switch
  const dModeBtns = document.querySelectorAll('[data-dmode]');
  const displayLivePanel = document.getElementById('displayLivePanel');
  const display3dPanel = document.getElementById('display3dPanel');
  const display3dCaption = document.getElementById('display3dCaption');

  dModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      dModeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const is3D = btn.dataset.dmode === '3d';
      if (displayLivePanel) displayLivePanel.hidden = is3D;
      if (display3dPanel) display3dPanel.hidden = !is3D;
      if (is3D && display3D) {
        setTimeout(() => display3D.resize(), 20);
      }
    });
  });

  // Display 3D Angle Buttons
  const d3dCaptionMap = {
    front: '앞면 · 가로 6cm × 세로 6.3cm 직사각형 화면',
    side: '옆면 · 상하 각도 조절 힌지 & 클립 구조',
    back: '뒷면 · 360° 회전 볼 조인트 & 논슬립 클립',
    bottom: '밑면 · USB Type-C 충전 단자 구멍 확인'
  };
  document.querySelectorAll('[data-disp-angle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-disp-angle]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const angle = btn.dataset.dispAngle;
      if (display3D) display3D.setAngle(angle);
      if (display3dCaption && d3dCaptionMap[angle]) {
        display3dCaption.textContent = d3dCaptionMap[angle];
      }
    });
  });

  // =========================================================
  // 5. KEYRING CUSTOMIZATION STUDIO (ALL 31 REAL KEYRINGS)
  // =========================================================
  const KEYRING_CATALOG = [
    { id: 'mune-metal', cat: 'signature', name: 'MUNE 메탈 로고', img: 'assets/img/keyrings/mune-metal.png' },
    // Pastel 10
    { id: 'pastel-01', cat: 'pastel', name: '파스텔 레이스 하트', img: 'assets/img/keyrings/pastel-01.png' },
    { id: 'pastel-02', cat: 'pastel', name: '파스텔 비즈 나비', img: 'assets/img/keyrings/pastel-02.png' },
    { id: 'pastel-03', cat: 'pastel', name: '스카이 베레모 강아지', img: 'assets/img/keyrings/pastel-03.png' },
    { id: 'pastel-04', cat: 'pastel', name: '오로라 레진 나비', img: 'assets/img/keyrings/pastel-04.png' },
    { id: 'pastel-05', cat: 'pastel', name: '퀼팅 스카이 하트', img: 'assets/img/keyrings/pastel-05.png' },
    { id: 'pastel-06', cat: 'pastel', name: '구름 & 물방울', img: 'assets/img/keyrings/pastel-06.png' },
    { id: 'pastel-07', cat: 'pastel', name: '파스텔 마카롱 태슬', img: 'assets/img/keyrings/pastel-07.png' },
    { id: 'pastel-08', cat: 'pastel', name: '빈티지 스카이 리본', img: 'assets/img/keyrings/pastel-08.png' },
    { id: 'pastel-09', cat: 'pastel', name: '스카이 퀼팅 카메라', img: 'assets/img/keyrings/pastel-09.png' },
    { id: 'pastel-10', cat: 'pastel', name: '천사 날개 크리스탈', img: 'assets/img/keyrings/pastel-10.png' },
    // Vivid 10
    { id: 'vivid-01', cat: 'vivid', name: '로맨틱 핑크 하트', img: 'assets/img/keyrings/vivid-01.png' },
    { id: 'vivid-02', cat: 'vivid', name: '옐로우 데이지 비즈', img: 'assets/img/keyrings/vivid-02.png' },
    { id: 'vivid-03', cat: 'vivid', name: '라벤더 플러시 강아지', img: 'assets/img/keyrings/vivid-03.png' },
    { id: 'vivid-04', cat: 'vivid', name: '레드 나비 & 스타', img: 'assets/img/keyrings/vivid-04.png' },
    { id: 'vivid-05', cat: 'vivid', name: '민트 퀼팅 하트', img: 'assets/img/keyrings/vivid-05.png' },
    { id: 'vivid-06', cat: 'vivid', name: '오렌지 구름 & 드롭', img: 'assets/img/keyrings/vivid-06.png' },
    { id: 'vivid-07', cat: 'vivid', name: '코발트 마카롱 태슬', img: 'assets/img/keyrings/vivid-07.png' },
    { id: 'vivid-08', cat: 'vivid', name: '버건디 로즈 리본', img: 'assets/img/keyrings/vivid-08.png' },
    { id: 'vivid-09', cat: 'vivid', name: '오렌지 미니 카메라', img: 'assets/img/keyrings/vivid-09.png' },
    { id: 'vivid-10', cat: 'vivid', name: '터콰이즈 엔젤 윙', img: 'assets/img/keyrings/vivid-10.png' },
    // Chic 10
    { id: 'chic-01', cat: 'chic', name: '크롬 하트 & 스타', img: 'assets/img/keyrings/chic-01.png' },
    { id: 'chic-02', cat: 'chic', name: '바로크 진주 실크리본', img: 'assets/img/keyrings/chic-02.png' },
    { id: 'chic-03', cat: 'chic', name: '레트로 204 호텔키', img: 'assets/img/keyrings/chic-03.png' },
    { id: 'chic-04', cat: 'chic', name: '리퀴드 크롬 스타', img: 'assets/img/keyrings/chic-04.png' },
    { id: 'chic-05', cat: 'chic', name: '필름 카메라 & 레더택', img: 'assets/img/keyrings/chic-05.png' },
    { id: 'chic-06', cat: 'chic', name: '파라코드 카라비너', img: 'assets/img/keyrings/chic-06.png' },
    { id: 'chic-07', cat: 'chic', name: '세라믹 플라워', img: 'assets/img/keyrings/chic-07.png' },
    { id: 'chic-08', cat: 'chic', name: '앰버 레진 체리', img: 'assets/img/keyrings/chic-08.png' },
    { id: 'chic-09', cat: 'chic', name: '메탈 헤드폰 & LP', img: 'assets/img/keyrings/chic-09.png' },
    { id: 'chic-10', cat: 'chic', name: '미니 레더 파우치', img: 'assets/img/keyrings/chic-10.png' }
  ];

  let activeSlot = 'left';
  let activeKrCat = 'all';
  let mountedKeyrings = {
    left: KEYRING_CATALOG.find((k) => k.id === 'mune-metal'),
    right: KEYRING_CATALOG.find((k) => k.id === 'pastel-01')
  };

  const krImgLeft = document.getElementById('krImgLeft');
  const krImgRight = document.getElementById('krImgRight');
  const krLeftName = document.getElementById('krLeftName');
  const krRightName = document.getElementById('krRightName');
  const krPickGuide = document.getElementById('krPickGuide');
  const keyringGrid = document.getElementById('keyringGrid');

  function syncBagKeyrings() {
    if (krImgLeft && krLeftName) {
      if (mountedKeyrings.left) {
        krImgLeft.src = mountedKeyrings.left.img;
        krImgLeft.alt = mountedKeyrings.left.name;
        krImgLeft.hidden = false;
        krLeftName.textContent = mountedKeyrings.left.name;
      } else {
        krImgLeft.hidden = true;
        krLeftName.textContent = '선택 안 됨';
      }
    }
    if (krImgRight && krRightName) {
      if (mountedKeyrings.right) {
        krImgRight.src = mountedKeyrings.right.img;
        krImgRight.alt = mountedKeyrings.right.name;
        krImgRight.hidden = false;
        krRightName.textContent = mountedKeyrings.right.name;
      } else {
        krImgRight.hidden = true;
        krRightName.textContent = '선택 안 됨';
      }
    }
    renderKeyringGrid();
  }

  function renderKeyringGrid() {
    if (!keyringGrid) return;
    const list = activeKrCat === 'all'
      ? KEYRING_CATALOG
      : KEYRING_CATALOG.filter((k) => k.cat === activeKrCat);

    const currentForSlot = mountedKeyrings[activeSlot];
    keyringGrid.innerHTML = list.map((item) => {
      const isSel = currentForSlot && currentForSlot.id === item.id;
      return `
        <button type="button" class="kr-option-card ${isSel ? 'selected' : ''}" data-kr-id="${item.id}">
          <img src="${item.img}" alt="${item.name}" loading="lazy" />
          <span>${item.name}</span>
        </button>
      `;
    }).join('');

    keyringGrid.querySelectorAll('[data-kr-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = KEYRING_CATALOG.find((k) => k.id === btn.dataset.krId);
        if (chosen) {
          mountedKeyrings[activeSlot] = chosen;
          syncBagKeyrings();
        }
      });
    });
  }

  document.querySelectorAll('.slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeSlot = btn.dataset.slot;
      if (krPickGuide) {
        const label = activeSlot === 'left' ? '왼쪽 D링' : '오른쪽 D링';
        krPickGuide.innerHTML = `현재 <strong>${label}</strong> 위치를 선택 중입니다. 아래 키링을 클릭하면 즉시 장착됩니다.`;
      }
      renderKeyringGrid();
    });
  });

  document.querySelectorAll('.kr-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.kr-cat-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeKrCat = btn.dataset.krcat;
      renderKeyringGrid();
    });
  });

  const krClearBtn = document.getElementById('krClearBtn');
  if (krClearBtn) {
    krClearBtn.addEventListener('click', () => {
      mountedKeyrings.left = null;
      mountedKeyrings.right = null;
      syncBagKeyrings();
    });
  }

  const KR_PRESETS = {
    'pastel-lovely': { left: 'pastel-01', right: 'pastel-04' },
    'mune-signature': { left: 'mune-metal', right: 'pastel-08' },
    'vivid-pop': { left: 'vivid-03', right: 'vivid-07' },
    'chic-metal': { left: 'chic-02', right: 'chic-10' }
  };

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = KR_PRESETS[btn.dataset.preset];
      if (!p) return;
      mountedKeyrings.left = KEYRING_CATALOG.find((k) => k.id === p.left) || null;
      mountedKeyrings.right = KEYRING_CATALOG.find((k) => k.id === p.right) || null;
      syncBagKeyrings();
    });
  });

  // =========================================================
  // 6. SMARTPHONE APP LIVE DEMO (Matching fffff.png Screens)
  // =========================================================
  let activeAppTab = 'home';
  let historyFilter = 'all';
  let selectedMart = '이마트';
  const phoneScreenBody = document.getElementById('phoneScreenBody');

  const MART_SALE_CATALOG = {
    '이마트': [
      { id: 'tomato', name: '완숙 토마토 1kg', oldPrice: 5980, price: 3980, category: '신선식품' },
      { id: 'apple', name: '고당도 사과 4입', oldPrice: 5400, price: 3980, category: '신선식품' }
    ],
    '홈플러스': [
      { id: 'milk', name: '저지방 우유 900ml', oldPrice: 2480, price: 1980, category: '유제품' },
      { id: 'yogurt', name: '그릭 요거트 400g', oldPrice: 5900, price: 4500, category: '유제품' }
    ],
    '롯데마트': [
      { id: 'lettuce', name: '국내산 양상추 1입', oldPrice: 2990, price: 2480, category: '신선식품' },
      { id: 'olive', name: '올리브유 500ml', oldPrice: 17500, price: 14900, category: '식료품' }
    ]
  };

  const FREQUENT_ITEMS = [
    { name: '우유 900ml', nextDate: '12.12 (금)', cycle: '매주 구매' },
    { name: '바나나 1송이', nextDate: '12.14 (일)', cycle: '7일 주기' },
    { name: '신선 계란 15구', nextDate: '12.15 (월)', cycle: '10일 주기' }
  ];

  function renderPhoneScreen(tab) {
    activeAppTab = tab;
    document.querySelectorAll('.app-feat-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.apptab === tab);
    });
    document.querySelectorAll('.pnav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.apptab === tab);
    });

    if (!phoneScreenBody) return;
    const liveCartTotal = cart.reduce((s, i) => s + i.price, 0);
    const monthTotal = 124800 + liveCartTotal;
    const monthBudget = 300000;
    const monthPct = Math.min(100, Math.round((monthTotal / monthBudget) * 100));

    if (tab === 'home') {
      phoneScreenBody.innerHTML = `
        <div class="app-header-row">
          <span class="app-logo-text">MUNE</span>
          <span class="app-budget-pill">예산 ${formatKRW(monthBudget)}</span>
        </div>
        <div class="app-card">
          <div class="app-budget-head">
            <span>이번 달 소비 금액</span>
            <strong>${monthPct}%</strong>
          </div>
          <div class="app-big-amount">${formatKRW(monthTotal)}</div>
          <div class="app-bar-track"><div class="app-bar-fill" style="width:${monthPct}%"></div></div>
        </div>
        <div class="app-quick-grid">
          <button type="button" class="app-quick-btn" data-jump-app="history"><span>장보기 내역</span><span>›</span></button>
          <button type="button" class="app-quick-btn" data-jump-app="category"><span>카테고리 분석</span><span>›</span></button>
        </div>
        <div class="app-card">
          <div class="app-budget-head">
            <strong>오늘의 세일 상품</strong>
            <button type="button" class="btn-text-reset" data-jump-app="sale">더보기</button>
          </div>
          <div class="app-mart-cards">
            <div class="app-mart-mini">
              <span class="app-mart-tag emart">이마트</span><br />
              <span class="app-sale-badge">SALE</span>
              <div><strong>사과</strong></div>
              <div>₩3,980</div>
            </div>
            <div class="app-mart-mini">
              <span class="app-mart-tag homeplus">홈플러스</span><br />
              <span class="app-sale-badge">SALE</span>
              <div><strong>우유</strong></div>
              <div>₩1,980</div>
            </div>
            <div class="app-mart-mini">
              <span class="app-mart-tag lotte">롯데마트</span><br />
              <span class="app-sale-badge">SALE</span>
              <div><strong>양상추</strong></div>
              <div>₩2,480</div>
            </div>
          </div>
        </div>
        <div class="app-card">
          <div class="app-budget-head">
            <strong>이번 주 추천 제품</strong>
            <button type="button" class="btn-text-reset" data-jump-app="recommend">알림 설정</button>
          </div>
          <p style="margin:6px 0 0; font-size:0.78rem; color:#55617d;">바나나 — 약 1주 후 구매를 추천드려요! (12월 15일)</p>
        </div>
      `;
    } else if (tab === 'history') {
      const prevItems = [
        { name: '우유 900ml', date: '2025년 12월 5일', price: 2480 },
        { name: '사과 4입', date: '2025년 12월 5일', price: 3900 },
        { name: '양상추 1입', date: '2025년 12월 5일', price: 2990 }
      ];
      const showLive = historyFilter !== 'last';
      const showPrev = historyFilter !== 'today';
      phoneScreenBody.innerHTML = `
        <div class="app-header-row"><strong style="color:#364c84;">장보기 내역</strong></div>
        <div class="app-filter-pills">
          <button type="button" class="app-pill ${historyFilter === 'all' ? 'active' : ''}" data-hfilter="all">전체</button>
          <button type="button" class="app-pill ${historyFilter === 'today' ? 'active' : ''}" data-hfilter="today">오늘 (실시간)</button>
          <button type="button" class="app-pill ${historyFilter === 'last' ? 'active' : ''}" data-hfilter="last">지난 기록</button>
        </div>
        ${showLive ? `
          <div class="app-card">
            <div class="app-budget-head"><strong>오늘 · 가방 스캔 연동</strong><strong>${formatKRW(liveCartTotal)}</strong></div>
            <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
              ${cart.length ? cart.map((c) => `
                <div class="app-list-item"><span>${c.name}</span><strong>${formatKRW(c.price)}</strong></div>
              `).join('') : '<span style="font-size:0.75rem; color:#55617d;">오늘 담은 상품이 없습니다.</span>'}
            </div>
          </div>
        ` : ''}
        ${showPrev ? `
          <div class="app-card">
            <div class="app-budget-head"><strong>2025년 12월 5일 (금)</strong><strong>₩62,350</strong></div>
            <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
              ${prevItems.map((p) => `
                <div class="app-list-item"><span>${p.name}</span><strong>${formatKRW(p.price)}</strong></div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
    } else if (tab === 'category') {
      phoneScreenBody.innerHTML = `
        <div class="app-header-row"><strong style="color:#364c84;">카테고리별 지출</strong><span class="app-budget-pill">이번 달</span></div>
        <div class="app-card app-donut-wrap">
          <div class="app-donut">
            <div class="app-donut-hole"><span>총 지출</span><span>₩124,800</span></div>
          </div>
          <div class="app-legend">
            <div><strong style="color:#364c84;">● 식료품</strong> ₩52,300</div>
            <div><strong style="color:#7874d8;">● 음료/간식</strong> ₩28,000</div>
            <div><strong style="color:#d69332;">● 생활용품</strong> ₩22,500</div>
            <div><strong style="color:#459d6d;">● 기타</strong> ₩21,000</div>
          </div>
        </div>
        <div class="app-card">
          <strong style="font-size:0.82rem; color:#364c84;">카테고리별 상세 비중</strong>
          <div style="display:flex; flex-direction:column; gap:8px; margin-top:8px; font-size:0.78rem;">
            <div>
              <div class="app-budget-head"><span>식료품</span><strong>42%</strong></div>
              <div class="app-bar-track"><div class="app-bar-fill" style="width:42%"></div></div>
            </div>
            <div>
              <div class="app-budget-head"><span>음료/간식</span><strong>22%</strong></div>
              <div class="app-bar-track"><div class="app-bar-fill" style="width:22%"></div></div>
            </div>
            <div>
              <div class="app-budget-head"><span>생활용품</span><strong>18%</strong></div>
              <div class="app-bar-track"><div class="app-bar-fill" style="width:18%"></div></div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === 'sale') {
      const items = MART_SALE_CATALOG[selectedMart] || [];
      phoneScreenBody.innerHTML = `
        <div class="app-header-row"><strong style="color:#364c84;">오늘의 세일 상품</strong></div>
        <div class="app-filter-pills">
          ${Object.keys(MART_SALE_CATALOG).map((m) => `
            <button type="button" class="app-pill ${selectedMart === m ? 'active' : ''}" data-mart-select="${m}">${m}</button>
          `).join('')}
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          ${items.map((item) => `
            <div class="app-card" style="text-align:center;">
              <span class="app-sale-badge">SALE</span>
              <div style="font-weight:700; font-size:0.8rem; margin:6px 0 2px;">${item.name}</div>
              <div style="font-size:0.7rem; color:#99a3b8; text-decoration:line-through;">${formatKRW(item.oldPrice)}</div>
              <div style="font-weight:800; color:#e03f58; font-size:0.95rem; margin-bottom:6px;">${formatKRW(item.price)}</div>
              <button type="button" class="btn-text-reset" data-app-add="${item.id}">+ 장바구니 담기</button>
            </div>
          `).join('')}
        </div>
        <div class="app-card" style="background:#fff6e8; border:1px solid #ffe0ad; font-size:0.76rem; color:#8d5300;">
          지금 <strong>${selectedMart}</strong> 연동 행사 상품이 최대 50% 할인 중입니다!
        </div>
      `;
    } else if (tab === 'recommend') {
      phoneScreenBody.innerHTML = `
        <div class="app-header-row"><strong style="color:#364c84;">추천 리스트</strong></div>
        <div class="app-card" style="background:#edf2fd; border:1px solid #d5e0f7;">
          <strong style="font-size:0.82rem; color:#364c84;">이번 주에도 우유가 필요해요!</strong>
          <p style="margin:4px 0 0; font-size:0.74rem; color:#55617d;">구매 주기에 맞춰 필요한 제품을 미리 알려드립니다.</p>
        </div>
        <div class="app-card" style="display:flex; flex-direction:column; gap:8px;">
          <strong style="font-size:0.8rem; color:#364c84;">자주 사는 제품</strong>
          ${FREQUENT_ITEMS.map((f) => {
            const added = extraChecklistItems.includes(f.name);
            return `
              <div class="app-list-item">
                <div>
                  <strong style="display:block; font-size:0.78rem;">${f.name}</strong>
                  <span style="font-size:0.68rem; color:#55617d;">다음 구매 추천: ${f.nextDate} (${f.cycle})</span>
                </div>
                <button type="button" class="app-add-circle" data-add-check="${f.name}">${added ? '✓' : '+'}</button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Wire dynamic buttons inside phone screen
    phoneScreenBody.querySelectorAll('[data-jump-app]').forEach((el) => {
      el.addEventListener('click', () => renderPhoneScreen(el.dataset.jumpApp));
    });
    phoneScreenBody.querySelectorAll('[data-hfilter]').forEach((el) => {
      el.addEventListener('click', () => {
        historyFilter = el.dataset.hfilter;
        renderPhoneScreen('history');
      });
    });
    phoneScreenBody.querySelectorAll('[data-mart-select]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedMart = el.dataset.martSelect;
        renderPhoneScreen('sale');
      });
    });
    phoneScreenBody.querySelectorAll('[data-app-add]').forEach((el) => {
      el.addEventListener('click', () => {
        const ref = MART_ITEMS.find((m) => m.id === el.dataset.appAdd);
        if (ref) {
          addItemToCart(ref);
          el.textContent = '담김 ✓';
        }
      });
    });
    phoneScreenBody.querySelectorAll('[data-add-check]').forEach((el) => {
      el.addEventListener('click', () => {
        const name = el.dataset.addCheck;
        if (!extraChecklistItems.includes(name)) {
          extraChecklistItems.push(name);
        }
        renderDisplayScreen();
        renderPhoneScreen('recommend');
      });
    });
  }

  document.querySelectorAll('[data-apptab]').forEach((btn) => {
    btn.addEventListener('click', () => renderPhoneScreen(btn.dataset.apptab));
  });

  // =========================================================
  // 7. PRESENTATION (PPT) TAB WORKSPACE
  // =========================================================
  const PPT_STORAGE_KEY = 'mune_savit_ppt_slides_v1';
  const DEFAULT_SLIDES = [
    {
      title: '01. 표지 · MUNE SAVIT-BAG',
      bullets: [
        '슬로건: Spend Smart, Live Better (현명한 소비, 더 나은 삶)',
        '브랜드 MUNE (Mute + New) 및 제품명 SAVIT-BAG (Save + It) 소개',
        '불필요한 지출을 줄여주는 스마트 장바구니 프로젝트 발표'
      ],
      notes: '발표 시작 인사 및 전체 브랜드 방향성을 소개합니다.'
    },
    {
      title: '02. 기획 배경 및 문제 인식',
      bullets: [
        '장보기 중 충동구매와 예산 초과가 반복되는 소비 패턴',
        '매대 가격을 일일이 합산하거나 스마트폰 메모를 확인하는 번거로움',
        '물건을 넣는 자연스러운 동작만으로 실시간 지출 관리가 가능한 솔루션 필요'
      ],
      notes: '기존 장바구니 이용 시 겪는 불편함과 기획 계기를 설명합니다.'
    },
    {
      title: '03. 타겟 고객 및 기대 효과',
      bullets: [
        '주요 타겟: 합리적 소비와 자기만의 취향을 중시하는 2030 세대',
        '일상 토트백의 디자인 감성과 스마트 예산 관리 기능의 결합',
        '계획적 소비 습관 형성 및 마트 행사 정보를 활용한 생활비 절감'
      ],
      notes: '2030 타겟층의 라이프스타일과 연결해 기대 효과를 강조합니다.'
    },
    {
      title: '04. 제품 구성 및 향후 확장 계획',
      bullets: [
        '단일 에디션 구성: 가방 본체(내부 바코드 스캐너) + 6×6.3cm 클립 디스플레이 + 키링 세트',
        '소재 구성: 나일론 퀼팅 본체, 네오프렌 손잡이, 가죽 MUNE 라벨',
        '여기에 추가 PPT 장표 이미지를 업로드해 바로 발표할 수 있습니다.'
      ],
      notes: '발표 마무리 및 질의응답 안내.'
    }
  ];

  let slides = [];
  try {
    const saved = localStorage.getItem(PPT_STORAGE_KEY);
    slides = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(DEFAULT_SLIDES));
  } catch (_) {
    slides = JSON.parse(JSON.stringify(DEFAULT_SLIDES));
  }
  if (!Array.isArray(slides) || slides.length === 0) {
    slides = JSON.parse(JSON.stringify(DEFAULT_SLIDES));
  }
  let currentSlideIdx = 0;

  const pptTocList = document.getElementById('pptTocList');
  const pptSlideCanvas = document.getElementById('pptSlideCanvas');
  const pptPageIndicator = document.getElementById('pptPageIndicator');
  const pptEditTitle = document.getElementById('pptEditTitle');
  const pptEditBody = document.getElementById('pptEditBody');
  const pptEditNotes = document.getElementById('pptEditNotes');

  function saveSlides() {
    try {
      localStorage.setItem(PPT_STORAGE_KEY, JSON.stringify(slides));
    } catch (_) { /* ignore storage quota */ }
  }

  function renderPPT() {
    if (currentSlideIdx >= slides.length) currentSlideIdx = Math.max(0, slides.length - 1);
    const active = slides[currentSlideIdx];

    if (pptTocList) {
      pptTocList.innerHTML = slides.map((s, idx) => `
        <li>
          <button type="button" class="ppt-toc-item ${idx === currentSlideIdx ? 'active' : ''}" data-slide-idx="${idx}">
            <span class="ppt-toc-num">SLIDE ${String(idx + 1).padStart(2, '0')}</span>
            <span class="ppt-toc-title">${s.title || '제목 없는 슬라이드'}</span>
          </button>
        </li>
      `).join('');

      pptTocList.querySelectorAll('[data-slide-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentSlideIdx = Number(btn.dataset.slideIdx);
          renderPPT();
        });
      });
    }

    if (pptSlideCanvas && active) {
      if (active.imageData) {
        pptSlideCanvas.classList.add('has-image');
        pptSlideCanvas.innerHTML = `<img src="${active.imageData}" alt="${active.title}" />`;
      } else {
        pptSlideCanvas.classList.remove('has-image');
        const bullets = (active.bullets || []).filter((b) => b.trim().length > 0);
        pptSlideCanvas.innerHTML = `
          <div>
            <span class="ppt-slide-kicker">MUNE · SAVIT-BAG PRESENTATION</span>
            <h2 class="ppt-slide-title">${active.title || '제목 없음'}</h2>
            <ul class="ppt-slide-bullets">
              ${bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
          <div class="ppt-slide-footer">
            <span>Spend Smart, Live Better</span>
            <span>${currentSlideIdx + 1} / ${slides.length}</span>
          </div>
        `;
      }
    }

    if (pptPageIndicator) {
      pptPageIndicator.textContent = `${currentSlideIdx + 1} / ${slides.length}`;
    }

    if (active && pptEditTitle && pptEditBody && pptEditNotes) {
      pptEditTitle.value = active.title || '';
      pptEditBody.value = (active.bullets || []).join('\n');
      pptEditNotes.value = active.notes || '';
    }
  }

  if (pptEditTitle) {
    pptEditTitle.addEventListener('input', () => {
      slides[currentSlideIdx].title = pptEditTitle.value;
      saveSlides();
      renderPPT();
    });
  }
  if (pptEditBody) {
    pptEditBody.addEventListener('input', () => {
      slides[currentSlideIdx].bullets = pptEditBody.value.split('\n');
      saveSlides();
      renderPPT();
    });
  }
  if (pptEditNotes) {
    pptEditNotes.addEventListener('input', () => {
      slides[currentSlideIdx].notes = pptEditNotes.value;
      saveSlides();
    });
  }

  document.getElementById('pptPrevBtn')?.addEventListener('click', () => {
    if (currentSlideIdx > 0) {
      currentSlideIdx--;
      renderPPT();
    }
  });

  document.getElementById('pptNextBtn')?.addEventListener('click', () => {
    if (currentSlideIdx < slides.length - 1) {
      currentSlideIdx++;
      renderPPT();
    }
  });

  document.getElementById('pptAddSlideBtn')?.addEventListener('click', () => {
    slides.push({
      title: `${String(slides.length + 1).padStart(2, '0')}. 새 슬라이드`,
      bullets: ['여기에 발표할 핵심 내용을 작성하세요.'],
      notes: ''
    });
    currentSlideIdx = slides.length - 1;
    saveSlides();
    renderPPT();
  });

  document.getElementById('pptDeleteSlideBtn')?.addEventListener('click', () => {
    if (slides.length <= 1) return;
    slides.splice(currentSlideIdx, 1);
    currentSlideIdx = Math.max(0, currentSlideIdx - 1);
    saveSlides();
    renderPPT();
  });

  document.getElementById('pptResetBtn')?.addEventListener('click', () => {
    slides = JSON.parse(JSON.stringify(DEFAULT_SLIDES));
    currentSlideIdx = 0;
    saveSlides();
    renderPPT();
  });

  document.getElementById('pptImageInput')?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        slides.push({
          title: file.name.replace(/\.[^.]+$/, ''),
          bullets: [],
          notes: '',
          imageData: reader.result
        });
        currentSlideIdx = slides.length - 1;
        saveSlides();
        renderPPT();
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  });

  document.getElementById('pptFullscreenBtn')?.addEventListener('click', () => {
    if (pptSlideCanvas && pptSlideCanvas.requestFullscreen) {
      pptSlideCanvas.requestFullscreen();
    }
  });

  // Initial render
  renderMartGrid();
  updateSimulator();
  syncBagKeyrings();
  renderPhoneScreen('home');
  renderPPT();
})();
