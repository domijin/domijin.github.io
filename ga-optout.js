// Lets a browser opt out of Google Analytics: open any page with ?ga_optout=1,
// or ?ga_optout=0 to opt back in. The choice is one cookie shared by domij.info
// and its subdomains. Loaded before the Google tag, which honours ga-disable-*.
(function () {
  try {
    var choice = /[?&]ga_optout=([01])(?:&|$)/.exec(location.search);
    var out = choice ? choice[1] === "1" : /(?:^|;\s*)ga_optout=1(?:;|$)/.test(document.cookie);
    window["ga-disable-G-MWRTXBB8DD"] = out;
    if (out || choice) {
      // Renewed on every visit, because Safari caps script-set cookies at 7 days.
      document.cookie =
        "ga_optout=1; path=/; SameSite=Lax; max-age=" + (out ? 31536000 : 0) +
        (/(^|\.)domij\.info$/.test(location.hostname) ? "; domain=domij.info; Secure" : "");
    }
  } catch (e) {
    // Never break the page.
  }
})();
