import * as THREE from 'three';

export interface ProceduralTexturePack {
  footballField: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  schoolSign: THREE.CanvasTexture;
  gateArchSign: THREE.CanvasTexture;
  coopSign: THREE.CanvasTexture;
  prSign: THREE.CanvasTexture;
  schoolBankSign: THREE.CanvasTexture;
  gateBanner: THREE.CanvasTexture;
  norahSign: THREE.CanvasTexture;
  publicLibrarySign: THREE.CanvasTexture;
  incubationSign: THREE.CanvasTexture;
  honeycombDomeSign: THREE.CanvasTexture;
  ratchaphruekSign: THREE.CanvasTexture;
  parichatSign: THREE.CanvasTexture;
  suphannikarSign: THREE.CanvasTexture;
  electricalSign: THREE.CanvasTexture;
  civilArchitectureSign: THREE.CanvasTexture;
  computerElectronicsSign: THREE.CanvasTexture;
  noraCafeSign: THREE.CanvasTexture;
  canteenSign: THREE.CanvasTexture;
  teptaroSign: THREE.CanvasTexture;
  relatedDeptSign: THREE.CanvasTexture;
  fashionInfirmarySign: THREE.CanvasTexture;
  smartClassroomSign: THREE.CanvasTexture;
  workshopBaySigns: THREE.CanvasTexture[];
  witsanuBackdrop: THREE.CanvasTexture;
  vendorSigns: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
  asphaltTile: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  weight: string,
  initialSize: number,
  fontFamily: string,
  minSize = 14,
): void {
  let fontSize = initialSize;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  while (fontSize > minSize) {
    ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 2;
  }

  ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
  const measuredWidth = ctx.measureText(text).width;
  const x = centerX - measuredWidth / 2;
  ctx.fillText(text, x, centerY);
}

const SIGN_FONT_FAMILY = '"Prompt", "Noto Sans Thai", sans-serif';

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const textures: THREE.Texture[] = [];
  let isDisposed = false;

  // 1. Football Field Texture (Mowed green stripes + white markings)
  const fieldCanvas = document.createElement('canvas');
  fieldCanvas.width = 1024;
  fieldCanvas.height = 768;
  const fctx = fieldCanvas.getContext('2d')!;

  const stripeCount = 14;
  const stripeW = fieldCanvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    fctx.fillStyle = i % 2 === 0 ? '#4cb848' : '#43aa40';
    fctx.fillRect(i * stripeW, 0, stripeW + 1, fieldCanvas.height);
  }

  // Subtle turf grain
  fctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 1800; i++) {
    const gx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const gy = (Math.sin(i * 78.233) * 43758.5453) % 1;
    fctx.fillRect(Math.abs(gx) * fieldCanvas.width, Math.abs(gy) * fieldCanvas.height, 3, 3);
  }

  // White pitch markings
  fctx.strokeStyle = 'rgba(255,255,255,0.92)';
  fctx.lineWidth = 7;
  const pad = 42;
  const pw = fieldCanvas.width - pad * 2;
  const ph = fieldCanvas.height - pad * 2;
  fctx.strokeRect(pad, pad, pw, ph);

  // Halfway line & center circle
  fctx.beginPath();
  fctx.moveTo(fieldCanvas.width / 2, pad);
  fctx.lineTo(fieldCanvas.width / 2, fieldCanvas.height - pad);
  fctx.stroke();

  fctx.beginPath();
  fctx.arc(fieldCanvas.width / 2, fieldCanvas.height / 2, 92, 0, Math.PI * 2);
  fctx.stroke();

  fctx.fillStyle = '#ffffff';
  fctx.beginPath();
  fctx.arc(fieldCanvas.width / 2, fieldCanvas.height / 2, 8, 0, Math.PI * 2);
  fctx.fill();

  // Left & Right penalty areas
  const penW = 140;
  const penH = 340;
  const goalBoxW = 56;
  const goalBoxH = 170;
  fctx.strokeRect(pad, (fieldCanvas.height - penH) / 2, penW, penH);
  fctx.strokeRect(pad, (fieldCanvas.height - goalBoxH) / 2, goalBoxW, goalBoxH);
  fctx.strokeRect(fieldCanvas.width - pad - penW, (fieldCanvas.height - penH) / 2, penW, penH);
  fctx.strokeRect(fieldCanvas.width - pad - goalBoxW, (fieldCanvas.height - goalBoxH) / 2, goalBoxW, goalBoxH);

  // Penalty arcs
  fctx.beginPath();
  fctx.arc(pad + 100, fieldCanvas.height / 2, 72, -0.68, 0.68);
  fctx.stroke();
  fctx.beginPath();
  fctx.arc(fieldCanvas.width - pad - 100, fieldCanvas.height / 2, 72, Math.PI - 0.68, Math.PI + 0.68);
  fctx.stroke();

  const footballField = finalizeColorTexture(fieldCanvas, maxAnisotropy);
  textures.push(footballField);

  // 2. Thai Flag Texture (ธงไตรรงค์)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 512;
  flagCanvas.height = 340;
  const flctx = flagCanvas.getContext('2d')!;
  const hUnit = flagCanvas.height / 6;
  flctx.fillStyle = '#d92128'; // Red
  flctx.fillRect(0, 0, flagCanvas.width, hUnit);
  flctx.fillStyle = '#f8fafc'; // White
  flctx.fillRect(0, hUnit, flagCanvas.width, hUnit);
  flctx.fillStyle = '#1e3a8a'; // Navy Blue (2 units)
  flctx.fillRect(0, hUnit * 2, flagCanvas.width, hUnit * 2);
  flctx.fillStyle = '#f8fafc'; // White
  flctx.fillRect(0, hUnit * 4, flagCanvas.width, hUnit);
  flctx.fillStyle = '#d92128'; // Red
  flctx.fillRect(0, hUnit * 5, flagCanvas.width, hUnit);
  const thaiFlag = finalizeColorTexture(flagCanvas, maxAnisotropy);
  textures.push(thaiFlag);

  // 3. School Monument Sign (วิทยาลัยเทคนิคพัทลุง)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 256;
  const sctx = signCanvas.getContext('2d')!;
  const drawSchoolSign = () => {
    const grad = sctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#7c2d12');
    grad.addColorStop(1, '#451a03');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 1024, 256);
    sctx.strokeStyle = '#fbbf24';
    sctx.lineWidth = 10;
    sctx.strokeRect(14, 14, 996, 228);

    sctx.fillStyle = '#fef3c7';
    drawCenteredText(
      sctx,
      'วิทยาลัยเทคนิคพัทลุง',
      512,
      106,
      920,
      '700',
      74,
      SIGN_FONT_FAMILY,
    );

    sctx.fillStyle = '#fcd34d';
    drawCenteredText(
      sctx,
      'PHATTHALUNG TECHNICAL COLLEGE',
      512,
      182,
      920,
      '600',
      32,
      SIGN_FONT_FAMILY,
    );
  };
  drawSchoolSign();
  const schoolSign = finalizeColorTexture(signCanvas, maxAnisotropy);
  textures.push(schoolSign);

  // 3B. Main Entrance Gate Crossbeam Signboard (ซุ้มประตูทางเข้า "วิทยาลัยเทคนิคพัทลุง")
  const gateArchCanvas = document.createElement('canvas');
  gateArchCanvas.width = 1024;
  gateArchCanvas.height = 144;
  const gactx = gateArchCanvas.getContext('2d')!;
  const drawGateArchSign = () => {
    const grad = gactx.createLinearGradient(0, 0, 0, 144);
    grad.addColorStop(0, '#5c220e');
    grad.addColorStop(1, '#331307');
    gactx.fillStyle = grad;
    gactx.fillRect(0, 0, 1024, 144);

    // Double gold border
    gactx.strokeStyle = '#fbbf24';
    gactx.lineWidth = 6;
    gactx.strokeRect(8, 8, 1008, 128);
    gactx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    gactx.lineWidth = 2;
    gactx.strokeRect(16, 16, 992, 112);

    gactx.fillStyle = '#fef3c7';
    drawCenteredText(
      gactx,
      'วิทยาลัยเทคนิคพัทลุง',
      512,
      56,
      940,
      '700',
      60,
      SIGN_FONT_FAMILY,
    );

    gactx.fillStyle = '#fcd34d';
    drawCenteredText(
      gactx,
      'PHATTHALUNG TECHNICAL COLLEGE',
      512,
      108,
      940,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawGateArchSign();
  const gateArchSign = finalizeColorTexture(gateArchCanvas, maxAnisotropy);
  textures.push(gateArchSign);

  // 3C. Co-op Store Signboard ("สหกรณ์วิทยาลัยเทคนิคพัทลุง")
  const coopCanvas = document.createElement('canvas');
  coopCanvas.width = 896;
  coopCanvas.height = 176;
  const coopCtx = coopCanvas.getContext('2d')!;
  const drawCoopSign = () => {
    const grad = coopCtx.createLinearGradient(0, 0, 0, 176);
    grad.addColorStop(0, '#047857');
    grad.addColorStop(1, '#064e3b');
    coopCtx.fillStyle = grad;
    coopCtx.fillRect(0, 0, 896, 176);

    // Double gold border
    coopCtx.strokeStyle = '#fbbf24';
    coopCtx.lineWidth = 7;
    coopCtx.strokeRect(8, 8, 880, 160);
    coopCtx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    coopCtx.lineWidth = 2;
    coopCtx.strokeRect(16, 16, 864, 144);

    coopCtx.fillStyle = '#ffffff';
    drawCenteredText(
      coopCtx,
      'สหกรณ์วิทยาลัยเทคนิคพัทลุง',
      448,
      68,
      820,
      '700',
      54,
      SIGN_FONT_FAMILY,
    );

    coopCtx.fillStyle = '#fde68a';
    drawCenteredText(
      coopCtx,
      'PHATTHALUNG TECHNICAL COLLEGE COOPERATIVE STORE',
      448,
      126,
      820,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawCoopSign();
  const coopSign = finalizeColorTexture(coopCanvas, maxAnisotropy);
  textures.push(coopSign);

  // 3D. Public Relations Office Signboard ("งานประชาสัมพันธ์")
  const prCanvas = document.createElement('canvas');
  prCanvas.width = 640;
  prCanvas.height = 160;
  const prctx = prCanvas.getContext('2d')!;
  const drawPrSign = () => {
    const grad = prctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#075985');
    prctx.fillStyle = grad;
    prctx.fillRect(0, 0, 640, 160);

    // Sky-blue / gold border
    prctx.strokeStyle = '#38bdf8';
    prctx.lineWidth = 7;
    prctx.strokeRect(8, 8, 624, 144);
    prctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    prctx.lineWidth = 2;
    prctx.strokeRect(15, 15, 610, 130);

    prctx.fillStyle = '#ffffff';
    drawCenteredText(
      prctx,
      'งานประชาสัมพันธ์',
      320,
      64,
      580,
      '700',
      54,
      SIGN_FONT_FAMILY,
    );

    prctx.fillStyle = '#fef08a';
    drawCenteredText(
      prctx,
      'PUBLIC RELATIONS OFFICE',
      320,
      120,
      580,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawPrSign();
  const prSign = finalizeColorTexture(prCanvas, maxAnisotropy);
  textures.push(prSign);

  // 3E. School Bank Signboard ("ธนาคารโรงเรียน / ธนาคารออมสิน")
  const bankCanvas = document.createElement('canvas');
  bankCanvas.width = 768;
  bankCanvas.height = 176;
  const bankCtx = bankCanvas.getContext('2d')!;
  const drawSchoolBankSign = () => {
    const grad = bankCtx.createLinearGradient(0, 0, 0, 176);
    grad.addColorStop(0, '#db2777'); // GSB Pink
    grad.addColorStop(1, '#9d174d');
    bankCtx.fillStyle = grad;
    bankCtx.fillRect(0, 0, 768, 176);

    // Double white/gold border
    bankCtx.strokeStyle = '#fef08a';
    bankCtx.lineWidth = 7;
    bankCtx.strokeRect(8, 8, 752, 160);
    bankCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    bankCtx.lineWidth = 2;
    bankCtx.strokeRect(16, 16, 736, 144);

    bankCtx.fillStyle = '#ffffff';
    drawCenteredText(
      bankCtx,
      'ธนาคารโรงเรียน',
      384,
      68,
      700,
      '700',
      54,
      SIGN_FONT_FAMILY,
    );

    bankCtx.fillStyle = '#fef08a';
    drawCenteredText(
      bankCtx,
      'SCHOOL SAVINGS BANK (GSB)',
      384,
      126,
      700,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawSchoolBankSign();
  const schoolBankSign = finalizeColorTexture(bankCanvas, maxAnisotropy);
  textures.push(schoolBankSign);

  // 4. Entrance Gate Welcome Banner
  const gateCanvas = document.createElement('canvas');
  gateCanvas.width = 512;
  gateCanvas.height = 160;
  const gctx = gateCanvas.getContext('2d')!;
  const drawGateBanner = () => {
    gctx.fillStyle = '#1d4ed8';
    gctx.fillRect(0, 0, 512, 160);
    gctx.strokeStyle = '#fde047';
    gctx.lineWidth = 8;
    gctx.strokeRect(8, 8, 496, 144);
    gctx.fillStyle = '#ffffff';
    drawCenteredText(gctx, 'ยินดีต้อนรับ', 256, 56, 456, '700', 42, SIGN_FONT_FAMILY);
    gctx.fillStyle = '#fef08a';
    drawCenteredText(
      gctx,
      'วิทยาลัยเทคนิคพัทลุง',
      256,
      112,
      456,
      '600',
      32,
      SIGN_FONT_FAMILY,
    );
  };
  drawGateBanner();
  const gateBanner = finalizeColorTexture(gateCanvas, maxAnisotropy);
  textures.push(gateBanner);

  // 5. Norah Ville Hotel Facade Sign
  const norahCanvas = document.createElement('canvas');
  norahCanvas.width = 512;
  norahCanvas.height = 128;
  const nctx = norahCanvas.getContext('2d')!;
  const drawNorahSign = () => {
    nctx.fillStyle = '#5c2d16';
    nctx.fillRect(0, 0, 512, 128);
    nctx.fillStyle = '#fef3c7';
    drawCenteredText(
      nctx,
      'โรงแรมโนราห์วิลล์',
      256,
      46,
      464,
      '700',
      34,
      SIGN_FONT_FAMILY,
    );
    nctx.fillStyle = '#fdba74';
    drawCenteredText(nctx, 'NORAH VILLE HOTEL', 256, 90, 464, '600', 24, SIGN_FONT_FAMILY);
  };
  drawNorahSign();
  const norahSign = finalizeColorTexture(norahCanvas, maxAnisotropy);
  textures.push(norahSign);

  // 5B. Public Library / NFE Facade Sign (ห้องสมุดประชาชน อำเภอเมือง จังหวัดพัทลุง / กศน.)
  const libCanvas = document.createElement('canvas');
  libCanvas.width = 640;
  libCanvas.height = 192;
  const lctx = libCanvas.getContext('2d')!;
  const drawPublicLibrarySign = () => {
    lctx.fillStyle = '#18181b';
    lctx.fillRect(0, 0, 640, 192);
    lctx.strokeStyle = '#eab308';
    lctx.lineWidth = 6;
    lctx.strokeRect(8, 8, 624, 176);

    lctx.fillStyle = '#fde047';
    drawCenteredText(
      lctx,
      'ห้องสมุดประชาชน',
      320,
      62,
      580,
      '700',
      48,
      SIGN_FONT_FAMILY,
    );

    lctx.fillStyle = '#fef08a';
    drawCenteredText(
      lctx,
      'อำเภอเมือง จังหวัดพัทลุง · กศน.',
      320,
      126,
      580,
      '600',
      28,
      SIGN_FONT_FAMILY,
    );
  };
  drawPublicLibrarySign();
  const publicLibrarySign = finalizeColorTexture(libCanvas, maxAnisotropy);
  textures.push(publicLibrarySign);

  // 5C. Incubation Center Sign (ศูนย์บ่มเพาะ วท.พัทลุง)
  const incCanvas = document.createElement('canvas');
  incCanvas.width = 640;
  incCanvas.height = 176;
  const ictx = incCanvas.getContext('2d')!;
  const drawIncubationSign = () => {
    const incGrad = ictx.createLinearGradient(0, 0, 0, 176);
    incGrad.addColorStop(0, '#0369a1');
    incGrad.addColorStop(1, '#0c4a6e');
    ictx.fillStyle = incGrad;
    ictx.fillRect(0, 0, 640, 176);
    ictx.strokeStyle = '#fbbf24';
    ictx.lineWidth = 7;
    ictx.strokeRect(8, 8, 624, 160);

    ictx.fillStyle = '#ffffff';
    drawCenteredText(
      ictx,
      'ศูนย์บ่มเพาะ วท.พัทลุง',
      320,
      66,
      580,
      '700',
      46,
      SIGN_FONT_FAMILY,
    );

    ictx.fillStyle = '#fde047';
    drawCenteredText(
      ictx,
      'งานกิจกรรม · อวท. วิทยาลัยเทคนิคพัทลุง',
      320,
      124,
      580,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawIncubationSign();
  const incubationSign = finalizeColorTexture(incCanvas, maxAnisotropy);
  textures.push(incubationSign);

  // 5D. Honeycomb Dome Sign (โดมรวงผึ้ง)
  const domeCanvas = document.createElement('canvas');
  domeCanvas.width = 768;
  domeCanvas.height = 160;
  const dctx = domeCanvas.getContext('2d')!;
  const drawHoneycombDomeSign = () => {
    const domeGrad = dctx.createLinearGradient(0, 0, 0, 160);
    domeGrad.addColorStop(0, '#1d4ed8');
    domeGrad.addColorStop(1, '#1e3a8a');
    dctx.fillStyle = domeGrad;
    dctx.fillRect(0, 0, 768, 160);
    dctx.strokeStyle = '#fbbf24';
    dctx.lineWidth = 8;
    dctx.strokeRect(8, 8, 752, 144);

    dctx.fillStyle = '#ffffff';
    drawCenteredText(
      dctx,
      'โดมรวงผึ้ง',
      384,
      82,
      690,
      '700',
      84,
      SIGN_FONT_FAMILY,
    );
  };
  drawHoneycombDomeSign();
  const honeycombDomeSign = finalizeColorTexture(domeCanvas, maxAnisotropy);
  textures.push(honeycombDomeSign);

  // 5E. อาคารราชพฤกษ์ Sign (แผนกเทคโนโลยีธุรกิจดิจิทัล / เทคโนโลยีสารสนเทศ)
  const ratchaCanvas = document.createElement('canvas');
  ratchaCanvas.width = 1024;
  ratchaCanvas.height = 160;
  const ractx = ratchaCanvas.getContext('2d')!;
  const drawRatchaphruekSign = () => {
    const g = ractx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ractx.fillStyle = g;
    ractx.fillRect(0, 0, 1024, 160);
    ractx.strokeStyle = '#f59e0b';
    ractx.lineWidth = 8;
    ractx.strokeRect(8, 8, 1008, 144);

    ractx.fillStyle = '#fcd34d';
    drawCenteredText(ractx, 'อาคารราชพฤกษ์', 512, 48, 940, '700', 32, SIGN_FONT_FAMILY);

    ractx.fillStyle = '#ffffff';
    drawCenteredText(
      ractx,
      'แผนกเทคโนโลยีธุรกิจดิจิทัล / เทคโนโลยีสารสนเทศ',
      512,
      106,
      940,
      '700',
      42,
      SIGN_FONT_FAMILY,
    );
  };
  drawRatchaphruekSign();
  const ratchaphruekSign = finalizeColorTexture(ratchaCanvas, maxAnisotropy);
  textures.push(ratchaphruekSign);

  // 5F. อาคารปาริชาติ Sign (แผนกการบัญชี / การจัดการ)
  const pariCanvas = document.createElement('canvas');
  pariCanvas.width = 896;
  pariCanvas.height = 152;
  const pctx = pariCanvas.getContext('2d')!;
  const drawParichatSign = () => {
    const g = pctx.createLinearGradient(0, 0, 0, 152);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    pctx.fillStyle = g;
    pctx.fillRect(0, 0, 896, 152);
    pctx.strokeStyle = '#fbbf24';
    pctx.lineWidth = 8;
    pctx.strokeRect(8, 8, 880, 136);

    pctx.fillStyle = '#fcd34d';
    drawCenteredText(pctx, 'อาคารปาริชาติ', 448, 46, 820, '700', 30, SIGN_FONT_FAMILY);

    pctx.fillStyle = '#ffffff';
    drawCenteredText(
      pctx,
      'แผนกการบัญชี / การจัดการ',
      448,
      102,
      820,
      '700',
      46,
      SIGN_FONT_FAMILY,
    );
  };
  drawParichatSign();
  const parichatSign = finalizeColorTexture(pariCanvas, maxAnisotropy);
  textures.push(parichatSign);

  // 5G. อาคารสุพรรณิการ์ Sign (แผนกการตลาด / การจัดการโลจิสติกส์)
  const suphCanvas = document.createElement('canvas');
  suphCanvas.width = 1024;
  suphCanvas.height = 160;
  const suctx = suphCanvas.getContext('2d')!;
  const drawSuphannikarSign = () => {
    const g = suctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    suctx.fillStyle = g;
    suctx.fillRect(0, 0, 1024, 160);
    suctx.strokeStyle = '#fbbf24';
    suctx.lineWidth = 8;
    suctx.strokeRect(8, 8, 1008, 144);

    suctx.fillStyle = '#fcd34d';
    drawCenteredText(suctx, 'อาคารสุพรรณิการ์', 512, 48, 940, '700', 32, SIGN_FONT_FAMILY);

    suctx.fillStyle = '#ffffff';
    drawCenteredText(
      suctx,
      'แผนกการตลาด / การจัดการโลจิสติกส์',
      512,
      106,
      940,
      '700',
      44,
      SIGN_FONT_FAMILY,
    );
  };
  drawSuphannikarSign();
  const suphannikarSign = finalizeColorTexture(suphCanvas, maxAnisotropy);
  textures.push(suphannikarSign);

  // 5H. แผนกวิชาการไฟฟ้ากำลัง Sign (แผนกไฟฟ้ากำลัง)
  const elecCanvas = document.createElement('canvas');
  elecCanvas.width = 896;
  elecCanvas.height = 160;
  const ectx = elecCanvas.getContext('2d')!;
  const drawElectricalSign = () => {
    const g = ectx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ectx.fillStyle = g;
    ectx.fillRect(0, 0, 896, 160);
    ectx.strokeStyle = '#facc15';
    ectx.lineWidth = 8;
    ectx.strokeRect(8, 8, 880, 144);

    ectx.fillStyle = '#ffffff';
    drawCenteredText(ectx, 'แผนกไฟฟ้ากำลัง', 448, 66, 820, '700', 64, SIGN_FONT_FAMILY);

    ectx.fillStyle = '#fde047';
    drawCenteredText(
      ectx,
      'วิทยาลัยเทคนิคพัทลุง',
      448,
      122,
      820,
      '600',
      24,
      SIGN_FONT_FAMILY,
    );
  };
  drawElectricalSign();
  const electricalSign = finalizeColorTexture(elecCanvas, maxAnisotropy);
  textures.push(electricalSign);

  // 5I. อาคารช่างก่อสร้างและโยธา Sign (แผนกช่างก่อสร้างโยธาและสถาปัตยกรรม)
  const civilCanvas = document.createElement('canvas');
  civilCanvas.width = 1024;
  civilCanvas.height = 160;
  const cvctx = civilCanvas.getContext('2d')!;
  const drawCivilArchitectureSign = () => {
    const g = cvctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    cvctx.fillStyle = g;
    cvctx.fillRect(0, 0, 1024, 160);
    cvctx.strokeStyle = '#14b8a6';
    cvctx.lineWidth = 8;
    cvctx.strokeRect(8, 8, 1008, 144);

    cvctx.fillStyle = '#5eead4';
    drawCenteredText(
      cvctx,
      'อาคารช่างก่อสร้างและโยธา',
      512,
      48,
      940,
      '700',
      30,
      SIGN_FONT_FAMILY,
    );

    cvctx.fillStyle = '#ffffff';
    drawCenteredText(
      cvctx,
      'แผนกช่างก่อสร้างโยธาและสถาปัตยกรรม',
      512,
      106,
      940,
      '700',
      44,
      SIGN_FONT_FAMILY,
    );
  };
  drawCivilArchitectureSign();
  const civilArchitectureSign = finalizeColorTexture(civilCanvas, maxAnisotropy);
  textures.push(civilArchitectureSign);

  // 5J. อาคารคอมพิวเตอร์ - อิเล็กฯ Sign
  const compCanvas = document.createElement('canvas');
  compCanvas.width = 1152;
  compCanvas.height = 208;
  const cpctx = compCanvas.getContext('2d')!;
  const drawComputerElectronicsSign = () => {
    const g = cpctx.createLinearGradient(0, 0, 0, 208);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    cpctx.fillStyle = g;
    cpctx.fillRect(0, 0, 1152, 208);
    cpctx.strokeStyle = '#818cf8';
    cpctx.lineWidth = 8;
    cpctx.strokeRect(8, 8, 1136, 192);

    cpctx.fillStyle = '#fde047';
    drawCenteredText(
      cpctx,
      'อาคารคอมพิวเตอร์ - อิเล็กฯ',
      576,
      44,
      1070,
      '700',
      30,
      SIGN_FONT_FAMILY,
    );

    cpctx.fillStyle = '#ffffff';
    drawCenteredText(
      cpctx,
      'แผนกวิชาเทคโนโลยีคอมพิวเตอร์ /',
      576,
      102,
      1070,
      '700',
      38,
      SIGN_FONT_FAMILY,
    );

    cpctx.fillStyle = '#ffffff';
    drawCenteredText(
      cpctx,
      'แผนกวิชาช่างอิเล็กทรอนิกส์ เมคคาทรอนิกส์และหุ่นยนต์',
      576,
      158,
      1070,
      '700',
      36,
      SIGN_FONT_FAMILY,
    );
  };
  drawComputerElectronicsSign();
  const computerElectronicsSign = finalizeColorTexture(compCanvas, maxAnisotropy);
  textures.push(computerElectronicsSign);

  // 5K. A cup coffee CAFE' / ร้านกาแฟ Nora Vill Sign
  const cafeCanvas = document.createElement('canvas');
  cafeCanvas.width = 640;
  cafeCanvas.height = 144;
  const cfctx = cafeCanvas.getContext('2d')!;
  const drawNoraCafeSign = () => {
    const g = cfctx.createLinearGradient(0, 0, 0, 144);
    g.addColorStop(0, '#4a2511');
    g.addColorStop(1, '#291408');
    cfctx.fillStyle = g;
    cfctx.fillRect(0, 0, 640, 144);
    cfctx.strokeStyle = '#fbbf24';
    cfctx.lineWidth = 7;
    cfctx.strokeRect(8, 8, 624, 128);

    cfctx.fillStyle = '#fffbeb';
    drawCenteredText(
      cfctx,
      'A cup coffee CAFE’',
      320,
      50,
      580,
      '700',
      42,
      SIGN_FONT_FAMILY,
    );

    cfctx.fillStyle = '#fcd34d';
    drawCenteredText(
      cfctx,
      'ร้านกาแฟ Nora Vill',
      320,
      98,
      580,
      '600',
      30,
      SIGN_FONT_FAMILY,
    );
  };
  drawNoraCafeSign();
  const noraCafeSign = finalizeColorTexture(cafeCanvas, maxAnisotropy);
  textures.push(noraCafeSign);

  // 5L. อาคารโรงอาหาร Sign (ห้องประชุมปัญญานันทะ / ห้องสมุดวิทยาลัย / แผนกช่างเทคนิคพื้นฐาน / โรงอาหาร)
  const canteenCanvas = document.createElement('canvas');
  canteenCanvas.width = 1152;
  canteenCanvas.height = 192;
  const cnctx = canteenCanvas.getContext('2d')!;
  const drawCanteenSign = () => {
    const g = cnctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#0369a1');
    g.addColorStop(1, '#0f172a');
    cnctx.fillStyle = g;
    cnctx.fillRect(0, 0, 1152, 192);
    cnctx.strokeStyle = '#38bdf8';
    cnctx.lineWidth = 8;
    cnctx.strokeRect(8, 8, 1136, 176);

    cnctx.fillStyle = '#fde047';
    drawCenteredText(
      cnctx,
      'อาคารโรงอาหาร · หอประชุม · ห้องสมุด',
      576,
      40,
      1070,
      '700',
      28,
      SIGN_FONT_FAMILY,
    );

    cnctx.fillStyle = '#ffffff';
    drawCenteredText(
      cnctx,
      'ห้องประชุมปัญญานันทะ / ห้องสมุดวิทยาลัย /',
      576,
      94,
      1070,
      '700',
      38,
      SIGN_FONT_FAMILY,
    );

    cnctx.fillStyle = '#ffffff';
    drawCenteredText(
      cnctx,
      'แผนกช่างเทคนิคพื้นฐาน / โรงอาหาร',
      576,
      146,
      1070,
      '700',
      38,
      SIGN_FONT_FAMILY,
    );
  };
  drawCanteenSign();
  const canteenSign = finalizeColorTexture(canteenCanvas, maxAnisotropy);
  textures.push(canteenSign);

  // 5M. อาคารเทพทาโร Sign
  const tepCanvas = document.createElement('canvas');
  tepCanvas.width = 1280;
  tepCanvas.height = 216;
  const tctx = tepCanvas.getContext('2d')!;
  const drawTeptaroSign = () => {
    const g = tctx.createLinearGradient(0, 0, 0, 216);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    tctx.fillStyle = g;
    tctx.fillRect(0, 0, 1280, 216);
    tctx.strokeStyle = '#38bdf8';
    tctx.lineWidth = 8;
    tctx.strokeRect(8, 8, 1264, 200);

    tctx.fillStyle = '#fde047';
    drawCenteredText(
      tctx,
      'อาคารเทพทาโร / แผนกวิชาสามัญ /',
      640,
      46,
      1190,
      '700',
      34,
      SIGN_FONT_FAMILY,
    );

    tctx.fillStyle = '#ffffff';
    drawCenteredText(
      tctx,
      'งานครูที่ปรึกษาและงานแนะแนว / งานวัดผล / งานการเงิน /',
      640,
      106,
      1190,
      '700',
      34,
      SIGN_FONT_FAMILY,
    );

    tctx.fillStyle = '#ffffff';
    drawCenteredText(
      tctx,
      'งานปกครอง / Fix it center / งานศูนย์ดิจิทัลและสื่อสารองค์กร',
      640,
      166,
      1190,
      '700',
      34,
      SIGN_FONT_FAMILY,
    );
  };
  drawTeptaroSign();
  const teptaroSign = finalizeColorTexture(tepCanvas, maxAnisotropy);
  textures.push(teptaroSign);

  // 5N. อาคารแผนกวิชาสัมพันธ์ Sign
  const relCanvas = document.createElement('canvas');
  relCanvas.width = 1152;
  relCanvas.height = 192;
  const rlctx = relCanvas.getContext('2d')!;
  const drawRelatedDeptSign = () => {
    const g = rlctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    rlctx.fillStyle = g;
    rlctx.fillRect(0, 0, 1152, 192);
    rlctx.strokeStyle = '#f59e0b';
    rlctx.lineWidth = 8;
    rlctx.strokeRect(8, 8, 1136, 176);

    rlctx.fillStyle = '#fde047';
    drawCenteredText(
      rlctx,
      'วิทยาลัยเทคนิคพัทลุง',
      576,
      40,
      1070,
      '700',
      28,
      SIGN_FONT_FAMILY,
    );

    rlctx.fillStyle = '#ffffff';
    drawCenteredText(
      rlctx,
      'แผนกวิชาสามัญ / งานพัสดุ /',
      576,
      94,
      1070,
      '700',
      42,
      SIGN_FONT_FAMILY,
    );

    rlctx.fillStyle = '#ffffff';
    drawCenteredText(
      rlctx,
      'งานมาตรฐานและการประกันคุณภาพการศึกษา',
      576,
      146,
      1070,
      '700',
      38,
      SIGN_FONT_FAMILY,
    );
  };
  drawRelatedDeptSign();
  const relatedDeptSign = finalizeColorTexture(relCanvas, maxAnisotropy);
  textures.push(relatedDeptSign);

  // 5N-2. อาคารแฟชั่น / พยาบาล / ทวิภาคี / เอกสาร Sign
  const fashCanvas = document.createElement('canvas');
  fashCanvas.width = 1152;
  fashCanvas.height = 192;
  const fashCtx = fashCanvas.getContext('2d')!;
  const drawFashionInfirmarySign = () => {
    const g = fashCtx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    fashCtx.fillStyle = g;
    fashCtx.fillRect(0, 0, 1152, 192);
    fashCtx.strokeStyle = '#f97316';
    fashCtx.lineWidth = 8;
    fashCtx.strokeRect(8, 8, 1136, 176);

    fashCtx.fillStyle = '#fde047';
    drawCenteredText(
      fashCtx,
      'วิทยาลัยเทคนิคพัทลุง',
      576,
      40,
      1070,
      '700',
      28,
      SIGN_FONT_FAMILY,
    );

    fashCtx.fillStyle = '#ffffff';
    drawCenteredText(
      fashCtx,
      'แผนกแฟชั่นและสิ่งทอ / งานพยาบาล /',
      576,
      94,
      1070,
      '700',
      40,
      SIGN_FONT_FAMILY,
    );

    fashCtx.fillStyle = '#ffffff';
    drawCenteredText(
      fashCtx,
      'งานทวิภาคี / งานเอกสาร',
      576,
      146,
      1070,
      '700',
      40,
      SIGN_FONT_FAMILY,
    );
  };
  drawFashionInfirmarySign();
  const fashionInfirmarySign = finalizeColorTexture(fashCanvas, maxAnisotropy);
  textures.push(fashionInfirmarySign);

  // 5N-3. อาคาร Smart Classroom / งานอาคารและสถานที่ Sign
  const smartCanvas = document.createElement('canvas');
  smartCanvas.width = 1024;
  smartCanvas.height = 192;
  const smartCtx = smartCanvas.getContext('2d')!;
  const drawSmartClassroomSign = () => {
    const g = smartCtx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(1, '#0f172a');
    smartCtx.fillStyle = g;
    smartCtx.fillRect(0, 0, 1024, 192);
    smartCtx.strokeStyle = '#f87171';
    smartCtx.lineWidth = 8;
    smartCtx.strokeRect(8, 8, 1008, 176);

    smartCtx.fillStyle = '#fde047';
    drawCenteredText(
      smartCtx,
      'วิทยาลัยเทคนิคพัทลุง',
      512,
      40,
      940,
      '700',
      28,
      SIGN_FONT_FAMILY,
    );

    smartCtx.fillStyle = '#ffffff';
    drawCenteredText(
      smartCtx,
      'งานอาคารและสถานที่ /',
      512,
      94,
      940,
      '700',
      40,
      SIGN_FONT_FAMILY,
    );

    smartCtx.fillStyle = '#ffffff';
    drawCenteredText(
      smartCtx,
      'ห้อง Smart Classroom',
      512,
      146,
      940,
      '700',
      40,
      SIGN_FONT_FAMILY,
    );
  };
  drawSmartClassroomSign();
  const smartClassroomSign = finalizeColorTexture(smartCanvas, maxAnisotropy);
  textures.push(smartClassroomSign);

  // 5N-4. อาคารช่างกล / ช่างเชื่อม / ช่างยนต์ (3 Roof Bay Signs)
  const workshopBayConfigs = [
    { title: 'แผนกช่างกลโรงงาน', border: '#38bdf8' },
    { title: 'แผนกช่างเชื่อมโลหะ', border: '#fbbf24' },
    { title: 'แผนกช่างยนต์ - ยานยนต์ไฟฟ้า', border: '#34d399' },
  ];
  const workshopBayDrawers: (() => void)[] = [];
  const workshopBaySigns = workshopBayConfigs.map((cfg) => {
    const wc = document.createElement('canvas');
    wc.width = 768;
    wc.height = 160;
    const wctx = wc.getContext('2d')!;
    const drawWorkshopSign = () => {
      const g = wctx.createLinearGradient(0, 0, 0, 160);
      g.addColorStop(0, '#1e293b');
      g.addColorStop(1, '#0f172a');
      wctx.fillStyle = g;
      wctx.fillRect(0, 0, 768, 160);
      wctx.strokeStyle = cfg.border;
      wctx.lineWidth = 8;
      wctx.strokeRect(8, 8, 752, 144);

      wctx.fillStyle = '#ffffff';
      drawCenteredText(
        wctx,
        cfg.title,
        384,
        66,
        700,
        '700',
        52,
        SIGN_FONT_FAMILY,
      );

      wctx.fillStyle = '#fde047';
      drawCenteredText(
        wctx,
        'วิทยาลัยเทคนิคพัทลุง',
        384,
        122,
        700,
        '600',
        24,
        SIGN_FONT_FAMILY,
      );
    };
    drawWorkshopSign();
    workshopBayDrawers.push(drawWorkshopSign);
    const wTex = finalizeColorTexture(wc, maxAnisotropy);
    textures.push(wTex);
    return wTex;
  });

  // 5N-5. Phra Witsanukam Stone Backdrop Wall Texture (ฐานพื้นหลังพระวิษณุกรรม: หินขัด + ตราวิทยาลัย + เลข ๖๐)
  const wbCanvas = document.createElement('canvas');
  wbCanvas.width = 512;
  wbCanvas.height = 640;
  const wbCtx = wbCanvas.getContext('2d')!;
  const drawWitsanuBackdrop = () => {
    // Stone terrazzo grey background
    const sg = wbCtx.createLinearGradient(0, 0, 0, 640);
    sg.addColorStop(0, '#cdd4dc');
    sg.addColorStop(1, '#aeb7c2');
    wbCtx.fillStyle = sg;
    wbCtx.fillRect(0, 0, 512, 640);

    // Subtle speckled granite grain
    for (let i = 0; i < 2400; i++) {
      const gx = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
      const gy = (Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1) * 640;
      wbCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(51,65,85,0.16)';
      wbCtx.fillRect(gx, gy, 2.5, 2.5);
    }

    // Upper-left: Circular College Crest Emblem (ตราวิทยาลัย)
    const cx = 148;
    const cy = 205;
    wbCtx.beginPath();
    wbCtx.arc(cx, cy, 62, 0, Math.PI * 2);
    wbCtx.fillStyle = '#fefce8';
    wbCtx.fill();
    wbCtx.lineWidth = 6;
    wbCtx.strokeStyle = '#dc2626';
    wbCtx.stroke();

    wbCtx.beginPath();
    wbCtx.arc(cx, cy, 46, 0, Math.PI * 2);
    wbCtx.fillStyle = '#f59e0b';
    wbCtx.fill();
    wbCtx.lineWidth = 3;
    wbCtx.strokeStyle = '#b45309';
    wbCtx.stroke();

    wbCtx.fillStyle = '#7c2d12';
    drawCenteredText(wbCtx, 'วท.พท.', cx, cy, 76, '700', 22, SIGN_FONT_FAMILY, 12);

    // Upper-right: Golden Thai '๖๐' crest with crimson border
    wbCtx.save();
    wbCtx.textAlign = 'center';
    wbCtx.textBaseline = 'middle';
    wbCtx.font = `700 108px ${SIGN_FONT_FAMILY}`;
    wbCtx.lineWidth = 10;
    wbCtx.strokeStyle = '#dc2626';
    wbCtx.strokeText('๖๐', 370, 205);
    wbCtx.fillStyle = '#facc15';
    wbCtx.fillText('๖๐', 370, 205);
    wbCtx.restore();
  };
  drawWitsanuBackdrop();
  const witsanuBackdrop = finalizeColorTexture(wbCanvas, maxAnisotropy);
  textures.push(witsanuBackdrop);

  // 5O. 6 Vendor Booth Signs (ซุ้มขายของ 6 ร้าน)
  const vendorStallConfigs = [
    { title: 'ร้านวราง ปังปิ้ง', bg: '#0284c7', border: '#bae6fd' },
    { title: 'ลูกชิ้นทอด · ของว่าง', bg: '#ea580c', border: '#fed7aa' },
    { title: 'อาหารตามสั่ง', bg: '#dc2626', border: '#fecaca' },
    { title: 'น้ำปั่น · ผลไม้สด', bg: '#059669', border: '#a7f3d0' },
    { title: 'ขนมหวาน · โตเกียว', bg: '#d97706', border: '#fde68a' },
    { title: 'ก๋วยเตี๋ยว · ข้าวกล่อง', bg: '#7c3aed', border: '#ddd6fe' },
  ];
  const vendorSignDrawers: (() => void)[] = [];
  const vendorSigns = vendorStallConfigs.map((cfg) => {
    const vc = document.createElement('canvas');
    vc.width = 512;
    vc.height = 128;
    const vctx = vc.getContext('2d')!;
    const drawVendorSign = () => {
      vctx.fillStyle = cfg.bg;
      vctx.fillRect(0, 0, 512, 128);
      vctx.strokeStyle = cfg.border;
      vctx.lineWidth = 8;
      vctx.strokeRect(8, 8, 496, 112);

      vctx.fillStyle = '#ffffff';
      drawCenteredText(
        vctx,
        cfg.title,
        256,
        68,
        452,
        '700',
        44,
        SIGN_FONT_FAMILY,
      );
    };
    drawVendorSign();
    vendorSignDrawers.push(drawVendorSign);
    const vTex = finalizeColorTexture(vc, maxAnisotropy);
    textures.push(vTex);
    return vTex;
  });

  // Redraw signboard textures once Google Fonts (including Thai unicode-range subset) finish loading
  if (typeof document !== 'undefined' && document.fonts) {
    const thaiSample =
      'วิทยาลัยเทคนิคพัทลุง ศูนย์บ่มเพาะ ห้องสมุดประชาชน โดมรวงผึ้ง อาคารราชพฤกษ์ ปาริชาติ สุพรรณิการ์ แผนกไฟฟ้ากำลัง เทคโนโลยีธุรกิจดิจิทัล การบัญชี โลจิสติกส์ ช่างก่อสร้างโยธา สถาปัตยกรรม คอมพิวเตอร์ อิเล็กทรอนิกส์ เมคคาทรอนิกส์ หุ่นยนต์ ร้านกาแฟ ปัญญานันทะ เทคนิคพื้นฐาน โรงอาหาร เทพทาโร สามัญ สัมพันธ์ ร้านวราง ปังปิ้ง ลูกชิ้นทอด ของว่าง อาหารตามสั่ง น้ำปั่น ผลไม้สด ขนมหวาน โตเกียว ก๋วยเตี๋ยว ข้าวกล่อง สหกรณ์วิทยาลัยเทคนิคพัทลุง งานประชาสัมพันธ์ ธนาคารโรงเรียน แผนกแฟชั่นและสิ่งทอ งานพยาบาล งานทวิภาคี งานเอกสาร งานครูที่ปรึกษาและงานแนะแนว งานวัดผล งานการเงิน งานปกครอง งานศูนย์ดิจิทัลและสื่อสารองค์กร งานพัสดุ งานมาตรฐานและการประกันคุณภาพการศึกษา งานอาคารและสถานที่ ห้อง แผนกช่างกลโรงงาน แผนกช่างเชื่อมโลหะ แผนกช่างยนต์ ยานยนต์ไฟฟ้า วท.พท. ๖๐';
    Promise.allSettled([
      document.fonts.load('700 48px "Prompt"', thaiSample),
      document.fonts.load('600 32px "Prompt"', thaiSample),
      document.fonts.load('700 48px "Prompt"', 'PHATTHALUNG A cup coffee CAFE Fix it center Smart Classroom'),
      document.fonts.load('600 32px "Prompt"', 'PHATTHALUNG Nora Vill'),
      document.fonts.ready,
    ]).then(() => {
      if (isDisposed) return;
      drawSchoolSign();
      schoolSign.needsUpdate = true;
      drawGateArchSign();
      gateArchSign.needsUpdate = true;
      drawCoopSign();
      coopSign.needsUpdate = true;
      drawPrSign();
      prSign.needsUpdate = true;
      drawSchoolBankSign();
      schoolBankSign.needsUpdate = true;
      drawGateBanner();
      gateBanner.needsUpdate = true;
      drawNorahSign();
      norahSign.needsUpdate = true;
      drawPublicLibrarySign();
      publicLibrarySign.needsUpdate = true;
      drawIncubationSign();
      incubationSign.needsUpdate = true;
      drawHoneycombDomeSign();
      honeycombDomeSign.needsUpdate = true;
      drawRatchaphruekSign();
      ratchaphruekSign.needsUpdate = true;
      drawParichatSign();
      parichatSign.needsUpdate = true;
      drawSuphannikarSign();
      suphannikarSign.needsUpdate = true;
      drawElectricalSign();
      electricalSign.needsUpdate = true;
      drawCivilArchitectureSign();
      civilArchitectureSign.needsUpdate = true;
      drawComputerElectronicsSign();
      computerElectronicsSign.needsUpdate = true;
      drawNoraCafeSign();
      noraCafeSign.needsUpdate = true;
      drawCanteenSign();
      canteenSign.needsUpdate = true;
      drawTeptaroSign();
      teptaroSign.needsUpdate = true;
      drawRelatedDeptSign();
      relatedDeptSign.needsUpdate = true;
      drawFashionInfirmarySign();
      fashionInfirmarySign.needsUpdate = true;
      drawSmartClassroomSign();
      smartClassroomSign.needsUpdate = true;
      drawWitsanuBackdrop();
      witsanuBackdrop.needsUpdate = true;
      workshopBayDrawers.forEach((fn, idx) => {
        fn();
        workshopBaySigns[idx].needsUpdate = true;
      });
      vendorSignDrawers.forEach((fn, idx) => {
        fn();
        vendorSigns[idx].needsUpdate = true;
      });
    });
  }

  // 6. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const rg = shctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  rg.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
  rg.addColorStop(0.6, 'rgba(15, 23, 42, 0.12)');
  rg.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shctx.fillStyle = rg;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.needsUpdate = true;
  textures.push(contactShadow);

  // 7. Subtle Asphalt Tile
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#5a6370';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const rx = Math.abs(Math.sin(i * 19.31) * 43758.5) % 1;
    const ry = Math.abs(Math.sin(i * 91.17) * 43758.5) % 1;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.05)';
    rctx.fillRect(rx * 256, ry * 256, 2, 2);
  }
  const asphaltTile = finalizeColorTexture(roadCanvas, maxAnisotropy, 12, 12);
  textures.push(asphaltTile);

  return {
    footballField,
    thaiFlag,
    schoolSign,
    gateArchSign,
    coopSign,
    prSign,
    schoolBankSign,
    gateBanner,
    norahSign,
    publicLibrarySign,
    incubationSign,
    honeycombDomeSign,
    ratchaphruekSign,
    parichatSign,
    suphannikarSign,
    electricalSign,
    civilArchitectureSign,
    computerElectronicsSign,
    noraCafeSign,
    canteenSign,
    teptaroSign,
    relatedDeptSign,
    fashionInfirmarySign,
    smartClassroomSign,
    workshopBaySigns,
    witsanuBackdrop,
    vendorSigns,
    contactShadow,
    asphaltTile,
    dispose: () => {
      isDisposed = true;
      textures.forEach((t) => t.dispose());
    },
  };
}
