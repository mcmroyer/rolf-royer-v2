const markdownIt = require("markdown-it")({ html: true });

module.exports = function (eleventyConfig) {
  // Lets front-matter fields (like `intro`) be rendered as markdown too,
  // not just the main page body.
  eleventyConfig.addFilter("markdown", (content) =>
    markdownIt.render(content || "")
  );

  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));

  // Turns a plain YouTube/Vimeo link (what someone actually pastes) into an
  // embeddable player URL.
  eleventyConfig.addFilter("embedUrl", (url) => {
    if (!url) return "";
    const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
    const vimeo = url.match(/vimeo\.com\/(\d+)/);
    if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
    return url;
  });

  // Podcast: turns whatever gets pasted for an episode (a Spotify, Apple
  // Podcasts, YouTube, Deezer or Acast link, or a host's full <iframe> embed
  // code) into a player. Unknown hosts fall back to a plain "listen" link.
  eleventyConfig.addFilter("podcastPlayer", (raw) => {
    if (!raw) return null;
    let url = String(raw).trim();
    const pastedIframe = url.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (pastedIframe) url = pastedIframe[1];
    let m;
    if ((m = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(episode|show)\/([A-Za-z0-9]+)/)))
      return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, height: m[1] === "episode" ? 232 : 352 };
    if ((m = url.match(/(?:embed\.)?podcasts\.apple\.com\/(.+)$/)))
      return { src: `https://embed.podcasts.apple.com/${m[1]}`, height: /[?&]i=/.test(url) ? 175 : 450 };
    if ((m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/)))
      return { src: `https://www.youtube.com/embed/${m[1]}`, video: true };
    if ((m = url.match(/deezer\.com\/(?:[a-z]{2}\/)?(episode|show)\/(\d+)/)))
      return { src: `https://widget.deezer.com/widget/auto/${m[1]}/${m[2]}`, height: 300 };
    if ((m = url.match(/shows\.acast\.com\/([^/]+)\/(?:episodes\/)?([^/?#]+)/)))
      return { src: `https://embed.acast.com/${m[1]}/${m[2]}`, height: 190 };
    if (pastedIframe || /player\.ausha\.co|\/embed\//.test(url))
      return { src: url, height: 220 };
    return { link: url };
  });

  eleventyConfig.addFilter("newestFirst", (items) =>
    [...(items || [])].sort((a, b) => b.date - a.date)
  );

  eleventyConfig.addFilter("frDate", (value) => {
    if (!value) return "";
    const d = value instanceof Date ? value : new Date(value);
    // Non-breaking spaces keep "17 décembre 2026" together at the end of a line.
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d).replace(/ /g, "\u00A0");
  });

  eleventyConfig.addFilter("isoDate", (value) => {
    if (!value) return "";
    const d = value instanceof Date ? value : new Date(value);
    return d.toISOString().slice(0, 10);
  });

  // All pages are now Eleventy templates (.njk), so their titles can be
  // driven from _data/pageTitles.json and made editable via the CMS.
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("js");
  eleventyConfig.addPassthroughCopy("images");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("sitemap.xml");
  eleventyConfig.addPassthroughCopy("CNAME");
  eleventyConfig.addPassthroughCopy("favicon.ico");
  eleventyConfig.addPassthroughCopy("_headers");
  eleventyConfig.addPassthroughCopy("admin");

  // Pull-quotes: write `> quote` in markdown, get the site's real
  // `<p class="pull">` styling instead of a generic <blockquote><p>...</p></blockquote>.
  eleventyConfig.amendLibrary("md", (mdLib) => {
    let inPullQuote = false;
    mdLib.renderer.rules.blockquote_open = () => {
      inPullQuote = true;
      return '<p class="pull">';
    };
    mdLib.renderer.rules.blockquote_close = () => {
      inPullQuote = false;
      return "</p>";
    };
    mdLib.renderer.rules.paragraph_open = () => (inPullQuote ? "" : "<p>");
    mdLib.renderer.rules.paragraph_close = () => (inPullQuote ? "" : "</p>");
  });

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
    },
    templateFormats: ["md", "njk"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
