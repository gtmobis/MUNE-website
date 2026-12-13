(() => {
  'use strict';

  // Helper: create rounded rectangle THREE.Shape centered at (0,0)
  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // Helper: stadium (capsule) shape for USB-C port
  function stadiumShape(w, h) {
    return roundedRectShape(w, h, h / 2 - 0.001);
  }

  // Helper: subtle orbit controller without needing external OrbitControls module
  function attachOrbit(canvas, camera, state, onInteract) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    function updateCamera() {
      const phi = Math.max(0.15, Math.min(Math.PI - 0.12, state.phi));
      state.phi = phi;
      const r = state.radius;
      camera.position.x = state.target.x + r * Math.sin(phi) * Math.sin(state.theta);
      camera.position.y = state.target.y + r * Math.cos(phi);
      camera.position.z = state.target.z + r * Math.sin(phi) * Math.cos(state.theta);
      camera.lookAt(state.target);
    }

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      if (onInteract) onInteract();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.theta -= dx * 0.011;
      state.phi -= dy * 0.01;
      updateCamera();
    });

    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.radius = Math.max(state.minRadius, Math.min(state.maxRadius, state.radius + e.deltaY * 0.004));
      updateCamera();
    }, { passive: false });

    updateCamera();
    return updateCamera;
  }

  // =========================================================
  // 1. 3D SAVIT-BAG VIEWER
  // =========================================================
  function initBagViewer() {
    const canvas = document.getElementById('bag3dCanvas');
    if (!canvas || typeof THREE === 'undefined') return null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.56));
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 0.72);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xd9e6ff, 0.35);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const bagRoot = new THREE.Group();
    bagRoot.position.y = -0.35;
    scene.add(bagRoot);

    // Materials (dynamic for 4 colorways) — convert sRGB hex to linear for sRGBEncoding renderer
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xf9f4ea).convertSRGBToLinear(),
      roughness: 0.72,
      metalness: 0.03
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xe6decb).convertSRGBToLinear(),
      roughness: 0.85,
      metalness: 0.02
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x9db0e0).convertSRGBToLinear(),
      roughness: 0.52,
      metalness: 0.04
    });
    const liningMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x9db0e0).convertSRGBToLinear(),
      roughness: 0.65,
      side: THREE.DoubleSide
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ee,
      roughness: 0.22,
      metalness: 0.88
    });

    // Tapered quilted tote shell using 4 walls + bottom so inside cavity is genuinely hollow!
    const bagH = 2.05;
    const wBot = 2.35, wTop = 2.95;
    const dBot = 1.05, dTop = 1.28;

    function createTaperedPanel(wB, wT, h, thick, bevel) {
      const shape = new THREE.Shape();
      shape.moveTo(-wB / 2, 0);
      shape.lineTo(wB / 2, 0);
      shape.lineTo(wT / 2, h);
      shape.lineTo(-wT / 2, h);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thick,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3
      });
      geo.center();
      return geo;
    }

    // Front & Back quilted panels
    const frontGeo = createTaperedPanel(wBot, wTop, bagH, 0.1, 0.05);
    const frontWall = new THREE.Mesh(frontGeo, bodyMat);
    frontWall.position.set(0, bagH / 2, dBot / 2 + 0.04);
    frontWall.rotation.x = -0.055;
    bagRoot.add(frontWall);

    const backWall = new THREE.Mesh(frontGeo, bodyMat);
    backWall.position.set(0, bagH / 2, -(dBot / 2 + 0.04));
    backWall.rotation.x = 0.055;
    bagRoot.add(backWall);

    // Subtle quilted horizontal stitch ribs on front & back
    [0.45, 1.55].forEach((yOff) => {
      const ribGeo = new THREE.BoxGeometry(2.58, 0.035, 0.04);
      const r1 = new THREE.Mesh(ribGeo, seamMat);
      r1.position.set(0, yOff, dBot / 2 + 0.115 + (yOff - 1) * 0.05);
      bagRoot.add(r1);
      const r2 = new THREE.Mesh(ribGeo, seamMat);
      r2.position.set(0, yOff, -(dBot / 2 + 0.115 + (yOff - 1) * 0.05));
      bagRoot.add(r2);
    });

    // Side walls
    const sideGeo = createTaperedPanel(dBot, dTop, bagH, 0.1, 0.04);
    const leftWall = new THREE.Mesh(sideGeo, bodyMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.rotation.z = 0.14;
    leftWall.position.set(-(wBot + wTop) / 4, bagH / 2, 0);
    bagRoot.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, bodyMat);
    rightWall.rotation.y = Math.PI / 2;
    rightWall.rotation.z = -0.14;
    rightWall.position.set((wBot + wTop) / 4, bagH / 2, 0);
    bagRoot.add(rightWall);

    // Bottom base
    const baseGeo = new THREE.BoxGeometry(wBot + 0.08, 0.14, dBot + 0.1);
    const baseMesh = new THREE.Mesh(baseGeo, bodyMat);
    baseMesh.position.set(0, 0.06, 0);
    bagRoot.add(baseMesh);

    // Side pockets (left & right)
    const pocketGeo = createTaperedPanel(dBot * 0.92, dTop * 0.96, 1.12, 0.09, 0.035);
    const leftPocket = new THREE.Mesh(pocketGeo, bodyMat);
    leftPocket.rotation.y = Math.PI / 2;
    leftPocket.rotation.z = 0.12;
    leftPocket.position.set(-1.42, 0.62, 0);
    bagRoot.add(leftPocket);

    const rightPocket = new THREE.Mesh(pocketGeo, bodyMat);
    rightPocket.rotation.y = Math.PI / 2;
    rightPocket.rotation.z = -0.12;
    rightPocket.position.set(1.42, 0.62, 0);
    bagRoot.add(rightPocket);

    // Interior lining collar + inner floor
    const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(wBot - 0.1, 0.06, dBot - 0.08), liningMat);
    innerFloor.position.set(0, 0.14, 0);
    bagRoot.add(innerFloor);

    const innerBackLining = new THREE.Mesh(createTaperedPanel(wBot - 0.14, wTop - 0.18, bagH - 0.12, 0.03, 0.01), liningMat);
    innerBackLining.position.set(0, bagH / 2 - 0.02, -(dBot / 2 - 0.02));
    innerBackLining.rotation.x = 0.055;
    bagRoot.add(innerBackLining);

    const innerFrontLining = new THREE.Mesh(createTaperedPanel(wBot - 0.14, wTop - 0.18, bagH - 0.12, 0.03, 0.01), liningMat);
    innerFrontLining.position.set(0, bagH / 2 - 0.02, dBot / 2 - 0.02);
    innerFrontLining.rotation.x = -0.055;
    bagRoot.add(innerFrontLining);

    // Built-in Interior Barcode Scanner (top center inside back wall)
    const scannerGroup = new THREE.Group();
    scannerGroup.position.set(0, 1.72, -0.52);
    scannerGroup.rotation.x = 0.08;
    const scanHousing = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRectShape(0.62, 0.24, 0.06), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 }),
      new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.4 })
    );
    scannerGroup.add(scanHousing);

    const scanWindow = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRectShape(0.42, 0.13, 0.025), { depth: 0.02, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.2, metalness: 0.4 })
    );
    scanWindow.position.set(0, 0, 0.065);
    scannerGroup.add(scanWindow);

    const scanLedMat = new THREE.MeshBasicMaterial({ color: 0x2de08b });
    const scanLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), scanLedMat);
    scanLed.position.set(0, 0, 0.09);
    scannerGroup.add(scanLed);
    bagRoot.add(scannerGroup);

    // Leather MUNE Label on Front Bottom-Right
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 112;
    const lctx = labelCanvas.getContext('2d');
    lctx.fillStyle = '#b4723d';
    lctx.fillRect(0, 0, 256, 112);
    lctx.strokeStyle = '#8b5326';
    lctx.lineWidth = 4;
    lctx.strokeRect(8, 8, 240, 96);
    lctx.fillStyle = '#5c3313';
    lctx.font = 'bold 42px Outfit, sans-serif';
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';
    lctx.fillText('• MUNE •', 128, 58);
    const labelTex = new THREE.CanvasTexture(labelCanvas);
    labelTex.encoding = THREE.sRGBEncoding;

    const leatherPatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.28, 0.04),
      new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.78 })
    );
    leatherPatch.position.set(0.74, 0.4, 0.65);
    leatherPatch.rotation.x = -0.055;
    bagRoot.add(leatherPatch);

    // Silver D-rings & Neoprene Handles (Front and Back)
    [-0.72, 0.72].forEach((xPos) => {
      [0.64, -0.64].forEach((zPos) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 14, 28), metalMat);
        ring.position.set(xPos, bagH + 0.05, zPos);
        bagRoot.add(ring);

        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.05), bodyMat);
        tab.position.set(xPos, bagH - 0.02, zPos);
        bagRoot.add(tab);
      });
    });

    function createHandle(zSign) {
      const zOff = zSign * 0.62;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.72, bagH + 0.12, zOff),
        new THREE.Vector3(-0.58, bagH + 0.92, zOff * 0.85),
        new THREE.Vector3(0, bagH + 1.32, zOff * 0.65),
        new THREE.Vector3(0.58, bagH + 0.92, zOff * 0.85),
        new THREE.Vector3(0.72, bagH + 0.12, zOff)
      ]);
      const geo = new THREE.TubeGeometry(curve, 36, 0.085, 16, false);
      return new THREE.Mesh(geo, handleMat);
    }
    bagRoot.add(createHandle(1));
    bagRoot.add(createHandle(-1));

    // Attachable Clip Display on Front Rim (6cm x 6.3cm ratio)
    const attachedDispGroup = new THREE.Group();
    attachedDispGroup.position.set(0, bagH - 0.08, 0.74);
    const miniDispCase = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRectShape(0.54, 0.567, 0.08), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 }),
      handleMat
    );
    attachedDispGroup.add(miniDispCase);
    const miniDispScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.441),
      new THREE.MeshStandardMaterial({ color: 0x1e2639, roughness: 0.2, emissive: 0x16223d })
    );
    miniDispScr.position.z = 0.086;
    attachedDispGroup.add(miniDispScr);
    attachedDispGroup.visible = false;
    bagRoot.add(attachedDispGroup);

    // Camera orbit state
    const orbitState = {
      theta: 0.42,
      phi: 1.28,
      radius: 7.0,
      minRadius: 4.2,
      maxRadius: 9.8,
      target: new THREE.Vector3(0, 1.12, 0)
    };
    let autoSpin = false;
    const updateCam = attachOrbit(canvas, camera, orbitState, () => { autoSpin = false; });

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 500;
      const h = parent.clientHeight || 460;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    function animate() {
      requestAnimationFrame(animate);
      if (autoSpin) {
        orbitState.theta += 0.008;
        updateCam();
      }
      renderer.render(scene, camera);
    }
    animate();

    return {
      setColor(bodyHex, handleHex) {
        bodyMat.color.set(bodyHex).convertSRGBToLinear();
        handleMat.color.set(handleHex).convertSRGBToLinear();
        liningMat.color.set(handleHex).convertSRGBToLinear();
        seamMat.color.set(bodyHex).convertSRGBToLinear().multiplyScalar(0.84);
      },
      setDisplayAttached(show) {
        attachedDispGroup.visible = !!show;
      },
      setAutoSpin(enabled) {
        autoSpin = !!enabled;
      },
      setAngle(preset) {
        autoSpin = false;
        if (preset === 'front') {
          orbitState.theta = 0; orbitState.phi = 1.34; orbitState.radius = 6.9;
        } else if (preset === 'side') {
          orbitState.theta = Math.PI / 2; orbitState.phi = 1.34; orbitState.radius = 6.8;
        } else if (preset === 'back') {
          orbitState.theta = Math.PI; orbitState.phi = 1.34; orbitState.radius = 6.9;
        } else if (preset === 'inside') {
          orbitState.theta = 0.15; orbitState.phi = 0.68; orbitState.radius = 5.6;
        }
        updateCam();
      },
      pulseScanner() {
        scanLedMat.color.set(0x00ff99);
        setTimeout(() => scanLedMat.color.set(0x2de08b), 500);
      }
    };
  }

  // =========================================================
  // 2. 3D CLIP-ON DISPLAY VIEWER (6cm x 6.3cm + USB-C bottom!)
  // =========================================================
  function initDisplayViewer() {
    const canvas = document.getElementById('display3dCanvas');
    if (!canvas || typeof THREE === 'undefined') return null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(3, 5, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xc5d1eb, 0.55);
    rimLight.position.set(-4, -4, -3);
    scene.add(rimLight);

    const dispRoot = new THREE.Group();
    scene.add(dispRoot);

    // Exact 6.0cm : 6.3cm ratio (width = 2.0, height = 2.1)
    const dispW = 2.0;
    const dispH = 2.1;
    const skyMat = new THREE.MeshStandardMaterial({ color: 0x9db0e0, roughness: 0.42, metalness: 0.08 });
    const darkBezelMat = new THREE.MeshStandardMaterial({ color: 0x22293a, roughness: 0.3, metalness: 0.15 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, roughness: 0.9 });
    const metalPortMat = new THREE.MeshStandardMaterial({ color: 0xd9e0ed, roughness: 0.25, metalness: 0.9 });
    const darkHoleMat = new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: 0.95 });

    // Outer rounded rectangular shell (6 : 6.3)
    const shellGeo = new THREE.ExtrudeGeometry(roundedRectShape(dispW, dispH, 0.28), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 4
    });
    shellGeo.center();
    const shellMesh = new THREE.Mesh(shellGeo, skyMat);
    dispRoot.add(shellMesh);

    // Front dark glass bezel
    const bezelGeo = new THREE.ExtrudeGeometry(roundedRectShape(dispW - 0.18, dispH - 0.18, 0.2), {
      depth: 0.02,
      bevelEnabled: false
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, darkBezelMat);
    bezelMesh.position.z = 0.115;
    dispRoot.add(bezelMesh);

    // Live Canvas Texture on Front LCD Screen (6 : 6.3 ratio)
    const scrCanvas = document.createElement('canvas');
    scrCanvas.width = 360;
    scrCanvas.height = 378; // Exact 60:63!
    const scrTex = new THREE.CanvasTexture(scrCanvas);
    scrTex.encoding = THREE.sRGBEncoding;

    const lcdMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(dispW - 0.34, dispH - 0.34),
      new THREE.MeshBasicMaterial({ map: scrTex })
    );
    lcdMesh.position.z = 0.138;
    dispRoot.add(lcdMesh);

    // Back 360° Ball Mount + Tilt Joint + Clip Arms (matching rdsagf.png)
    const backMount = new THREE.Group();
    backMount.position.z = -0.14;

    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 28), skyMat);
    baseCollar.rotation.x = Math.PI / 2;
    backMount.add(baseCollar);

    const ballJoint = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), skyMat);
    ballJoint.position.z = -0.14;
    backMount.add(ballJoint);

    const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 24), skyMat);
    hingeBarrel.rotation.z = Math.PI / 2;
    hingeBarrel.position.set(0, -0.04, -0.34);
    backMount.add(hingeBarrel);

    // Upper clip jaw
    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.85), skyMat);
    upperJaw.position.set(0, 0.07, -0.74);
    upperJaw.rotation.x = -0.08;
    backMount.add(upperJaw);

    const upperPad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.45), rubberMat);
    upperPad.position.set(0, -0.01, -0.88);
    backMount.add(upperPad);

    // Lower clip jaw
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.85), skyMat);
    lowerJaw.position.set(0, -0.22, -0.72);
    lowerJaw.rotation.x = 0.32;
    backMount.add(lowerJaw);

    const lowerPad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.45), rubberMat);
    lowerPad.position.set(0, -0.14, -0.86);
    lowerPad.rotation.x = 0.32;
    backMount.add(lowerPad);

    dispRoot.add(backMount);

    // BOTTOM USB TYPE-C CHARGING PORT HOLE (y = -dispH/2 - 0.035)
    const usbcGroup = new THREE.Group();
    usbcGroup.position.set(0, -(dispH / 2 + 0.035), 0);
    usbcGroup.rotation.x = Math.PI / 2;

    const portOuterRim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(stadiumShape(0.42, 0.15), { depth: 0.025, bevelEnabled: false }),
      metalPortMat
    );
    portOuterRim.position.z = -0.01;
    usbcGroup.add(portOuterRim);

    const portHole = new THREE.Mesh(
      new THREE.ExtrudeGeometry(stadiumShape(0.34, 0.1), { depth: 0.03, bevelEnabled: false }),
      darkHoleMat
    );
    portHole.position.z = -0.005;
    usbcGroup.add(portHole);

    const portTongue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.02), metalPortMat);
    portTongue.position.z = 0.012;
    usbcGroup.add(portTongue);

    dispRoot.add(usbcGroup);

    // Center pivot slightly backward so clip + display rotate evenly
    dispRoot.position.z = 0.22;

    const orbitState = {
      theta: 0.35,
      phi: 1.45,
      radius: 5.2,
      minRadius: 3.2,
      maxRadius: 8.0,
      target: new THREE.Vector3(0, -0.05, -0.1)
    };
    const updateCam = attachOrbit(canvas, camera, orbitState);

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 320;
      const h = parent.clientHeight || 274;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    function animate() {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    }
    animate();

    function drawScreen({ spent, budget, itemCount, lastName, isOver }) {
      const ctx = scrCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 360, 378);

      // Top bar
      ctx.fillStyle = '#364c84';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText('MUNE · LIVE', 24, 38);
      ctx.fillStyle = '#55617d';
      ctx.font = 'bold 18px Outfit, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('USB-C 92%', 336, 38);
      ctx.textAlign = 'left';

      // Main price
      ctx.fillStyle = isOver ? '#d43c4e' : '#1e273d';
      ctx.font = '800 54px Outfit, sans-serif';
      ctx.fillText(`₩${spent.toLocaleString('ko-KR')}`, 24, 130);

      ctx.fillStyle = '#55617d';
      ctx.font = '600 20px Pretendard, sans-serif';
      ctx.fillText(lastName ? `최근: ${lastName}` : `총 ${itemCount}개 스캔됨`, 24, 175);

      // Progress bar
      ctx.fillStyle = '#e7edf9';
      ctx.fillRect(24, 212, 312, 18);
      const ratio = Math.min(1, budget > 0 ? spent / budget : 0);
      ctx.fillStyle = isOver ? '#d43c4e' : '#364c84';
      ctx.fillRect(24, 212, Math.round(312 * ratio), 18);

      // Remain text
      const diff = budget - spent;
      ctx.fillStyle = isOver ? '#d43c4e' : '#364c84';
      ctx.font = 'bold 21px Pretendard, sans-serif';
      ctx.fillText(
        isOver ? `예산 ₩${Math.abs(diff).toLocaleString('ko-KR')} 초과!` : `남은 예산 ₩${diff.toLocaleString('ko-KR')}`,
        24,
        266
      );

      // Bottom indicator
      ctx.fillStyle = '#f3f6fc';
      ctx.fillRect(24, 304, 312, 46);
      ctx.fillStyle = '#364c84';
      ctx.font = 'bold 18px Pretendard, sans-serif';
      ctx.fillText('6.0 × 6.3 cm · 밑면 USB-C', 46, 333);

      scrTex.needsUpdate = true;
    }

    return {
      resize,
      updateScreen: drawScreen,
      setAngle(preset) {
        if (preset === 'front') {
          orbitState.theta = 0; orbitState.phi = 1.5; orbitState.radius = 5.0;
        } else if (preset === 'side') {
          orbitState.theta = Math.PI / 2; orbitState.phi = 1.5; orbitState.radius = 5.2;
        } else if (preset === 'back') {
          orbitState.theta = Math.PI - 0.25; orbitState.phi = 1.42; orbitState.radius = 5.2;
        } else if (preset === 'bottom') {
          orbitState.theta = 0.08; orbitState.phi = 2.88; orbitState.radius = 4.3;
        }
        updateCam();
      }
    };
  }

  window.MUNE3D = {
    initBagViewer,
    initDisplayViewer
  };
})();
