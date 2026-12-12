import re, sys, json, pathlib
src = pathlib.Path(sys.argv[1]).read_text()
out = pathlib.Path(sys.argv[2])
cfg = json.loads(pathlib.Path(sys.argv[3]).read_text())
helmet = re.search(r'<helmet>(.*?)</helmet>', src, re.S).group(1)
body = re.search(r'</helmet>(.*?)</x-dc>', src, re.S).group(1)
code = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', src, re.S).group(1)
title = re.search(r'<title>(.*?)</title>', src).group(1)
# images
for t in (helmet, body):
    pass
def imgs(s):
    def rep(m):
        i = m.group(1)
        ext = 'jpg' if (out/'img'/(i+'.jpg')).exists() else 'png'
        return 'img/%s.%s' % (i, ext)
    return re.sub(r'/_blob/([0-9a-f]{32})', rep, s)
helmet, body, code = imgs(helmet), imgs(body), imgs(code)
# sticky nav: overflow hidden on root breaks position:sticky
body = body.replace('width: 100%; overflow: hidden">', 'width: 100%; overflow-x: clip">', 1)
body = body.replace('mailto:contact@example.com', 'mailto:' + cfg['email']).replace('contact@example.com', cfg['email'])
# real RSVP submit
old = "this.sendT = setTimeout(() => this.setState({ sending: false, sent: true }), 1100);"
assert old in code
new = """const payload = { prenom: st.firstName.trim(), nom: st.lastName.trim(), presence: st.attending === 'yes' ? 'Oui' : 'Non',
          accompagne: st.attending === 'yes' && st.duo ? 'Oui' : 'Non',
          plus1: st.attending === 'yes' && st.duo ? (st.partnerFirst.trim() + ' ' + st.partnerLast.trim()) : '',
          enfants: st.attending === 'yes' && st.sibling ? st.kidNames.map((k) => (k.first.trim() + ' ' + k.last.trim())).join(', ') : '',
          moments: st.attending === 'yes' ? Object.keys(st.moments).filter((k) => st.moments[k]).join(', ') : '',
          regime: st.diet, email: st.email, message: st.message };
        window.sendRsvp(payload).then(() => this.setState({ sending: false, sent: true }))
          .catch(() => this.setState({ sending: false, error: 'L\\u2019envoi n\\u2019a pas fonctionné. Vérifiez votre connexion et réessayez, ou écrivez-nous à """ + cfg['email'] + """.' }));"""
code = code.replace(old, new)
code = code.replace('class Component extends DCLogic', 'window.Component = class Component extends DCLogic', 1)
html = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="Élodie &amp; Denis se marient le 21 août 2027. Programme, lieux, hébergements et réponse en ligne.">
<meta property="og:title" content="Élodie &amp; Denis — 21 août 2027">
<meta property="og:description" content="Programme, lieux, hébergements et réponse en ligne.">
<meta property="og:image" content="img/dbb96b29f7eee3ca2e73b28a9cf44b10.jpg">
<meta name="robots" content="noindex">
<link rel="icon" href="img/330f67bff581a0b8f2241dc176b2a3c0.png">
{helmet}
</head>
<body>
<div id="app"></div>
<template id="dc-tpl">{body}</template>
<noscript><p style="padding:40px;font-family:sans-serif">Ce site a besoin de JavaScript pour s'afficher.</p></noscript>
<script src="js/preact.min.js"></script>
<script src="js/runtime.js"></script>
<script>
window.RSVP_URL = {json.dumps(cfg['rsvp_url'])};
window.sendRsvp = function (data) {{
  if (!window.RSVP_URL) return Promise.reject(new Error('RSVP non configuré'));
  return fetch(window.RSVP_URL, {{ method: 'POST', mode: 'no-cors', headers: {{ 'Content-Type': 'text/plain;charset=utf-8' }}, body: JSON.stringify(data) }});
}};
</script>
<script>{code}</script>
<script>dcMount(window.Component, {{ listeMariage: {json.dumps(cfg.get('listeMariage', False))} }});</script>
</body>
</html>
"""
(out/'index.html').write_text(html)
print('ok', len(html))
