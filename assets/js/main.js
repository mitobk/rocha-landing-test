/* doctorrocha.com · interacciones
   Sin dependencias. Todo el movimiento se desactiva con prefers-reduced-motion. */
(function () {
  "use strict";

  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = reduceQuery.matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Aviso de cookies: la elección se guarda en este navegador.
     Los scripts opcionales (analítica, píxeles) se añaden como
     <script type="text/plain" data-cookies-categoria="analitica"> y solo se activan si se aceptan. */
  var CLAVE_COOKIES = "rocha-cookies";
  var aviso = document.querySelector("[data-cookies-aviso]");
  function leerCookies() { try { return localStorage.getItem(CLAVE_COOKIES); } catch (e) { return null; } }
  function guardarCookies(valor) { try { localStorage.setItem(CLAVE_COOKIES, valor); } catch (e) {} }
  function activarOpcionales() {
    document.querySelectorAll('script[type="text/plain"][data-cookies-categoria]').forEach(function (viejo) {
      var nuevo = document.createElement("script");
      if (viejo.getAttribute("src")) nuevo.src = viejo.getAttribute("src");
      else nuevo.textContent = viejo.textContent;
      viejo.parentNode.replaceChild(nuevo, viejo);
    });
  }
  var eleccion = leerCookies();
  if (eleccion === "aceptadas") activarOpcionales();
  else if (!eleccion && aviso) aviso.hidden = false;
  document.addEventListener("click", function (e) {
    var boton = e.target.closest("[data-cookies]");
    if (boton) {
      var valor = boton.getAttribute("data-cookies");
      guardarCookies(valor);
      if (aviso) aviso.hidden = true;
      if (valor === "aceptadas") activarOpcionales();
      return;
    }
    if (e.target.closest("[data-cookies-cambiar]")) {
      try { localStorage.removeItem(CLAVE_COOKIES); } catch (err) {}
      if (aviso) {
        aviso.hidden = false;
        var primero = aviso.querySelector("button");
        if (primero) primero.focus();
      }
    }
  });

  /* Navegación móvil (BUG-01) */
  var nav = document.querySelector("[data-nav]");
  var toggle = nav ? nav.querySelector(".nav__toggle") : null;
  function cerrarMenu(devolverFoco) {
    if (!nav || !toggle || !nav.classList.contains("is-abierta")) return;
    nav.classList.remove("is-abierta");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Menú";
    document.body.style.overflow = "";
    if (devolverFoco) toggle.focus();
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var abierta = nav.classList.toggle("is-abierta");
      toggle.setAttribute("aria-expanded", abierta ? "true" : "false");
      toggle.textContent = abierta ? "Cerrar" : "Menú";
      document.body.style.overflow = abierta ? "hidden" : "";
    });
    nav.querySelectorAll(".nav__links a").forEach(function (a) {
      a.addEventListener("click", function () { cerrarMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") cerrarMenu(true);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) cerrarMenu(false);
    });
  }

  /* Indicador de sección activa en la navegación (UX-03) */
  if (nav && "IntersectionObserver" in window) {
    var navEnlaces = Array.prototype.slice.call(nav.querySelectorAll('.nav__links a[href^="#"]'));
    var seccionesObservadas = [];
    navEnlaces.forEach(function (enlace) {
      var id = enlace.getAttribute("href").slice(1);
      var sec = id ? document.getElementById(id) : null;
      if (sec) seccionesObservadas.push({ sec: sec, enlace: enlace });
    });
    if (seccionesObservadas.length) {
      var navObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          seccionesObservadas.forEach(function (item) {
            if (item.sec === entry.target) item.enlace.setAttribute("aria-current", "location");
            else item.enlace.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });
      seccionesObservadas.forEach(function (item) { navObserver.observe(item.sec); });
    }
  }

  /* Indicador del carrusel del hero en móvil (UX-04) */
  var heroFotos = document.querySelector("[data-hero-fotos]");
  if (heroFotos) {
    var heroSlides = Array.prototype.slice.call(heroFotos.querySelectorAll(".hero__foto"));
    var heroDots = Array.prototype.slice.call(document.querySelectorAll("[data-hero-dot]"));
    var heroContador = document.querySelector("[data-hero-contador]");
    var actualizarHeroPaginacion = function (indice) {
      heroDots.forEach(function (dot, i) {
        if (i === indice) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (heroContador) heroContador.textContent = (indice + 1) + " / " + heroSlides.length;
    };
    heroDots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        var slide = heroSlides[i];
        if (!slide) return;
        heroFotos.scrollTo({
          left: slide.offsetLeft - (heroFotos.clientWidth - slide.clientWidth) / 2,
          behavior: reduce ? "auto" : "smooth"
        });
        actualizarHeroPaginacion(i);
      });
    });
    var heroScrollTimer = null;
    heroFotos.addEventListener("scroll", function () {
      if (heroScrollTimer) return;
      heroScrollTimer = requestAnimationFrame(function () {
        heroScrollTimer = null;
        var centro = heroFotos.scrollLeft + heroFotos.clientWidth / 2;
        var activo = 0;
        var menorDist = Infinity;
        heroSlides.forEach(function (slide, i) {
          var dist = Math.abs((slide.offsetLeft + slide.clientWidth / 2) - centro);
          if (dist < menorDist) { menorDist = dist; activo = i; }
        });
        actualizarHeroPaginacion(activo);
      });
    }, { passive: true });
  }

  /* Bucle de scroll */
  var cinta = document.querySelector("[data-cinta]");
  var cintaAnim = cinta && cinta.getAnimations ? cinta.getAnimations()[0] || null : null;
  var capas = document.querySelector("[data-capas]");
  var paralajes = Array.prototype.slice.call(document.querySelectorAll("[data-speed]"));
  var ultimoY = window.scrollY;
  var velocidad = 0;
  var ultimoSentido = 1;
  var pendiente = false;

  function limpiarParalajes() {
    paralajes.forEach(function (el) {
      if (el.style.transform) el.style.transform = "";
    });
  }

  function capasActivas() {
    return capas && !reduce && window.innerWidth > 960 && window.innerWidth > window.innerHeight;
  }

  /* Selección manual de capas en UNDETECTABLE™ sincronizada con scroll (UX-06, LAY-08) */
  if (capas) {
    var activarCapa = function (item, sincronizarScroll) {
      var num = item.getAttribute("data-capa");
      if (!num) return;
      var progreso = num === "1" ? 0.15 : num === "2" ? 0.50 : 0.90;
      capas.dataset.activa = num;
      capas.style.setProperty("--p", progreso.toFixed(2));
      if (sincronizarScroll && capasActivas()) {
        var r = capas.getBoundingClientRect();
        var topAbsoluto = window.scrollY + r.top;
        var recorrido = r.height - window.innerHeight;
        if (recorrido > 0) {
          window.scrollTo({
            top: Math.round(topAbsoluto + progreso * recorrido),
            behavior: reduce ? "auto" : "smooth"
          });
        }
      }
    };
    capas.querySelectorAll(".capas__item").forEach(function (item) {
      item.addEventListener("click", function () { activarCapa(item, true); });
      item.addEventListener("focus", function () { activarCapa(item, false); });
      item.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activarCapa(item, true);
        }
      });
    });
  }

  function actualizar() {
    pendiente = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    var delta = y - ultimoY;
    ultimoY = y;

    if (nav && !nav.hasAttribute("data-nav-fija")) {
      nav.classList.toggle("is-solida", y > 40);
    }

    if (reduce) {
      limpiarParalajes();
      return;
    }

    // La cinta de fotos acelera y cambia de sentido con el scroll (BUG-10)
    velocidad += (delta - velocidad) * 0.2;
    if (!cintaAnim && cinta && cinta.getAnimations) {
      cintaAnim = cinta.getAnimations()[0] || null;
    }
    if (cintaAnim) {
      var empuje = Math.min(Math.abs(velocidad) / 6, 6);
      if (velocidad < -0.5) ultimoSentido = -1;
      else if (velocidad > 0.5) ultimoSentido = 1;
      cintaAnim.playbackRate = ultimoSentido * (1 + empuje);
    }

    // Paralaje acotado y medido desde el contenedor padre no transformado (BUG-06, LAY-09)
    if (window.innerWidth > 700) {
      paralajes.forEach(function (el) {
        var padre = el.parentElement;
        var ref = padre ? padre.getBoundingClientRect() : el.getBoundingClientRect();
        if (ref.bottom < -200 || ref.top > vh + 200) return;
        var progreso = (ref.top + ref.height / 2 - vh / 2) / (vh + ref.height);
        var v = parseFloat(el.dataset.speed) || 0;
        var limite = el.classList.contains("galeria__col") ? 42 : 48;
        var desplazamiento = Math.max(Math.min(progreso * v * -480, limite), -limite);
        el.style.transform = "translate3d(0," + desplazamiento.toFixed(1) + "px,0)";
      });
    } else {
      limpiarParalajes();
    }

    // UNDETECTABLE™: las tres capas se separan al avanzar (BUG-10)
    if (capasActivas()) {
      var r = capas.getBoundingClientRect();
      var recorrido = r.height - vh;
      if (recorrido > 0) {
        var p = Math.min(Math.max(-r.top / recorrido, 0), 1);
        capas.style.setProperty("--p", p.toFixed(3));
        capas.dataset.activa = p < 0.34 ? "1" : p < 0.67 ? "2" : "3";
      }
    }

    if (Math.abs(velocidad) > 0.1) pedir();
  }
  function pedir() {
    if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); }
  }
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  if (capas) capas.dataset.activa = "1";
  actualizar();

  /* Escucha dinámica de prefers-reduced-motion (TECH-07) */
  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", function (e) {
      reduce = e.matches;
      if (reduce) {
        limpiarParalajes();
        if (cintaAnim) cintaAnim.playbackRate = 1;
      } else {
        pedir();
      }
    });
  }

  /* Áreas: la foto acompaña al cursor */
  var areas = document.querySelector("[data-areas]");
  var visor = document.querySelector(".cursor-foto");
  if (areas && visor && finePointer && !reduce) {
    var visorImg = visor.querySelector("img");
    var tx = 0, ty = 0, cx = 0, cy = 0, animando = false;
    function mover() {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      var giro = Math.max(Math.min((tx - cx) * 0.04, 6), -6);
      visor.style.transform = "translate3d(" + cx + "px," + cy + "px,0) translate(-50%,-50%) rotate(" + giro + "deg)";
      if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) requestAnimationFrame(mover);
      else animando = false;
    }
    areas.querySelectorAll(".area").forEach(function (fila) {
      fila.addEventListener("mouseenter", function (e) {
        if (reduce) return;
        var img = fila.querySelector(".area__foto img");
        if (img) visorImg.src = img.currentSrc || img.src;
        cx = tx = e.clientX; cy = ty = e.clientY;
        visor.classList.add("is-visible");
      });
      fila.addEventListener("mouseleave", function () { visor.classList.remove("is-visible"); });
      fila.addEventListener("mousemove", function (e) {
        tx = e.clientX; ty = e.clientY;
        if (!animando) { animando = true; requestAnimationFrame(mover); }
      });
    });

    // Ocultar el visor flotante durante el scroll para evitar solapamientos (LAY-10)
    window.addEventListener("scroll", function () {
      if (visor.classList.contains("is-visible")) visor.classList.remove("is-visible");
    }, { passive: true });

    // Precarga diferida de las fotos de las áreas al acercarse la sección (TECH-04)
    if ("IntersectionObserver" in window) {
      var areasObserver = new IntersectionObserver(function (entries, obs) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        areas.querySelectorAll(".area__foto img").forEach(function (img) { img.loading = "eager"; });
        obs.disconnect();
      }, { rootMargin: "300px" });
      areasObserver.observe(areas);
    }
  }
})();
