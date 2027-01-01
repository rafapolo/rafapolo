(function () {
    var KEY = "lang";
    // the time zone tells the country without sending the visitor's IP to a geolocation service
    var PT_ZONES =
        /^(America\/(Araguaina|Bahia|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_Acre|Porto_Velho|Recife|Rio_Branco|Santarem|Sao_Paulo)|Brazil\/\w+|Portugal|Europe\/Lisbon|Atlantic\/(Azores|Madeira))$/;
    var root = document.documentElement;

    function valid(lang) {
        return lang === "pt" || lang === "en" ? lang : null;
    }

    function save(lang) {
        try {
            localStorage.setItem(KEY, lang);
            return true;
        } catch (e) {
            return false;
        }
    }

    function saved() {
        try {
            return valid(localStorage.getItem(KEY));
        } catch (e) {
            return null;
        }
    }

    function byCountry() {
        try {
            var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            return PT_ZONES.test(zone) ? "pt" : "en";
        } catch (e) {
            return "en";
        }
    }

    var asked = valid(new URLSearchParams(location.search).get("lang"));
    if (asked) save(asked);
    var lang = asked || saved() || byCountry();
    var pt = lang === "pt";

    if (pt) {
        root.lang = "pt-BR";
        root.classList.add("translating");
    }

    function translate() {
        document
            .querySelectorAll(
                "[data-pt], [data-pt-href], [data-pt-title], [data-pt-aria-label]",
            )
            .forEach(function (el) {
                ["href", "title", "aria-label"].forEach(function (name) {
                    var value = el.getAttribute("data-pt-" + name);
                    if (value !== null) el.setAttribute(name, value);
                });
                if (el.hasAttribute("data-pt")) el.innerHTML = el.getAttribute("data-pt");
            });
    }

    function change(next) {
        var url = new URL(location.href);
        if (save(next)) url.searchParams.delete("lang");
        else url.searchParams.set("lang", next);
        if (url.href === location.href) location.reload();
        else location.replace(url.href);
    }

    window.siteLang = {
        pt: pt,
        apply: function () {
            if (pt) translate();
            root.classList.remove("translating");
            var toggle = document.getElementById("lang-toggle");
            if (!toggle) return;
            toggle.addEventListener("click", function () {
                change(pt ? "en" : "pt");
            });
        },
    };
})();
