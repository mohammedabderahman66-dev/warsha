(function () {
  "use strict";
  var list = document.getElementById("list");
  if (!list) return;

  var search = document.getElementById("app-search");
  var count = document.getElementById("project-count");
  var retry = document.getElementById("retry");
  var apiBase = (window.WARSHA_API_BASE || "").replace(/\/$/, "");
  var allApps = [];
  var useMetrics = false;
  var language = document.documentElement.lang || "ar";
  var translations = {
    ar: {
      count: function (n) { return n === 1 ? "تطبيق واحد" : n === 2 ? "تطبيقان" : n + " تطبيقات"; },
      version: "الإصدار", updated: "آخر تحديث", size: "م.ب", download: "تنزيل التطبيق", details: "عن التطبيق",
      downloads: "تنزيل", views: "زيارة", changelog: "الجديد: ", noMatch: "لم نعثر على تطبيق بهذا الاسم.",
      loadError: "تعذّر تحميل التطبيقات. تحقق من اتصالك ثم أعد المحاولة."
    },
    en: {
      count: function (n) { return n === 1 ? "1 app" : n + " apps"; },
      version: "Version", updated: "Updated", size: "MB", download: "Download app", details: "App details",
      downloads: "downloads", views: "views", changelog: "What's new: ", noMatch: "No apps match your search.",
      loadError: "Apps could not be loaded. Check your connection and try again."
    }
  };
  var appCopy = {
    "bani-apk": {
      name: "APK Builder",
      description: "Build Android APK files with GitHub Actions. An internet connection is required to run the workflow."
    },
    "codex-hub": {
      name: "Codex Hub",
      description: "Brings Codex agents together in one place on your phone. An internet connection is required."
    }
  };

  function t() { return translations[language] || translations.ar; }
  function element(tag, className, value) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }
  function safeUrl(value, allowIcon) {
    if (typeof value !== "string") return "";
    if (/^https:\/\//i.test(value)) return value;
    return allowIcon && /^icons\/[a-z0-9-]+\.png$/i.test(value) ? value : "";
  }
  function appName(app) {
    return language === "en" && appCopy[app.id] ? appCopy[app.id].name : (app.name || app.id || "");
  }
  function appDescription(app) {
    return language === "en" && appCopy[app.id] ? appCopy[app.id].description : (app.description || "");
  }
  function formatSize(bytes) {
    var value = (Number(bytes) / 1048576).toFixed(1);
    if (language === "ar") value = value.replace(".", "٫");
    return value + " " + t().size;
  }
  function formatDate(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || "";
    return date.toLocaleDateString(language === "ar" ? "ar" : "en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
  }
  function api(path, options) {
    if (!apiBase) return Promise.reject(new Error("API is not configured"));
    return fetch(apiBase + path, options || {}).then(function (response) {
      if (!response.ok) throw new Error("API " + response.status);
      return response.json();
    });
  }
  function imageFor(app, container) {
    var src = safeUrl(app.icon, true);
    if (!src) {
      container.textContent = appName(app).charAt(0) || "W";
      return;
    }
    var image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.src = src;
    image.addEventListener("error", function () {
      container.replaceChildren(document.createTextNode(appName(app).charAt(0) || "W"));
    }, { once: true });
    container.appendChild(image);
  }
  function metricsText(app) {
    return Number(app.views || 0).toLocaleString(language === "ar" ? "ar" : "en") + " " + t().views + " · " +
      Number(app.downloads || 0).toLocaleString(language === "ar" ? "ar" : "en") + " " + t().downloads;
  }
  function card(app) {
    var cardNode = element("article", "app-card");
    var heading = element("div", "app-card-head");
    var icon = element("div", "app-icon");
    var title = element("div", "app-card-title");
    var titleText = appName(app);
    imageFor(app, icon);
    var h3 = element("h3", "", titleText);
    var meta = element("div", "app-meta");
    if (app.version) meta.appendChild(element("span", "", t().version + " " + app.version));
    if (app.size) meta.appendChild(element("span", "", formatSize(app.size)));
    if (app.updated) meta.appendChild(element("span", "", t().updated + " " + formatDate(app.updated)));
    title.append(h3, meta);
    heading.append(icon, title);
    cardNode.appendChild(heading);
    if (useMetrics) cardNode.appendChild(element("p", "app-meta", metricsText(app)));
    var description = appDescription(app);
    if (description) cardNode.appendChild(element("p", "app-description", description));
    if (app.changelog) cardNode.appendChild(element("p", "app-changelog", t().changelog + app.changelog));

    var actions = element("div", "app-actions");
    var downloadUrl = safeUrl(app.apk, false);
    if (downloadUrl) {
      var download = element("a", "button button-download");
      download.href = downloadUrl;
      download.rel = "noopener";
      download.append(document.createTextNode(t().download));
      var downloadIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      downloadIcon.setAttribute("viewBox", "0 0 24 24");
      downloadIcon.setAttribute("aria-hidden", "true");
      downloadIcon.innerHTML = '<path d="M12 3v12m-5-5 5 5 5-5M5 17v3h14v-3"/>';
      download.appendChild(downloadIcon);
      download.addEventListener("click", function () {
        if (useMetrics && app.id) api("/v1/metrics/" + encodeURIComponent(app.id) + "/download", { method: "POST" }).catch(function () {});
      });
      actions.appendChild(download);
    }
    if (/^apps\/[a-z0-9-]+\/$/i.test(app.page || "")) {
      var details = element("a", "button button-secondary", t().details);
      details.href = app.page;
      actions.appendChild(details);
    }
    if (actions.childNodes.length) cardNode.appendChild(actions);
    if (useMetrics && app.id) observeView(cardNode, app);
    return cardNode;
  }
  function observeView(node, app) {
    var key = "warsha-view-" + app.id;
    var counted = false;
    try { counted = sessionStorage.getItem(key) === "1"; } catch (_) {}
    if (counted) return;
    function countView() {
      try { sessionStorage.setItem(key, "1"); } catch (_) {}
      api("/v1/metrics/" + encodeURIComponent(app.id) + "/view", { method: "POST" }).catch(function () {});
    }
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          observer.disconnect(); countView();
        }
      }, { threshold: 0.2 });
      observer.observe(node);
    } else countView();
  }
  function render() {
    language = document.documentElement.lang === "en" ? "en" : "ar";
    var needle = (search.value || "").trim().toLocaleLowerCase(language);
    var results = allApps.filter(function (app) {
      return [appName(app), app.name || "", app.id || "", appDescription(app), app.package || ""].join(" ").toLocaleLowerCase(language).includes(needle);
    });
    list.replaceChildren();
    list.setAttribute("aria-busy", "false");
    count.textContent = t().count(results.length);
    if (!results.length) {
      var emptyText = allApps.length ? t().noMatch : t().loadError;
      list.appendChild(element("p", allApps.length ? "empty-state" : "error-state", emptyText));
      retry.hidden = allApps.length > 0;
      return;
    }
    retry.hidden = true;
    results.forEach(function (app) { list.appendChild(card(app)); });
  }
  function load() {
    list.setAttribute("aria-busy", "true");
    retry.hidden = true;
    list.replaceChildren();
    var request = apiBase ? api("/v1/projects").then(function (data) {
      return { apps: data.projects || [], metrics: true };
    }) : Promise.reject(new Error("API is not configured"));
    request.catch(function () {
      return fetch("apps.json", { cache: "no-cache" }).then(function (response) {
        if (!response.ok) throw new Error("apps.json " + response.status);
        return response.json();
      }).then(function (data) { return { apps: data.apps || [], metrics: false }; });
    }).then(function (result) {
      allApps = result.apps.slice().sort(function (a, b) { return String(b.updated || "").localeCompare(String(a.updated || "")); });
      useMetrics = result.metrics;
      render();
    }).catch(function () {
      allApps = [];
      useMetrics = false;
      render();
      retry.hidden = false;
    });
  }

  search.addEventListener("input", render);
  retry.addEventListener("click", load);
  document.addEventListener("warsha:languagechange", function (event) {
    language = event.detail.language;
    if (allApps.length || list.getAttribute("aria-busy") === "false") render();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      event.preventDefault(); search.focus();
    }
  });
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
  load();
}());
