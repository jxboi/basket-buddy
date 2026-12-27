// Runs the mock-ups in any browser. For looking and playing only: do not build the app on this.
// It fills {{ holes }} and <sc-for> loops in the page from the Component class at the bottom of each file.
class DCLogic {
  setState(next) {
    this.state = { ...this.state, ...next };
    if (this.draw) this.draw();
  }
}
(() => {
  const page = document.querySelector('template[data-mockup]');
  const template = page.content;
  const code = document.querySelector('script[data-dc-script]').textContent;
  const Component = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
  const read = (path, scope) => path.split('.').reduce((value, key) => (value == null ? value : value[key]), scope);
  const HOLE = /\{\{\s*([\w.]+)\s*\}\}/g;
  const fill = (text, scope) => {
    const whole = text.match(/^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/);
    return whole ? read(whole[1], scope) : text.replace(HOLE, (_, path) => read(path, scope) ?? '');
  };
  const helmet = template.querySelector('helmet');
  document.head.append(...helmet.children);
  helmet.remove();

  const plan = (node, scope) => [...node.childNodes].flatMap(child => {
    if (child.nodeType === 3) return [{ text: String(child.data.includes('{{') ? child.data.replace(HOLE, (_, path) => read(path, scope) ?? '') : child.data) }];
    if (child.nodeType !== 1) return [];
    if (child.localName === 'sc-for') {
      const list = read(child.getAttribute('list').match(/[\w.]+/)[0], scope) || [];
      return list.flatMap(item => plan(child, { ...scope, [child.getAttribute('as')]: item }));
    }
    const attrs = {};
    for (const { name, value } of child.attributes) attrs[name] = fill(value, scope);
    return [{ name: child.localName, space: child.namespaceURI, attrs, children: plan(child, scope) }];
  });
  const patch = (parent, wanted) => {
    wanted.forEach((want, i) => {
      let node = parent.childNodes[i];
      const fits = node && (want.name ? node.localName === want.name : node.nodeType === 3);
      if (!fits) {
        const fresh = want.name ? document.createElementNS(want.space, want.name) : document.createTextNode('');
        node ? parent.replaceChild(fresh, node) : parent.appendChild(fresh);
        node = fresh;
      }
      if (!want.name) { if (node.data !== want.text) node.data = want.text; return; }
      for (const [key, value] of Object.entries(want.attrs)) {
        if (typeof value === 'function') node[key === 'onchange' && want.name === 'input' ? 'oninput' : key] = value;
        else if (key === 'value' && want.name === 'input') { if (node.value !== value) node.value = value; }
        else if (node.getAttribute(key) !== String(value)) node.setAttribute(key, value);
      }
      patch(node, want.children);
    });
    while (parent.childNodes.length > wanted.length) parent.lastChild.remove();
  };

  const root = document.createElement('main');
  const component = new Component();
  component.draw = () => patch(root, plan(template, component.renderVals()));
  component.draw();
  page.replaceWith(root);
  root.style.cssText = 'display:block;width:390px;margin:0 auto';
  component.componentDidMount?.();
})();
