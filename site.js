/* Le Jardin Privé - carrousels photos, visionneuse plein écran, avis Google */
(function () {
  "use strict";

  /* ---------- Carrousels ---------- */
  document.querySelectorAll(".carrousel").forEach(function (c) {
    var piste = c.querySelector(".piste");
    var diapos = Array.prototype.slice.call(c.querySelectorAll(".diapo"));
    if (!piste || diapos.length === 0) return;
    var i = 0;

    diapos.forEach(function (d) {
      var img = d.querySelector("img");
      if (img) d.style.setProperty("--fond", "url('" + img.getAttribute("src") + "')");
    });

    if (diapos.length > 1) {
      var prec = bouton("‹", "Photo précédente", "prec");
      var suiv = bouton("›", "Photo suivante", "suiv");
      var points = document.createElement("div");
      points.className = "points";
      diapos.forEach(function (_, n) {
        var p = document.createElement("button");
        p.type = "button";
        p.setAttribute("aria-label", "Photo " + (n + 1));
        p.addEventListener("click", function () { aller(n); });
        points.appendChild(p);
      });
      c.appendChild(prec); c.appendChild(suiv); c.appendChild(points);
      prec.addEventListener("click", function () { aller(i - 1); });
      suiv.addEventListener("click", function () { aller(i + 1); });

      var x0 = null;
      piste.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      piste.addEventListener("touchend", function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 40) aller(dx < 0 ? i + 1 : i - 1);
        x0 = null;
      });
    }

    var compteur = document.createElement("span");
    compteur.className = "compteur";
    c.appendChild(compteur);

    function aller(n) {
      i = (n + diapos.length) % diapos.length;
      piste.style.transform = "translateX(" + (-100 * i) + "%)";
      c.querySelectorAll(".points button").forEach(function (p, k) { p.classList.toggle("actif", k === i); });
      compteur.textContent = (i + 1) + " / " + diapos.length;
    }
    aller(0);

    diapos.forEach(function (d, n) {
      d.addEventListener("click", function () { ouvrir(images(c), n); });
    });
  });

  function bouton(txt, label, cls) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "fleche " + cls;
    b.setAttribute("aria-label", label); b.textContent = txt;
    return b;
  }

  function images(conteneur) {
    return Array.prototype.map.call(conteneur.querySelectorAll("img"), function (im) {
      return { src: im.getAttribute("src"), alt: im.getAttribute("alt") || "" };
    });
  }

  /* ---------- Galerie : clic = plein écran ---------- */
  document.querySelectorAll(".galerie").forEach(function (g) {
    var liste = images(g);
    g.querySelectorAll("figure").forEach(function (f, n) {
      f.addEventListener("click", function () { ouvrir(liste, n); });
    });
  });

  /* ---------- Visionneuse plein écran ---------- */
  var vue = null, liste = [], pos = 0;
  function ouvrir(l, n) {
    liste = l; pos = n;
    if (!vue) {
      vue = document.createElement("div");
      vue.className = "visionneuse";
      vue.innerHTML = '<button type="button" class="fermer" aria-label="Fermer">×</button>' +
        '<button type="button" class="fleche prec" aria-label="Photo précédente">‹</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="fleche suiv" aria-label="Photo suivante">›</button>';
      document.body.appendChild(vue);
      vue.querySelector(".fermer").addEventListener("click", fermer);
      vue.querySelector(".prec").addEventListener("click", function (e) { e.stopPropagation(); montrer(pos - 1); });
      vue.querySelector(".suiv").addEventListener("click", function (e) { e.stopPropagation(); montrer(pos + 1); });
      vue.addEventListener("click", function (e) { if (e.target === vue) fermer(); });
      document.addEventListener("keydown", function (e) {
        if (!vue.classList.contains("ouverte")) return;
        if (e.key === "Escape") fermer();
        if (e.key === "ArrowLeft") montrer(pos - 1);
        if (e.key === "ArrowRight") montrer(pos + 1);
      });
    }
    vue.classList.toggle("unique", liste.length < 2);
    montrer(pos);
    vue.classList.add("ouverte");
    document.body.style.overflow = "hidden";
  }
  function montrer(n) {
    pos = (n + liste.length) % liste.length;
    var img = vue.querySelector("img");
    img.src = liste[pos].src; img.alt = liste[pos].alt;
    vue.querySelector("figcaption").textContent = liste[pos].alt + (liste.length > 1 ? "  (" + (pos + 1) + "/" + liste.length + ")" : "");
  }
  function fermer() { vue.classList.remove("ouverte"); document.body.style.overflow = ""; }

  /* ---------- Avis Google ---------- */
  var zone = document.getElementById("avis-google");
  if (zone) {
    var avis = (window.AVIS_GOOGLE || []).filter(function (a) { return a && a.texte; });
    var resume = window.AVIS_RESUME || {};
    var lien = window.AVIS_LIEN || "#";
    var html = "";

    if (resume.note) {
      html += '<div class="avis-resume"><span class="note">' + String(resume.note).replace(".", ",") + '</span>' +
        '<span><span class="etoiles grandes">' + etoiles(resume.note) + '</span>' +
        (resume.nombre ? '<span class="nb">' + resume.nombre + ' avis Google</span>' : "") + '</span></div>';
    }
    if (avis.length) {
      html += '<div class="avis-grille">' + avis.map(function (a) {
        var initiale = (a.auteur || "?").trim().charAt(0).toUpperCase();
        return '<article class="avis"><div class="avis-tete"><span class="pastille">' + echap(initiale) + '</span>' +
          '<span><strong>' + echap(a.auteur || "") + '</strong><span class="date">' + echap(a.date || "") + '</span></span>' +
          '<span class="g" aria-hidden="true">G</span></div>' +
          '<div class="etoiles" aria-label="' + (a.note || 5) + ' étoiles sur 5">' + etoiles(a.note || 5) + '</div>' +
          '<p>' + echap(a.texte) + '</p></article>';
      }).join("") + '</div>';
    }
    zone.innerHTML = html;
    var lienBtn = document.getElementById("avis-lien");
    if (lienBtn) lienBtn.href = lien;
  }

  function etoiles(note) {
    var n = Math.round(Number(note));
    var s = "";
    for (var k = 1; k <= 5; k++) s += k <= n ? "★" : '<span class="vide">★</span>';
    return s;
  }
  function echap(t) {
    return String(t).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; });
  }
})();
