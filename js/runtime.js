/* Mini moteur de rendu pour le site du mariage (remplace le runtime Claude Design). */
(function () {
  var h = preact.h;
  function lit(expr) {
    var e = expr.trim();
    if (e === 'true') return true; if (e === 'false') return false;
    if (e === 'null') return null; if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
    return undefined;
  }
  function lookup(expr, scope) {
    var l = lit(expr); if (l !== undefined || /^(true|false|null)$/.test(expr.trim())) return l;
    var parts = expr.trim().split('.'); var v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\{\{([^}]+)\}\}$/, ANY = /\{\{([^}]+)\}\}/g;
  function val(str, scope) {
    var m = WHOLE.exec(str); if (m) return lookup(m[1], scope);
    if (str.indexOf('{{') < 0) return str;
    return str.replace(ANY, function (_, e) { var v = lookup(e, scope); return v == null ? '' : String(v); });
  }
  function kids(node, scope) {
    var out = []; var c = node.childNodes;
    for (var i = 0; i < c.length; i++) { var r = render(c[i], scope); if (Array.isArray(r)) out.push.apply(out, r); else if (r !== null && r !== undefined) out.push(r); }
    return out;
  }
  function render(node, scope) {
    if (node.nodeType === 3) { var t = node.nodeValue; var v = val(t, scope); return v == null || v === false ? null : (typeof v === 'object' ? null : v); }
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    if (tag === 'sc-if') { return val(node.getAttribute('value'), scope) ? kids(node, scope) : null; }
    if (tag === 'sc-for') {
      var list = val(node.getAttribute('list'), scope) || []; var as = node.getAttribute('as');
      return list.map(function (item, i) { var s = Object.create(scope); s[as] = item; return h(preact.Fragment, { key: i }, kids(node, s)); });
    }
    var props = {}; var isText = tag === 'textarea' || (tag === 'input' && !/^(checkbox|radio)$/.test(node.getAttribute('type') || ''));
    for (var j = 0; j < node.attributes.length; j++) {
      var a = node.attributes[j]; var n = a.name; if (n.indexOf('hint-') === 0) continue;
      var v2 = val(a.value, scope);
      if (n.slice(0, 2) === 'on') {
        if (n === 'onchange' && isText) n = 'oninput';
        if (n === 'ondoubleclick') n = 'ondblclick';
        if (typeof v2 !== 'function') continue;
      }
      if (n === 'checked' || n === 'disabled') v2 = v2 === true || v2 === 'true' || v2 === '';
      if (v2 === false && /^aria-/.test(n)) v2 = 'false';
      if (v2 === true && /^aria-/.test(n)) v2 = 'true';
      props[n] = v2;
    }
    var src = tag === 'template' ? node.content : node;
    return h(tag, props, kids(src, scope));
  }
  window.DCLogic = class extends preact.Component {
    render() { var vals = this.renderVals(); var root = window.__dcTpl; return h(preact.Fragment, null, kids(root, vals)); }
  };
  window.dcMount = function (Comp, props) {
    window.__dcTpl = document.getElementById('dc-tpl').content;
    preact.render(h(Comp, props || {}), document.getElementById('app'));
  };
})();
