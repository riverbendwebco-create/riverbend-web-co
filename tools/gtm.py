"""Google Tag Manager (container GTM-586R8JJ6) for the PUBLIC marketing pages only: the homepage and /signup/.
Never add it to /billing, /pay, /login, /studio, /sales, /leads, /outreach, /restaurant or /demo (card entry,
passwords and owner tools must not load third-party scripts). Used by build_vela_preview.py and build_river_preview.py."""
GTM_ID = 'GTM-586R8JJ6'
GA_ID = 'G-LD4QPGHTE9'   # Google Analytics 4 property for riverbendwebco.com, sent straight from the page (not through GTM:
                         # do not also add a GA4 tag inside Tag Manager, or every visit is counted twice)
SNIPPET = ('<script async src="https://www.googletagmanager.com/gtm.js?id=%s"></script>\n'
           '<script async src="https://www.googletagmanager.com/gtag/js?id=%s"></script>\n'
           '<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n'
           "  gtag('js', new Date());\n"
           "  if (!/[?&]embed=/.test(location.search)) gtag('config', '%s'); // the agreement window inside the homepage is not a separate visit\n"
           '</script>\n') % (GTM_ID, GA_ID, GA_ID)
CSP_ADD = {'script-src': 'https://www.googletagmanager.com https://*.googletagmanager.com',
           'img-src': 'https://www.googletagmanager.com https://*.google-analytics.com https://*.googletagmanager.com',
           'connect-src': 'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com',
           'frame-src': 'https://www.googletagmanager.com'}

def add(html):
    """Insert the tag right after <head> and allow its hosts in the page's Content-Security-Policy, if it has one."""
    assert html.count('<head>') == 1 and GTM_ID not in html
    html = html.replace('<head>', '<head>\n' + SNIPPET, 1)
    import re
    m = re.search(r'(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")', html)
    if m:
        parts = [p.strip() for p in m.group(2).split(';')]
        for k, v in CSP_ADD.items():
            for i, p in enumerate(parts):
                if p.split(' ')[0] == k: parts[i] = p + ' ' + v; break
            else: parts.insert(-1, k + " 'self' " + v)
        html = html[:m.start(2)] + '; '.join(parts) + html[m.end(2):]
    return html
