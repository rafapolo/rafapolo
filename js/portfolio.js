(function () {
    var VIEW_KEY = "portfolio-view";
    var header = document.getElementById("header");
    var portfolio = document.getElementById("portfolio");
    var cards = Array.prototype.slice.call(
        document.querySelectorAll(".card:not([data-static])"),
    );
    var filterBtns = Array.prototype.slice.call(
        document.querySelectorAll(".filter-btn"),
    );
    var viewBtns = Array.prototype.slice.call(
        document.querySelectorAll(".view-btn"),
    );
    var activeFilter = "all";
    var pt = window.siteLang.pt;
    var tagNames = {};
    filterBtns.forEach(function (btn) {
        tagNames[btn.dataset.filter] = btn.textContent;
    });
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    cards.forEach(function (card, i) {
        card.style.viewTransitionName = "card-" + i;
    });

    if (
        window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
        !reducedMotion.matches
    ) {
        var lantern = document.createElement("div");
        lantern.id = "lantern";
        lantern.setAttribute("aria-hidden", "true");
        document.body.appendChild(lantern);
        var LIGHT_RADIUS = 320;
        var lit = Array.prototype.slice.call(
            document.querySelectorAll(
                ".intro-panel, .card-bio, .card-graph, #portfolio .card, #since, #footer-email",
            ),
        );
        var mx = 0;
        var my = 0;
        var active = false;
        var queued = false;

        function setVar(el, name, value) {
            var key = "_" + name;
            if (el[key] === value) return;
            el[key] = value;
            el.style.setProperty(name, value);
        }

        function frame() {
            queued = false;
            var rects = lit.map(function (el) {
                return el.getBoundingClientRect();
            });
            setVar(lantern, "--mx", mx + "px");
            setVar(lantern, "--my", my + "px");
            lantern.classList.toggle("on", active);
            lit.forEach(function (el, i) {
                var r = rects[i];
                var dx = Math.max(r.left - mx, 0, mx - r.right);
                var dy = Math.max(r.top - my, 0, my - r.bottom);
                var dd = dx * dx + dy * dy;
                if (!active || r.width === 0 || dd >= LIGHT_RADIUS * LIGHT_RADIUS) {
                    if (el.classList.contains("lit")) el.classList.remove("lit");
                    return;
                }
                var strength = 1 - Math.sqrt(dd) / LIGHT_RADIUS;
                var vx = r.left + r.width / 2 - mx;
                var vy = r.top + r.height / 2 - my;
                var len = Math.sqrt(vx * vx + vy * vy) || 1;
                var reach = 3 + 7 * strength;
                setVar(el, "--sx", ((vx / len) * reach).toFixed(1) + "px");
                setVar(el, "--sy", ((vy / len) * reach).toFixed(1) + "px");
                setVar(el, "--so", (0.2 * strength).toFixed(2));
                if (!el.classList.contains("lit")) el.classList.add("lit");
            });
        }

        function schedule() {
            if (queued) return;
            queued = true;
            requestAnimationFrame(frame);
        }

        window.addEventListener(
            "pointermove",
            function (e) {
                mx = e.clientX;
                my = e.clientY;
                active = true;
                schedule();
            },
            { passive: true },
        );
        window.addEventListener(
            "scroll",
            function () {
                if (active) schedule();
            },
            { passive: true },
        );
        document.addEventListener("mouseout", function (e) {
            if (e.relatedTarget) return;
            active = false;
            schedule();
        });
    }

    window.addEventListener(
        "scroll",
        function () {
            header.classList.toggle("scrolled", window.scrollY > 10);
        },
        { passive: true },
    );

    var filterStatus = document.getElementById("filter-status");

    function updateCount(announce) {
        var count = cards.filter(function (c) {
            return !c.classList.contains("hidden");
        }).length;
        document.getElementById("card-count").textContent = count;
        if (announce && filterStatus) {
            filterStatus.textContent =
                count +
                (pt ? " projeto" : " project") +
                (count === 1 ? "" : "s") +
                (activeFilter === "all"
                    ? ""
                    : (pt ? " em " : " tagged ") + tagNames[activeFilter]);
        }
    }
    updateCount();

    cards.forEach(function (card) {
        var info = card.querySelector(".info");
        (card.dataset.tags || "")
            .trim()
            .split(" ")
            .filter(Boolean)
            .forEach(function (tag) {
                var pill = document.createElement("span");
                pill.className = "card-tag";
                pill.textContent = tagNames[tag] || tag;
                info.appendChild(pill);
            });
    });

    filterBtns.concat(viewBtns).forEach(function (btn) {
        function release() {
            btn.classList.remove("pressed");
        }
        btn.addEventListener("pointerdown", function () {
            btn.classList.add("pressed");
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
            btn.addEventListener(type, release);
        });
    });

    function afterPaint(fn) {
        requestAnimationFrame(function () {
            setTimeout(fn, 0);
        });
    }

    function setView(view) {
        portfolio.classList.toggle("view-grid", view === "grid");
        viewBtns.forEach(function (b) {
            var on = b.dataset.view === view;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", on ? "true" : "false");
        });
    }

    var saved = "grid";
    try {
        saved = localStorage.getItem(VIEW_KEY) || "grid";
    } catch (e) {}
    setView(saved === "list" ? "list" : "grid");

    viewBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            viewBtns.forEach(function (b) {
                b.classList.toggle("active", b === btn);
            });
            afterPaint(function () {
                setView(btn.dataset.view);
            });
            try {
                localStorage.setItem(VIEW_KEY, btn.dataset.view);
            } catch (e) {}
        });
    });

    filterBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            var filter = btn.dataset.filter;
            if (filter === activeFilter) return;
            activeFilter = filter;
            filterBtns.forEach(function (b) {
                var on = b === btn;
                b.classList.toggle("active", on);
                b.setAttribute("aria-pressed", on ? "true" : "false");
            });
            afterPaint(function () {
                applyFilter(filter);
            });
        });
    });

    function applyFilter(filter) {
        var toHide = [];
        var toShow = [];
        cards.forEach(function (card) {
            var tags = (card.dataset.tags || "").split(" ");
            var match = filter === "all" || tags.indexOf(filter) > -1;
            var hidden = card.classList.contains("hidden");
            if (!match && !hidden) toHide.push(card);
            else if (match && hidden) toShow.push(card);
        });

        function apply() {
            toHide.forEach(function (card) {
                card.classList.add("hidden");
            });
            toShow.forEach(function (card) {
                card.classList.remove("hidden");
            });
            updateCount(true);
        }

        if (document.startViewTransition && !reducedMotion.matches) {
            document.startViewTransition(apply);
            return;
        }

        toHide.forEach(function (card) {
            card.classList.add("fading");
        });

        setTimeout(function () {
            toHide.forEach(function (card) {
                card.classList.remove("fading");
            });
            toShow.forEach(function (card) {
                card.classList.add("fading");
            });
            apply();
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    toShow.forEach(function (card) {
                        card.classList.remove("fading");
                    });
                });
            });
        }, 220);
    }

    function flashCard(match) {
        var flashed = false;
        function flash() {
            if (flashed) return;
            flashed = true;
            match.classList.add("card-flash");
            match.addEventListener("animationend", function handler() {
                match.classList.remove("card-flash");
                match.removeEventListener("animationend", handler);
            });
        }
        window.addEventListener("scrollend", flash, { once: true });
        setTimeout(flash, 900);
    }

    function initGraph() {
        var linkable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        initSpringy(document.getElementById("graph-canvas"), {
            stiffness: 5,
            repulsion: 119500,
            damping: 0.1,
            graph: graph,
            fontSize: function (w, h) {
                if (window.matchMedia("(max-width: 600px)").matches) return 10;
                return Math.max(11, Math.min(13, 13 * Math.sqrt((w * h) / 250000)));
            },
            nodeSelected: linkable && function (node) {
                if (!node.data.id) return;
                var match = document.querySelector(
                    '.card[data-id="' + node.data.id + '"]',
                );
                if (!match) return;
                var wasHidden = match.classList.contains("hidden");
                if (wasHidden) {
                    var allBtn = document.querySelector(
                        '.filter-btn[data-filter="all"]',
                    );
                    if (allBtn) allBtn.click();
                }
                setTimeout(
                    function () {
                        match.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                        });
                        flashCard(match);
                    },
                    wasHidden ? 460 : 0,
                );
            },
        });
    }

    var bio = document.querySelector(".card-bio .info");
    var bioText = bio && bio.querySelector(".bio-text");
    var bioFixed = window.matchMedia("(min-width: 821px), (orientation: landscape)");

    var BIO_LINE = 1.6;
    var BIO_MAX_FONT = 20;
    var bioShapes;

    // best way to break the pieces into n lines whose widths follow an ellipse
    function ovalLines(pieces, n) {
        var count = pieces.length;
        var sums = [0];
        pieces.forEach(function (p, i) {
            sums.push(sums[i] + p.width + p.gap);
        });
        function lineWidth(from, to) {
            var last = pieces[to - 1];
            return sums[to] - sums[from] - last.gap + last.hyphen;
        }
        var profile = [];
        var area = 0;
        for (var i = 0; i < n; i++) {
            var y = (2 * i + 1) / n - 1;
            profile.push(Math.sqrt(1 - y * y));
            area += profile[i];
        }
        var scale = lineWidth(0, count) / area;
        var memo = {};

        function solve(line, prev, from) {
            if (line === n) return from === count ? { cost: 0, widest: 0 } : null;
            var key = line + "," + prev + "," + from;
            if (key in memo) return memo[key];
            var before = line ? lineWidth(prev, from) : 0;
            var target = scale * profile[line];
            var best = null;
            for (var to = from + 1; to <= count; to++) {
                var w = lineWidth(from, to);
                if (w > target + scale * 0.3) break;
                if (w < target - scale * 0.3) continue;
                var off = (w - target) / scale;
                // a line that shrinks before the middle or grows after it dents the outline
                var dent = (2 * line < n ? before - w : w - before) / scale;
                var cost =
                    off * off +
                    (line && dent > 0.02 ? 8 * dent * dent + 0.02 : 0) +
                    (pieces[to - 1].hyphen ? 0.05 : 0);
                var rest = solve(line + 1, from, to);
                if (rest && (!best || cost + rest.cost < best.cost)) {
                    best = {
                        cost: cost + rest.cost,
                        end: to,
                        next: rest,
                        widest: Math.max(w, rest.widest),
                    };
                }
            }
            return (memo[key] = best);
        }

        var found = solve(0, 0, 0);
        if (!found) return null;
        var ends = [];
        for (var step = found; step.end; step = step.next) ends.push(step.end);
        return { n: n, ends: ends, widest: found.widest, cost: found.cost };
    }

    function measureBio() {
        var ctx = document.createElement("canvas").getContext("2d");
        var style = getComputedStyle(bioText);
        ctx.font = style.fontWeight + " 100px " + style.fontFamily;
        var spacing = (parseFloat(style.letterSpacing) || 0) / BIO_MAX_FONT;
        function width(text) {
            return ctx.measureText(text).width / 100 + text.length * spacing;
        }
        var pieces = [];
        bioText.textContent
            .trim()
            .split(/[ \n\t]+/)
            .forEach(function (word) {
                var parts = word.split("\u00ad");
                parts.forEach(function (part, i) {
                    var last = i === parts.length - 1;
                    pieces.push({
                        text: part + (last ? " " : ""),
                        width: width(part),
                        gap: last ? width(" ") : 0,
                        hyphen: last ? 0 : width("-"),
                    });
                });
            });
        var shapes = [];
        for (var n = 7; n <= 18; n++) {
            var shape = ovalLines(pieces, n);
            if (shape) shapes.push(shape);
        }
        return { pieces: pieces, shapes: shapes };
    }

    function fitBio() {
        if (!bioText) return;
        bioShapes = bioShapes || measureBio();
        var style = getComputedStyle(bio);
        var roomW =
            bio.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight);
        var roomH = bioFixed.matches
            ? bio.parentNode.clientHeight -
              parseFloat(style.paddingTop) -
              parseFloat(style.paddingBottom)
            : Infinity;
        var largest = 0;
        bioShapes.shapes.forEach(function (s) {
            s.font = Math.min(
                BIO_MAX_FONT,
                (roomW - 2) / s.widest,
                roomH / (s.n * BIO_LINE),
            );
            largest = Math.max(largest, s.font);
        });
        var best = null;
        bioShapes.shapes.forEach(function (s) {
            if (s.font < largest * 0.8) return;
            var fill = (s.n * BIO_LINE * s.font) / Math.min(roomW, roomH);
            s.score =
                s.cost +
                0.3 * (1 - s.font / largest) +
                0.3 * Math.max(0, 0.9 - fill);
            if (!best || s.score < best.score) best = s;
        });
        if (!best) return;
        bioText.style.fontSize = Math.floor(best.font * 10) / 10 + "px";
        bioText.textContent = "";
        var start = 0;
        best.ends.forEach(function (end) {
            var line = document.createElement("span");
            line.className = "bio-line";
            var pieces = bioShapes.pieces.slice(start, end);
            line.classList.toggle("broken", pieces[pieces.length - 1].hyphen > 0);
            line.textContent = pieces
                .map(function (p) {
                    return p.text;
                })
                .join("");
            bioText.appendChild(line);
            start = end;
        });
    }

    var bioTimer;
    window.addEventListener("resize", function () {
        clearTimeout(bioTimer);
        bioTimer = setTimeout(fitBio, 120);
    });

    var fontReady =
        document.fonts && document.fonts.load
            ? document.fonts.load("13px Monda")
            : Promise.resolve();
    function reveal() {
        fitBio();
        initGraph();
        document.documentElement.classList.remove("loading");
    }
    fontReady.then(reveal, reveal);
})();

(function () {
    var tabs = [document.getElementById("tab-projects"), document.getElementById("tab-people")];
    var canvas = document.getElementById("graph-canvas");
    var panel = document.getElementById("onto-panel");
    var open = document.getElementById("onto-open");
    if (!tabs[0] || !tabs[1] || !canvas || !panel) return;
    var toque = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 600px)");

    function mountTimeline() {
        if (panel.firstChild) return;
        var frame = document.createElement("iframe");
        frame.src = "timeline/?embed=1";
        frame.title = window.siteLang.pt
            ? "Linha do tempo: pessoas, projetos e instituições"
            : "Timeline: people, projects and institutions on a timeline";
        frame.loading = "lazy";
        panel.appendChild(frame);
        if (toque.matches) panel.classList.add("estatico");
    }

    function select(i, focus) {
        tabs.forEach(function (t, j) {
            t.setAttribute("aria-selected", String(i === j));
            t.tabIndex = i === j ? 0 : -1;
        });
        var people = i === 1;
        if (people) mountTimeline();
        canvas.hidden = people;
        panel.hidden = !people;
        if (open) open.hidden = !people;
        if (focus) tabs[i].focus();
    }

    tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { select(i); });
        t.addEventListener("keydown", function (e) {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                select(1 - i, true);
            }
        });
    });
})();
