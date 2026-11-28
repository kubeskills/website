
document.addEventListener("DOMContentLoaded", function () {
    var navToggle = document.querySelector(".nav-toggle");
    var navLinks = document.querySelector(".nav-links");

    if (navToggle && navLinks) {
        navToggle.addEventListener("click", function () {
            var isOpen = navLinks.classList.toggle("is-open");
            navToggle.classList.toggle("active", isOpen);
            navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });

        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                if (navLinks.classList.contains("is-open")) {
                    navLinks.classList.remove("is-open");
                    navToggle.classList.remove("active");
                    navToggle.setAttribute("aria-expanded", "false");
                }
            });
        });
    }
    var cookieBanner = document.getElementById("cookieBanner");
    var acceptButton = document.getElementById("cookieAcceptButton");
    var declineButton = document.getElementById("cookieDeclineButton");

    function hideCookieBanner() {
        if (!cookieBanner) {
            return;
        }

        if (!cookieBanner.classList.contains("is-hidden")) {
            cookieBanner.classList.add("is-hidden");
            cookieBanner.setAttribute("aria-hidden", "true");
        }
    }

    var consent = window.kubeskillsConsent;

    if (cookieBanner && consent) {
        var storedConsent = consent.get();

        if (!storedConsent) {
            requestAnimationFrame(function () {
                cookieBanner.classList.remove("is-hidden");
                cookieBanner.setAttribute("aria-hidden", "false");
            });
        } else {
            cookieBanner.setAttribute("aria-hidden", "true");
        }

        if (acceptButton) {
            acceptButton.addEventListener("click", function () {
                consent.accept();
                hideCookieBanner();
            });
        }

        if (declineButton) {
            declineButton.addEventListener("click", function () {
                consent.decline();
                hideCookieBanner();
            });
        }
    }

    // Scroll reveal: sections below the first screen fade and rise once as they
    // enter. Skipped under reduced motion; without this script nothing is hidden.
    var revealTargets = document.querySelectorAll(".page-wrapper section > .container");
    var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (revealTargets.length && "IntersectionObserver" in window && !prefersReducedMotion) {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-in");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -10% 0px" });

        document.documentElement.classList.add("js");
        revealTargets.forEach(function (target) {
            if (target.getBoundingClientRect().top > window.innerHeight) {
                target.classList.add("reveal");
                revealObserver.observe(target);
            }
        });
    }

    var latestBlogCard = document.getElementById("latestBlogCard");

    if (latestBlogCard) {
        fetchLatestBlogPost(latestBlogCard);
    }

    function fetchLatestBlogPost(card) {
        var loadingEl = card.querySelector("[data-blog-loading]");
        var dateEl = card.querySelector("[data-blog-date]");
        var titleEl = card.querySelector("[data-blog-title]");
        var excerptEl = card.querySelector("[data-blog-excerpt]");
        var coverImg = card.querySelector("[data-blog-cover]");
        var linkEl = card.querySelector("[data-blog-link]");
        // Same-origin path that Netlify proxies to https://blog.kubeskills.com/rss.xml
        // (see /_redirects). The feed sends no CORS headers, so it cannot be fetched
        // directly, and Hashnode's GraphQL API has required a paid plan since May 2026.
        var feedUrl = "/blog-rss.xml";

        if (loadingEl) {
            loadingEl.removeAttribute("hidden");
        }

        fetch(feedUrl)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("Feed request failed with status " + response.status);
                }

                return response.text();
            })
            .then(function (xml) {
                var feed = new DOMParser().parseFromString(xml, "application/xml");
                var item = feed.querySelector("channel > item");

                if (feed.getElementsByTagName("parsererror").length || !item) {
                    throw new Error("No posts found in feed");
                }

                var title = readFeedText(item, "title");
                var brief = readFeedText(item, "description");
                var url = readFeedText(item, "link");
                var publishedAt = new Date(readFeedText(item, "pubDate"));
                var enclosure = item.getElementsByTagName("enclosure")[0];
                var coverUrl = enclosure ? enclosure.getAttribute("url") : "";

                if (!title || !isHttpsUrl(url)) {
                    throw new Error("Latest feed item is incomplete");
                }

                if (titleEl) {
                    titleEl.textContent = title;
                }

                if (excerptEl && brief) {
                    excerptEl.textContent = truncateText(brief, 240);
                }

                if (dateEl) {
                    if (isNaN(publishedAt.getTime())) {
                        dateEl.textContent = "New on the blog";
                    } else {
                        dateEl.textContent = "Published " + publishedAt.toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric"
                        });
                    }
                }

                if (coverImg && isHttpsUrl(coverUrl)) {
                    coverImg.setAttribute("src", coverUrl);
                    coverImg.setAttribute("alt", "Cover art for " + title);
                    coverImg.classList.add("is-visible");
                }

                if (linkEl) {
                    linkEl.setAttribute("href", url);
                    linkEl.setAttribute("target", "_blank");
                    linkEl.setAttribute("rel", "noopener");
                }

                if (loadingEl) {
                    loadingEl.remove();
                }
            })
            .catch(function (error) {
                // No post to show: drop the loading copy, the empty cover and the
                // post button, and leave the plain "Visit the blog" link.
                card.classList.add("is-fallback");

                if (dateEl) {
                    dateEl.setAttribute("hidden", "");
                }

                if (titleEl) {
                    titleEl.textContent = "Read the KubeSkills blog";
                }

                if (excerptEl) {
                    excerptEl.textContent = "We could not load the latest post. Visit blog.kubeskills.com to explore every article.";
                }

                if (loadingEl) {
                    loadingEl.remove();
                }

                if (linkEl) {
                    linkEl.setAttribute("hidden", "");
                }

                console.error("Latest blog fetch failed:", error);
            });
    }

    function readFeedText(item, tagName) {
        var node = item.getElementsByTagName(tagName)[0];

        return node && node.textContent ? node.textContent.trim() : "";
    }

    function isHttpsUrl(value) {
        return /^https:\/\//i.test(value || "");
    }

    function truncateText(text, maxLength) {
        if (!text) {
            return "";
        }

        if (text.length <= maxLength) {
            return text;
        }

        return text.slice(0, maxLength - 1).trim() + "…";
    }
});
