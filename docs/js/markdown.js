// Markdown pequeno e seguro: todo o texto é escapado antes, então HTML digitado aparece como texto.

function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function markdownEmLinha(texto) {
  // Código, imagens e links saem do texto primeiro, para a formatação não mexer neles.
  const guardados = [];
  const guardar = html => `\u0000${guardados.push(html) - 1}\u0000`;

  const formatar = t => t
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*([^*\s](?:[^*]*[^*\s])?)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_([^_\s](?:[^_]*[^_\s])?)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>');

  const saida = esc(texto.replace(/\u0000/g, ''))
    .replace(/`([^`]+)`/g, (_, c) => guardar(`<code>${c}</code>`))
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)\u0000]+)\)/g, (_, alt, url) => guardar(`<img src="${url}" alt="${alt}" loading="lazy">`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)\u0000]+)\)/g, (_, t, url) => guardar(`<a href="${url}" target="_blank" rel="noopener noreferrer">${formatar(t)}</a>`));

  let html = formatar(saida);
  // Um link pode conter código guardado, por isso repete até não sobrar marcador.
  while (/\u0000\d+\u0000/.test(html)) html = html.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[i]);
  return html;
}

function markdown(texto) {
  const linhas = String(texto || '').replace(/\r\n?/g, '\n').split('\n');
  const html = [];
  let i = 0;

  const ehBloco = l => /^(#{1,6}\s|>|```|\s*[-*+]\s|\s*\d+[.)]\s)/.test(l) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(l);

  while (i < linhas.length) {
    const linha = linhas[i];

    if (!linha.trim()) { i++; continue; }

    if (linha.startsWith('```')) {
      const codigo = [];
      i++;
      while (i < linhas.length && !linhas[i].startsWith('```')) codigo.push(linhas[i++]);
      i++;
      html.push(`<pre><code>${esc(codigo.join('\n'))}</code></pre>`);
      continue;
    }

    const titulo = linha.match(/^(#{1,6})\s+(.*)$/);
    if (titulo) {
      // O título do capítulo já é h3, então "#" vira h4.
      const nivel = Math.min(titulo[1].length + 3, 6);
      html.push(`<h${nivel} class="md-h${titulo[1].length}">${markdownEmLinha(titulo[2])}</h${nivel}>`);
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(linha)) { html.push('<hr>'); i++; continue; }

    if (linha.startsWith('>')) {
      const citacao = [];
      while (i < linhas.length && linhas[i].startsWith('>')) citacao.push(linhas[i++].replace(/^>\s?/, ''));
      html.push(`<blockquote>${citacao.map(markdownEmLinha).join('<br>')}</blockquote>`);
      continue;
    }

    const lista = linha.match(/^\s*([-*+]|\d+[.)])\s+/);
    if (lista) {
      const tag = /\d/.test(lista[1]) ? 'ol' : 'ul';
      const item = tag === 'ol' ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
      const itens = [];
      while (i < linhas.length && item.test(linhas[i])) itens.push(`<li>${markdownEmLinha(linhas[i++].replace(item, ''))}</li>`);
      html.push(`<${tag}>${itens.join('')}</${tag}>`);
      continue;
    }

    const paragrafo = [linha];
    i++;
    while (i < linhas.length && linhas[i].trim() && !ehBloco(linhas[i])) paragrafo.push(linhas[i++]);
    html.push(`<p>${paragrafo.map(markdownEmLinha).join('<br>')}</p>`);
  }
  return html.join('\n');
}
