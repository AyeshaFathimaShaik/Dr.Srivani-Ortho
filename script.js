
/* =========================================================================
   1. CLINIC & ASSET CONFIGURATION
   ========================================================================= */

const CLINIC_CONFIG = {
  doctorName: "Dr. Srivani",
  designation: "Orthodontist",
  location: "Nizamabad, Telangana, India",
  whatsappNumber: "91-xxxxxxxxx",
  phoneDisplay: "+91 xxxxxxxxxx",
  email: "xyz@gmail.com",
  address: "Nizamabad, Telangana",
  defaultGreeting:
    "Hello Dr. Srivani's clinic, I would like to book an orthodontic consultation."
};

const SPATIAL_ASSETS = {
  tooth_cutout: "./assets/tooth_cutout.webp",
  chair_scene: "./assets/chair_scene.webp",
  hero_braces_girl: "./assets/hero_braces_girl.webp",
  braces: "./assets/braces.webp",
  ceramic: "./assets/ceramic.webp",
  aligners: "./assets/aligners.webp",
  case1_before: "./assets/case1_before.webp",
  case1_after: "./assets/case1_after.webp",
  case2_before: "./assets/case2_before.webp",
  case2_after: "./assets/case2_after.webp"
};

const SPATIAL_DEPTHS = {
  tooth_cutout: "./assets/depth/tooth_cutout_depth.webp"
};


/* =========================================================================
   2. ASSET INITIALIZATION & CLINIC DETAILS
   ========================================================================= */

document.querySelectorAll("img[data-asset]").forEach((img) => {
  const key = img.getAttribute("data-asset");

  if (SPATIAL_ASSETS[key]) {
    img.src = SPATIAL_ASSETS[key];
  }
});

const phoneEl = document.getElementById("cfg-phone");
const addressEl = document.getElementById("cfg-address");
const emailEl = document.getElementById("cfg-email");

if (phoneEl) {
  phoneEl.textContent = CLINIC_CONFIG.whatsappNumber
    ? "+" + CLINIC_CONFIG.whatsappNumber
    : CLINIC_CONFIG.phoneDisplay;
}

if (addressEl) {
  addressEl.textContent = CLINIC_CONFIG.address;
}

if (emailEl) {
  emailEl.textContent = CLINIC_CONFIG.email;
}


function lerp(a, b, t) {
  return a + (b - a) * t;
}


function sampleKeys(keys, p) {
  let a = keys[0];
  let b = keys[keys.length - 1];

  for (let i = 0; i < keys.length - 1; i++) {
    if (p >= keys[i].p && p <= keys[i + 1].p) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }

  const span = Math.max(b.p - a.p, 0.0001);
  const u = Math.min(Math.max((p - a.p) / span, 0), 1);
  const s = u * u * (3 - 2 * u);

  const out = {};

  for (const k in a) {
    if (k !== "p") {
      out[k] = lerp(a[k], b[k], s);
    }
  }

  return out;
}


/* =========================================================================
   3. WHOLE-PAGE 3D SPATIAL MULTI-TOOTH ORBITAL SYSTEM
   7 FLOATING TEETH + DUAL ORBITAL RINGS
   ========================================================================= */

const TOOTH_VERT = `
  uniform sampler2D uDepthMap;
  uniform float uDepth;

  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vNormalDir;

  void main() {
    vUv = uv;

    float d = texture2D(uDepthMap, uv).r;
    vDepth = d;

    vec3 pos = position;
    pos.z += (d - 0.35) * uDepth;

    float dx = texture2D(uDepthMap, uv + vec2(0.016, 0.0)).r - d;
    float dy = texture2D(uDepthMap, uv + vec2(0.0, 0.016)).r - d;

    vNormalDir = normalize(vec3(-dx * 2.8, -dy * 2.8, 1.0));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;


const TOOTH_FRAG = `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform vec2 uPointer;

  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vNormalDir;

  void main() {
    vec4 tex = texture2D(uTexture, vUv);

    if (tex.a < 0.08) discard;

    vec3 lightDir = normalize(
      vec3(uPointer.x * 1.4 + 0.3, -uPointer.y * 1.1 + 0.35, 1.3)
    );

    float spec = pow(max(dot(vNormalDir, lightDir), 0.0), 12.0) * vDepth;

    vec3 rim = vec3(0.68, 0.80, 1.0) * spec * 0.24;

    gl_FragColor = vec4(tex.rgb + rim, tex.a * uOpacity);
  }
`;


function initMultiToothOrbital() {

  const layer = document.getElementById("spatial-drift-layer");
  const canvas = document.getElementById("orbital-canvas");

  if (!layer || !canvas) return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let usingFallback = false;

  let px = 0;
  let py = 0;
  let spx = 0;
  let spy = 0;


  /* FALLBACK */

  function enableFallback() {

    usingFallback = true;

    layer.classList.add("use-fallback");

    const fb1 = document.getElementById("orbital-fallback-1");

    if (fb1) {
      fb1.style.left = "36%";
      fb1.style.top = "14%";
      fb1.style.opacity = "0.34";
    }
  }


  /* POINTER MOVEMENT */

  window.addEventListener("pointermove", (e) => {

    if (e.pointerType === "touch") return;

    px = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;

    py = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;

  }, { passive: true });


  /* THREE.JS CHECK */

  const isRelFile =
    window.location.protocol === "file:" &&
    !SPATIAL_ASSETS.tooth_cutout.startsWith("data:");

  if (typeof window.THREE === "undefined" || isRelFile) {
    enableFallback();
    return;
  }


  /* RENDERER */

  let renderer;

  try {

    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });

    renderer.outputColorSpace = THREE.SRGBColorSpace;

  } catch (e) {

    enableFallback();
    return;
  }


  /* SCENE & CAMERA */

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    40,
    16 / 9,
    0.1,
    60
  );

  camera.position.set(0, 0, 11.5);


  /* TEXTURES */

  const loader = new THREE.TextureLoader();

  loader.setCrossOrigin("anonymous");

  const tex = loader.load(
    SPATIAL_ASSETS.tooth_cutout,
    () => {},
    undefined,
    enableFallback
  );

  tex.colorSpace = THREE.SRGBColorSpace;

  const dTex = loader.load(
    SPATIAL_DEPTHS.tooth_cutout
  );


  /* CREATE INDIVIDUAL 3D TOOTH WITH ORBITAL RING */

  function makeToothOrbital(
    scaleBase,
    ringColor,
    dotColor,
    ringTilt
  ) {

    const rig = new THREE.Group();

    const geo = new THREE.PlaneGeometry(
      1.75,
      2.38,
      36,
      48
    );

    const mat = new THREE.ShaderMaterial({

      vertexShader: TOOTH_VERT,
      fragmentShader: TOOTH_FRAG,

      transparent: true,
      depthWrite: true,
      alphaTest: 0.18,

      uniforms: {

        uTexture: { value: tex },

        uDepthMap: { value: dTex },

        uDepth: { value: 0.72 },

        uOpacity: { value: 0.55 },

        uPointer: {
          value: new THREE.Vector2(0, 0)
        }

      }

    });

    const mesh = new THREE.Mesh(geo, mat);

    mesh.renderOrder = 2;

    rig.add(mesh);


    /* ORBITAL RINGS */

    const ringGroup = new THREE.Group();

    ringGroup.rotation.set(
      ringTilt[0],
      ringTilt[1],
      ringTilt[2]
    );

    const ringMat = new THREE.MeshBasicMaterial({

      color: ringColor,

      transparent: true,

      opacity: 0.52,

      depthTest: true,

      depthWrite: false

    });

    const ring = new THREE.Mesh(

      new THREE.TorusGeometry(
        1.62,
        0.011,
        8,
        96
      ),

      ringMat

    );

    ringGroup.add(ring);


    /* ORBITAL LIGHT DOT */

    const dotMat = new THREE.MeshBasicMaterial({

      color: dotColor,

      transparent: true,

      opacity: 0.92,

      depthTest: true

    });

    const dot = new THREE.Mesh(

      new THREE.SphereGeometry(
        0.052,
        12,
        12
      ),

      dotMat

    );

    ringGroup.add(dot);

    rig.add(ringGroup);

    scene.add(rig);


    return {
      rig,
      mat,
      ringGroup,
      ringMat,
      dotMat,
      dot,
      scaleBase
    };

  }


  /* =========================================================================
     7 FLOATING TEETH
     Different sizes, colours and orbital orientations
     ========================================================================= */

  const teeth = [

    // 01 - Primary large tooth
    makeToothOrbital(
      0.78,
      0xB5A7FF,
      0x8CE9F5,
      [Math.PI * 0.36, -0.20, 0.24]
    ),

    // 02 - Medium cyan tooth
    makeToothOrbital(
      0.52,
      0x8CE9F5,
      0xB5A7FF,
      [Math.PI * 0.42, 0.26, -0.35]
    ),

    // 03 - Small lavender tooth
    makeToothOrbital(
      0.46,
      0xB5A7FF,
      0x8CE9F5,
      [Math.PI * 0.32, -0.32, 0.48]
    ),

    // 04 - Medium floating tooth
    makeToothOrbital(
      0.38,
      0x8CE9F5,
      0xB5A7FF,
      [Math.PI * 0.40, 0.18, 0.30]
    ),

    // 05 - Small floating tooth
    makeToothOrbital(
      0.34,
      0xB5A7FF,
      0x8CE9F5,
      [Math.PI * 0.30, -0.25, -0.40]
    ),

    // 06 - Medium floating tooth
    makeToothOrbital(
      0.42,
      0x8CE9F5,
      0xB5A7FF,
      [Math.PI * 0.38, 0.32, 0.20]
    ),

    // 07 - Small distant tooth
    makeToothOrbital(
      0.30,
      0xB5A7FF,
      0x8CE9F5,
      [Math.PI * 0.35, -0.18, 0.42]
    )

  ];


  /* =========================================================================
     PARTICLE BACKGROUND
     ========================================================================= */

  const pCount = window.innerWidth < 780 ? 28 : 60;

  const pPos = new Float32Array(pCount * 3);

  for (let i = 0; i < pCount; i++) {

    pPos[i * 3] = (Math.random() - 0.5) * 19;

    pPos[i * 3 + 1] = (Math.random() - 0.5) * 12;

    pPos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 2;

  }

  const pGeo = new THREE.BufferGeometry();

  pGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(pPos, 3)
  );

  const pts = new THREE.Points(

    pGeo,

    new THREE.PointsMaterial({

      color: 0x8CE9F5,

      size: 0.036,

      transparent: true,

      opacity: 0.30

    })

  );

  scene.add(pts);


  /* =========================================================================
     RESPONSIVE RESIZE
     ========================================================================= */

  function resize() {

    const w = window.innerWidth;

    const h = window.innerHeight;

    if (!w || !h) return;

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(w, h, false);

    camera.aspect = w / h;

    camera.updateProjectionMatrix();

  }

  resize();

  window.addEventListener("resize", resize);


  /* =========================================================================
     SCROLL PROGRESS
     ========================================================================= */

  let targetP = 0;

  let curP = 0;

  function onScroll() {

    const maxS = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );

    targetP = Math.min(
      Math.max(window.scrollY / maxS, 0),
      1
    );

  }

  window.addEventListener(
    "scroll",
    onScroll,
    { passive: true }
  );

  onScroll();

  curP = targetP;


  /* =========================================================================
     7 INDIVIDUAL TOOTH MOVEMENT PATHS
     ========================================================================= */

  const PATHS = [

    // TOOTH 01
    [
      { p: 0.0, x: -3.2, y: 2.0, z: -1.5, op: 0.42 },
      { p: 0.35, x: 4.5, y: 0.8, z: -2.0, op: 0.36 },
      { p: 0.7, x: -4.0, y: -0.6, z: -2.2, op: 0.34 },
      { p: 1.0, x: 3.6, y: 0.4, z: -1.8, op: 0.36 }
    ],

    // TOOTH 02
    [
      { p: 0.0, x: 0.6, y: -2.0, z: -2.2, op: 0.34 },
      { p: 0.4, x: -4.4, y: 1.4, z: -2.2, op: 0.30 },
      { p: 0.8, x: 4.2, y: -1.5, z: -2.4, op: 0.28 },
      { p: 1.0, x: -3.0, y: 1.8, z: -2.2, op: 0.30 }
    ],

    // TOOTH 03
    [
      { p: 0.0, x: -5.0, y: -1.4, z: -2.6, op: 0.28 },
      { p: 0.5, x: 0.2, y: 2.4, z: -2.8, op: 0.26 },
      { p: 1.0, x: 4.8, y: -1.8, z: -2.6, op: 0.28 }
    ],

    // TOOTH 04
    [
      { p: 0.0, x: 4.8, y: 2.2, z: -2.8, op: 0.24 },
      { p: 0.5, x: -3.5, y: 0.4, z: -2.5, op: 0.22 },
      { p: 1.0, x: 2.0, y: -2.0, z: -2.8, op: 0.25 }
    ],

    // TOOTH 05
    [
      { p: 0.0, x: -4.5, y: 1.5, z: -3.0, op: 0.22 },
      { p: 0.5, x: 3.0, y: -2.0, z: -2.8, op: 0.20 },
      { p: 1.0, x: -2.0, y: 2.0, z: -3.0, op: 0.23 }
    ],

    // TOOTH 06
    [
      { p: 0.0, x: 3.5, y: -2.2, z: -2.6, op: 0.25 },
      { p: 0.5, x: -4.0, y: 1.8, z: -2.8, op: 0.23 },
      { p: 1.0, x: 4.0, y: 0.0, z: -2.6, op: 0.25 }
    ],

    // TOOTH 07
    [
      { p: 0.0, x: -1.0, y: 2.5, z: -3.2, op: 0.20 },
      { p: 0.5, x: 4.5, y: -1.0, z: -3.0, op: 0.18 },
      { p: 1.0, x: -4.5, y: -1.5, z: -3.2, op: 0.20 }
    ]

  ];


  /* =========================================================================
     ANIMATION LOOP
     ========================================================================= */

  const clock = new THREE.Clock();

  let rafId = 0;

  function loop() {

    if (usingFallback) {
      rafId = 0;
      return;
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(loop);
    }

    const t = prefersReduced
      ? 0
      : clock.getElapsedTime();

    curP += (targetP - curP) * 0.075;

    spx += (px - spx) * 0.06;

    spy += (py - spy) * 0.06;


    /* RESPONSIVE SCALE */

    const mobileScale = window.innerWidth < 960
      ? 0.68
      : 1.0;

    const mobOp = window.innerWidth < 960
      ? 0.75
      : 1.0;


    /* UPDATE ALL 7 TEETH */

    teeth.forEach((item, idx) => {

      const pose = sampleKeys(PATHS[idx], curP);

      const phase = idx * 2.1;


      /* FLOATING POSITION */

      item.rig.position.set(

        pose.x +
        Math.sin(t * 0.45 + phase) * 0.48 -
        spx * (0.25 + idx * 0.08),

        pose.y +
        Math.cos(t * 0.55 + phase) * 0.36 +
        spy * (0.18 + idx * 0.06),

        pose.z

      );


      /* DIFFERENT TOOTH SIZES */

      item.rig.scale.setScalar(
        item.scaleBase * mobileScale
      );


      /* 3D ROTATION */

      item.rig.rotation.y =
        Math.sin(t * 0.4 + phase) * 0.26 +
        curP * Math.PI * (0.5 + idx * 0.25);

      item.rig.rotation.x =
        Math.cos(t * 0.35 + phase) * 0.10;


      /* ORBITAL DOT MOVEMENT */

      const angle =
        t * (0.82 - idx * 0.14) + phase;

      item.dot.position.set(

        Math.cos(angle) * 1.62,

        Math.sin(angle) * 1.62,

        0

      );


      /* RING ROTATION */

      item.ringGroup.rotation.z +=
        0.0022 * (idx % 2 === 0 ? 1 : -1);


      /* DYNAMIC OPACITY */

      item.mat.uniforms.uOpacity.value =
        pose.op * mobOp;

      item.mat.uniforms.uPointer.value.set(
        spx,
        spy
      );

      item.ringMat.opacity =
        pose.op * 0.92 * mobOp;

      item.dotMat.opacity =
        Math.min(1, pose.op * 1.6);

    });


    /* PARTICLE ROTATION */

    pts.rotation.y = t * 0.016 + spx * 0.04;


    /* RENDER */

    renderer.render(scene, camera);

  }


  loop();


  /* CLEANUP */

  window.addEventListener("beforeunload", () => {

    if (rafId) {
      cancelAnimationFrame(rafId);
    }

    teeth.forEach((item) => {

      item.mat.dispose();

      item.rig.children.forEach((child) => {

        if (child.geometry) {
          child.geometry.dispose();
        }

        if (child.material && child.material !== item.mat) {
          child.material.dispose();
        }

      });

      item.ringMat.dispose();

      item.dotMat.dispose();

    });

    tex.dispose();

    dTex.dispose();

    pts.geometry.dispose();

    pts.material.dispose();

    renderer.dispose();

  });

}


/* =========================================================================
   4. CONTINUOUS SCROLL-LINKED FLOAT PARALLAX
   ========================================================================= */

function initScrollParallax() {

  const items = Array.from(
    document.querySelectorAll("[data-parallax-media]")
  );

  const reveals = Array.from(
    document.querySelectorAll(".reveal-item")
  );


  const revObs = new IntersectionObserver((entries) => {

    entries.forEach((entry) => {

      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }

    });

  }, {

    threshold: 0.12,

    rootMargin: "0px 0px -40px 0px"

  });


  reveals.forEach((el) => revObs.observe(el));


  let ticking = false;

  function update() {

    const vh = window.innerHeight || 1;

    const mobile = window.innerWidth < 960;

    items.forEach((el) => {

      const r = el.getBoundingClientRect();

      if (r.bottom < -120 || r.top > vh + 120) return;

      const centerNorm =
        (r.top + r.height * 0.5 - vh * 0.5) / vh;

      const dir = parseFloat(
        el.getAttribute("data-tilt-dir") || "1"
      );

      const ty = centerNorm * (mobile ? 18 : 34);

      const ry = mobile
        ? 0
        : centerNorm * dir * 7.5;

      const rx = mobile
        ? 0
        : -centerNorm * 4.5;

      el.style.transform =
        `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

    });

    ticking = false;

  }


  window.addEventListener("scroll", () => {

    if (!ticking) {

      requestAnimationFrame(update);

      ticking = true;

    }

  }, { passive: true });


  update();

}


/* =========================================================================
   5. NAVIGATION, MOBILE MENU & ACTIVE SECTION
   ========================================================================= */

const menuToggle = document.getElementById("menu-toggle");

const mobileDrawer = document.getElementById("mobile-drawer");


function closeMobileMenu() {

  if (!menuToggle || !mobileDrawer) return;

  menuToggle.classList.remove("open");

  menuToggle.setAttribute("aria-expanded", "false");

  mobileDrawer.classList.remove("open");

  mobileDrawer.setAttribute("aria-hidden", "true");

}


if (menuToggle && mobileDrawer) {

  menuToggle.addEventListener("click", () => {

    const open = !mobileDrawer.classList.contains("open");

    menuToggle.classList.toggle("open", open);

    menuToggle.setAttribute(
      "aria-expanded",
      String(open)
    );

    mobileDrawer.classList.toggle("open", open);

    mobileDrawer.setAttribute(
      "aria-hidden",
      String(!open)
    );

  });

}


/* SMOOTH SCROLL */

document.querySelectorAll('a[href^="#"]').forEach((a) => {

  a.addEventListener("click", (e) => {

    const href = a.getAttribute("href");

    if (!href || href === "#") return;

    const target = document.querySelector(href);

    if (!target) return;

    e.preventDefault();

    closeMobileMenu();

    target.scrollIntoView({

      behavior: "smooth",

      block: "start"

    });

  });

});


/* ACTIVE NAVIGATION */

const navIds = [
  "home",
  "treatments",
  "testimonials",
  "about",
  "faq",
  "contact"
];


const navObs = new IntersectionObserver((entries) => {

  entries.forEach((entry) => {

    if (!entry.isIntersecting) return;

    const id = entry.target.id;

    document.querySelectorAll(".nav-links a").forEach((a) => {

      a.classList.toggle(
        "active",
        a.getAttribute("href") === "#" + id
      );

    });

  });

}, {

  rootMargin: "-30% 0px -55% 0px"

});


navIds.forEach((id) => {

  const el = document.getElementById(id);

  if (el) {
    navObs.observe(el);
  }

});


/* =========================================================================
   6. FAQ ACCORDION
   ========================================================================= */

document.querySelectorAll(
  "#faq-list .faq-trigger"
).forEach((btn) => {

  btn.addEventListener("click", () => {

    const item = btn.closest(".faq-item");

    const willOpen = !item.classList.contains("open");

    document.querySelectorAll(
      "#faq-list .faq-item"
    ).forEach((other) => {

      other.classList.remove("open");

      other.querySelector(
        ".faq-trigger"
      ).setAttribute("aria-expanded", "false");

    });


    if (willOpen) {

      item.classList.add("open");

      btn.setAttribute("aria-expanded", "true");

    }

  });

});


/* =========================================================================
   7. WHATSAPP CONSULTATION MODAL
   ========================================================================= */

function openModal(id) {

  const m = document.getElementById(id);

  if (m) {

    m.classList.add("open");

    document.body.style.overflow = "hidden";

  }

}


function closeModal(id) {

  const m = document.getElementById(id);

  if (m) {

    m.classList.remove("open");

    if (!document.querySelector(".modal-backdrop.open")) {

      document.body.style.overflow = "";

    }

  }

}


/* CLOSE BUTTONS */

document.querySelectorAll(
  "[data-close-modal]"
).forEach((b) => {

  b.addEventListener("click", () => {

    closeModal(
      b.getAttribute("data-close-modal")
    );

  });

});


/* CLICK OUTSIDE MODAL */

document.querySelectorAll(
  ".modal-backdrop"
).forEach((bd) => {

  bd.addEventListener("click", (e) => {

    if (e.target === bd) {
      closeModal(bd.id);
    }

  });

});


/* ESCAPE KEY */

window.addEventListener("keydown", (e) => {

  if (e.key === "Escape") {

    document.querySelectorAll(
      ".modal-backdrop.open"
    ).forEach((m) => {

      closeModal(m.id);

    });

  }

});


/* BUILD WHATSAPP MESSAGE */

function buildWaText() {

  const name = document.getElementById("wa-name").value.trim();

  const interest = document.getElementById("wa-interest").value;

  const notes = document.getElementById("wa-notes").value.trim();

  return [

    CLINIC_CONFIG.defaultGreeting,

    name ? `Name: ${name}` : null,

    `Treatment: ${interest}`,

    notes ? `Notes: ${notes}` : null,

    `Location: ${CLINIC_CONFIG.location}`

  ].filter(Boolean).join("\n");

}


/* OPEN WHATSAPP MODAL */

function openWhatsAppModal() {

  const sub = document.getElementById("wa-subtitle");

  const btn = document.getElementById("wa-submit-btn");

  document.getElementById("wa-feedback").textContent = "";

  sub.textContent =
    "Share your details below to book your consultation.";

  btn.textContent = "Book Consultation";

  openModal("wa-modal");

}


const whatsappCta = document.getElementById("whatsapp-cta");

const mobileWaFab = document.getElementById("mobile-wa-fab");


if (whatsappCta) {

  whatsappCta.addEventListener(
    "click",
    openWhatsAppModal
  );

}

if (mobileWaFab) {

  mobileWaFab.addEventListener(
    "click",
    openWhatsAppModal
  );

}


/* WHATSAPP FORM SUBMISSION */

document.getElementById("wa-form").addEventListener("submit", (e) => {

  e.preventDefault();

  const msg = buildWaText();

  const clean = CLINIC_CONFIG.whatsappNumber.replace(/\D/g, "");

  if (clean) {

    window.open(

      `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`,

      "_blank",

      "noopener"

    );

  } else {

    const fb = document.getElementById("wa-feedback");

    fb.textContent =
      "Thank you! Your consultation request has been submitted.";

  }

});


/* =========================================================================
   8. TESTIMONIAL 3D TILT EFFECT
   ========================================================================= */

function initTestimonials3D() {

  if (
    window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches
  ) {

    document.querySelectorAll(
      "[data-tilt-card]"
    ).forEach((card) => {

      card.addEventListener("pointermove", (e) => {

        const r = card.getBoundingClientRect();

        const x = (e.clientX - r.left) / r.width - 0.5;

        const y = (e.clientY - r.top) / r.height - 0.5;

        card.style.transform =
          `rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-5px)`;

      });


      card.addEventListener("pointerleave", () => {

        card.style.transform = "";

      });

    });

  }

}


/* =========================================================================
   9. HERO 3D IMAGE CAROUSEL
   ========================================================================= */

function initHero3DCarousel() {

  const slides = Array.from(

    document.querySelectorAll(
      "#hero-3d-carousel .hero-slide"
    )

  );

  if (slides.length < 2) return;

  let idx = 0;

  setInterval(() => {

    slides[idx].classList.remove("is-active");

    idx = (idx + 1) % slides.length;

    slides[idx].classList.add("is-active");

  }, 4500);

}


/* =========================================================================
   10. INITIALIZE ALL WEBSITE ANIMATIONS
   ========================================================================= */

window.addEventListener("load", () => {

  initMultiToothOrbital();

  initScrollParallax();

  initTestimonials3D();

  initHero3DCarousel();

});


/* =========================================================================
   11. DYNAMIC COPYRIGHT YEAR
   ========================================================================= */

const yrEl = document.getElementById("copyright-year");

if (yrEl) {

  yrEl.textContent = new Date().getFullYear();

}

/* =====================================================
   CONTINUOUS HERO TYPEWRITER ANIMATIONS
===================================================== */

function initialiseHeroTypewriter() {

    const lineOne = document.getElementById("typing-line-one");
    const lineTwo = document.getElementById("typing-line-two");
    const tagline = document.getElementById("typing-tagline");

    if (!lineOne || !lineTwo || !tagline) return;

    const textOne = "Your Smile";
    const textTwo = "Your Signature.";
    const taglineText = "Every Smile Deserves Its Moment.";

    const typingSpeed = 110;
    const deletingSpeed = 65;

    const pauseAfterTyping = 1800;
    const pauseBeforeTyping = 500;

    let indexOne = 0;
    let indexTwo = 0;
    let taglineIndex = 0;

    let deleting = false;

    // Main heading animation
    function animateHeading() {

        if (!deleting) {

            if (indexOne < textOne.length) {

                indexOne++;
                lineOne.textContent = textOne.slice(0, indexOne);

            } else if (indexTwo < textTwo.length) {

                indexTwo++;
                lineTwo.textContent = textTwo.slice(0, indexTwo);

            } else {

                deleting = true;
                setTimeout(animateHeading, pauseAfterTyping);
                return;
            }

            setTimeout(animateHeading, typingSpeed);

        } else {

            if (indexTwo > 0) {

                indexTwo--;
                lineTwo.textContent = textTwo.slice(0, indexTwo);

            } else if (indexOne > 0) {

                indexOne--;
                lineOne.textContent = textOne.slice(0, indexOne);

            } else {

                deleting = false;
                setTimeout(animateHeading, pauseBeforeTyping);
                return;
            }

            setTimeout(animateHeading, deletingSpeed);
        }
    }

    // Tagline animation
    function animateTagline() {

        if (taglineIndex < taglineText.length) {

            taglineIndex++;

            tagline.textContent = taglineText.slice(0, taglineIndex);

            setTimeout(animateTagline, 85);

        } else {

            // Shine after the complete tagline appears
            tagline.classList.remove("shine-active");

            // Restart the shine animation
            void tagline.offsetWidth;

            tagline.classList.add("shine-active");

            setTimeout(() => {

                tagline.classList.remove("shine-active");

                // Pause, clear and type again
                setTimeout(() => {

                    tagline.textContent = "";
                    taglineIndex = 0;

                    setTimeout(animateTagline, 500);

                }, 2200);

            }, 2200);
        }
    }

    // Start both animations independently
    animateHeading();
    animateTagline();
}


/* =====================================================
   INITIALISE
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    initialiseHeroTypewriter();

});
