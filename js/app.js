// Interface: desenha a ficha na tela e reage aos cliques.

const $ = seletor => document.querySelector(seletor);
const $$ = seletor => [...document.querySelectorAll(seletor)];

const rascunho = lerRascunho();
let ficha = rascunho ? rascunho.ficha : fichaNova();
let pendente = rascunho ? rascunho.pendente : false; // tem mudança que ainda não foi baixada?
let rascunhoOk = true;
let capituloAberto = null;
let escrevendo = false;
let magiaEditada = null;
let efeitoEditado = null;

/* ---------- Salvar ---------- */

let esperaRascunho;
function salvarRascunhoAgora() {
  clearTimeout(esperaRascunho);
  rascunhoOk = guardarRascunho(ficha, pendente);
  mostrarSituacao();
}
function mudou() {
  pendente = true;
  mostrarSituacao();
  clearTimeout(esperaRascunho);
  esperaRascunho = setTimeout(salvarRascunhoAgora, 300);
}
function mostrarSituacao() {
  const texto = !pendente ? '' : rascunhoOk
    ? 'Há mudanças que ainda não estão no seu .json'
    : 'O navegador não guardou o rascunho. Baixe o .json para não perder a ficha';
  if ($('#situacao').textContent !== texto) $('#situacao').textContent = texto;
}

let esperaAviso;
function avisar(texto) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(esperaAviso);
  esperaAviso = setTimeout(() => { aviso.hidden = true; }, 5000);
}

function trocarFicha(nova, estaPendente) {
  ficha = nova;
  pendente = estaPendente;
  capituloAberto = ficha.lore.capitulos[0]?.id ?? null;
  escrevendo = false;
  $('#resultado').hidden = true;
  desenharTudo();
  salvarRascunhoAgora();
}

function podeDescartar() {
  return !pendente || confirm('A ficha atual tem mudanças que não foram baixadas. Descartar mesmo assim?');
}

async function abrirArquivo(arquivo) {
  let nova;
  try {
    const texto = (await arquivo.text()).replace(/^\uFEFF/, '');
    let dados;
    try { dados = JSON.parse(texto); } catch { throw new Error('Este arquivo não é um .json válido.'); }
    nova = conferirFicha(dados);
  } catch (erro) {
    avisar(erro.message);
    return;
  }
  if (podeDescartar()) trocarFicha(nova, false);
}

/* ---------- Campos simples (data-campo="caminho.do.valor") ---------- */

function pegar(caminho) {
  return caminho.split('.').reduce((o, k) => o[k], ficha);
}
function por(caminho, valor) {
  const partes = caminho.split('.');
  const ultima = partes.pop();
  partes.reduce((o, k) => o[k], ficha)[ultima] = valor;
}
function preencherCampos(raiz = document) {
  raiz.querySelectorAll('[data-campo]').forEach(c => { c.value = pegar(c.dataset.campo); });
}
function numeroDoCampo(campo, padrao = 0) {
  const n = campo.value.trim() === '' ? NaN : Math.trunc(Number(campo.value));
  if (!Number.isFinite(n)) return padrao;
  const min = campo.min === '' ? -Infinity : Number(campo.min);
  const max = campo.max === '' ? Infinity : Number(campo.max);
  return Math.min(max, Math.max(min, n));
}

/* ---------- Identidade e atributos ---------- */

function desenharRetrato() {
  const botao = $('#retrato');
  botao.innerHTML = ficha.retrato ? `<img src="${esc(ficha.retrato)}" alt="">` : 'Pôr imagem';
  botao.setAttribute('aria-label', ficha.retrato ? 'Trocar imagem do personagem' : 'Pôr imagem do personagem');
  $('#tirar-retrato').hidden = !ficha.retrato;
}

async function usarRetrato(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Corta um quadrado e reduz, para o .json continuar leve.
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    const tela = document.createElement('canvas');
    tela.width = tela.height = Math.min(320, lado);
    const pincel = tela.getContext('2d');
    pincel.fillStyle = '#fff';
    pincel.fillRect(0, 0, tela.width, tela.height);
    pincel.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 5, lado, lado, 0, 0, tela.width, tela.height);
    ficha.retrato = tela.toDataURL('image/jpeg', 0.85);
    desenharRetrato();
    mudou();
  } catch {
    avisar('Não consegui abrir essa imagem. Tente um arquivo .png ou .jpg.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function pontosLivres() {
  return ficha.atributos.pontos - REGRAS.atributos.reduce((t, a) => t + ficha.atributos[a.id], 0);
}

function criarAtributos() {
  $('#lista-atributos').innerHTML = REGRAS.atributos.map(a => `
    <div class="atributo" data-atributo="${a.id}">
      <button type="button" class="atributo-nome" data-acao="testar-atributo" title="Rolar 1d20 de ${a.nome}">${a.nome}</button>
      <span class="marcas" aria-hidden="true">${'<i></i>'.repeat(REGRAS.atributoMaximo)}</span>
      <button type="button" class="passo" data-acao="mudar-atributo" data-valor="-1" aria-label="Diminuir ${a.nome}">−</button>
      <output aria-label="${a.nome}"></output>
      <button type="button" class="passo" data-acao="mudar-atributo" data-valor="1" aria-label="Aumentar ${a.nome}">+</button>
    </div>`).join('');
}

function desenharAtributos() {
  const livres = pontosLivres();
  for (const linha of $$('.atributo')) {
    const valor = ficha.atributos[linha.dataset.atributo];
    linha.querySelector('output').textContent = valor;
    linha.querySelectorAll('.marcas i').forEach((m, i) => m.classList.toggle('cheia', i < valor));
    const [menos, mais] = linha.querySelectorAll('.passo');
    // aria-disabled em vez de disabled: o botão não perde o foco do teclado ao chegar no limite.
    menos.setAttribute('aria-disabled', valor <= 0);
    mais.setAttribute('aria-disabled', valor >= REGRAS.atributoMaximo || livres <= 0);
  }
  $('#pontos-restantes').textContent =
    livres > 1 ? `${livres} pontos para distribuir`
    : livres === 1 ? '1 ponto para distribuir'
    : livres === 0 ? 'Pontos distribuídos'
    : `Passou do total em ${-livres}`;
}

/* ---------- Páginas ---------- */

const ORDEM = ['lore', 'status', 'magias'];
function mostrarPagina(pagina, focar) {
  const inicio = ORDEM.indexOf(pagina);
  $('#pilha').dataset.pagina = pagina;
  ORDEM.forEach((p, i) => {
    $(`#pagina-${p}`).hidden = p !== pagina;
    const folha = $(`.folha-${p}`);
    folha.dataset.posicao = (i - inicio + 3) % 3; // 0 = frente, 1 e 2 = atrás
    if (p === pagina) folha.setAttribute('aria-current', 'page');
    else folha.removeAttribute('aria-current');
  });
  if (focar) $(`#t-${pagina}`).focus({ preventScroll: true });
}

/* ---------- Lore ---------- */

function capituloAtual() {
  return ficha.lore.capitulos.find(c => c.id === capituloAberto);
}

function desenharCapitulos() {
  $('#lista-capitulos').innerHTML = ficha.lore.capitulos.map(c => `
    <li><button type="button" data-acao="abrir-capitulo" data-id="${c.id}" ${c.id === capituloAberto ? 'aria-current="true"' : ''}>${esc(c.titulo) || 'Sem título'}</button></li>`).join('');
}

function desenharCapitulo() {
  const c = capituloAtual();
  const caixa = $('#capitulo');
  if (!c) {
    caixa.innerHTML = '<p class="vazio">A história ainda está em branco. Crie um capítulo e escreva em markdown.</p>';
    return;
  }
  const i = ficha.lore.capitulos.indexOf(c);
  caixa.innerHTML = `
    <div class="capitulo-acoes">
      <button type="button" class="botao" data-acao="alternar-escrita">${escrevendo ? 'Ler' : 'Escrever'}</button>
      <button type="button" class="link" data-acao="mover-capitulo" data-valor="-1" ${i === 0 ? 'disabled' : ''}>Subir</button>
      <button type="button" class="link" data-acao="mover-capitulo" data-valor="1" ${i === ficha.lore.capitulos.length - 1 ? 'disabled' : ''}>Descer</button>
      <button type="button" class="link" data-acao="apagar-capitulo">Apagar</button>
    </div>
    ${escrevendo ? `
      <input type="text" id="cap-titulo" class="cap-titulo" aria-label="Título do capítulo" placeholder="Título do capítulo" maxlength="120" value="${esc(c.titulo)}">
      <textarea id="cap-texto" aria-label="Texto do capítulo em markdown" placeholder="Era uma vez…">${esc(c.texto)}</textarea>
      <p class="cola"><code># título</code> <code>**negrito**</code> <code>*itálico*</code> <code>==destaque==</code> <code>- lista</code> <code>&gt; citação</code> <code>---</code> <code>[link](https://…)</code></p>`
    : `
      <h3 class="cap-titulo">${esc(c.titulo) || 'Sem título'}</h3>
      <div class="md">${markdown(c.texto) || '<p class="vazio">Capítulo vazio.</p>'}</div>`}`;
}

function criarPersonalidade() {
  $('#lore-personalidade').innerHTML = REGRAS.personalidade.map(p => `
    <label>${p.nome}<textarea rows="4" data-campo="lore.personalidade.${p.id}" placeholder="${p.dica}"></textarea></label>`).join('');
}

/* ---------- Status ---------- */

// O desenho da mana do sistema: núcleo com órbitas e o ponteiro.
function orbe() {
  return `<svg class="orbe" viewBox="126 70 340 340" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="11">
    <ellipse cx="296" cy="236" rx="125" ry="132"/><ellipse cx="296" cy="240" rx="124" ry="23"/><ellipse cx="296" cy="236" rx="18" ry="130"/>
    <g class="ponteiro"><path d="M184 104 402 390"/><circle cx="184" cy="104" r="12" fill="currentColor"/></g></svg>`;
}

function criarStatus() {
  $('#grade-status').innerHTML = REGRAS.status.map(s => `
    <div class="status" data-status="${s.id}">
      <div class="status-topo">
        <h3>${s.nome}</h3>
        <button type="button" class="info" data-acao="info" aria-expanded="false" aria-controls="info-${s.id}" aria-label="O que é ${s.nome}">i</button>
        ${s.id === 'mana' ? orbe() : ''}
        <p class="dica" id="info-${s.id}">${s.info}</p>
      </div>
      ${s.recurso ? `
        <div class="recurso">
          <input type="number" min="0" data-recurso="atual" aria-label="${s.nome} atual">
          <span aria-hidden="true">/</span>
          <input type="number" min="0" max="99999" data-recurso="max" aria-label="${s.nome} máxima">
        </div>
        <div class="medidor" aria-hidden="true"><i></i></div>
        <div class="ajuste">
          <button type="button" class="passo" data-acao="ajustar" data-valor="-1" aria-label="Tirar de ${s.nome}">−</button>
          <input type="number" min="1" max="99999" value="1" data-quanto aria-label="Quanto mudar em ${s.nome}">
          <button type="button" class="passo" data-acao="ajustar" data-valor="1" aria-label="Somar em ${s.nome}">+</button>
          <span class="zerado" role="status"></span>
        </div>
        ${s.id === 'postura' ? '<label class="marcar"><input type="checkbox" id="postura-abalada"> Não reseta no próximo round</label>' : ''}`
      : `<input type="number" class="valor" min="-9999" max="99999" data-campo="status.${s.id}" aria-label="${s.nome}">`}
      ${s.id === 'resistencia' ? `
        <div id="resistencias"></div>
        <button type="button" class="link" data-acao="nova-resistencia">Adicionar tipo de dano</button>` : ''}
    </div>`).join('');
}

function desenharRecursos() {
  for (const s of REGRAS.status.filter(x => x.recurso)) {
    const r = ficha.status[s.id];
    const caixa = $(`[data-status="${s.id}"]`);
    caixa.querySelector('[data-recurso="atual"]').value = r.atual;
    caixa.querySelector('[data-recurso="max"]').value = r.max;
    caixa.querySelector('.medidor i').style.transform = `scaleX(${r.max ? r.atual / r.max : 0})`;
    caixa.querySelector('.zerado').textContent = r.atual === 0 && r.max > 0 ? s.zerado : '';
  }
  $('#postura-abalada').checked = ficha.status.posturaAbalada;
}

function desenharResistencias() {
  $('#resistencias').innerHTML = ficha.status.resistencias.map(r => `
    <div class="resistencia" data-id="${r.id}">
      <input type="text" data-resistencia="tipo" value="${esc(r.tipo)}" placeholder="Fogo" maxlength="40" aria-label="Tipo de dano">
      <input type="number" data-resistencia="valor" value="${r.valor}" min="-9999" max="99999" aria-label="Resistência a esse dano">
      <button type="button" class="passo" data-acao="apagar-resistencia" aria-label="Remover ${esc(r.tipo) || 'resistência'}">×</button>
    </div>`).join('');
}

function fecharDicas(menosEsta) {
  $$('.info[aria-expanded="true"]').forEach(b => { if (b !== menosEsta) b.setAttribute('aria-expanded', 'false'); });
}

/* ---------- Magias e efeitos ---------- */

function todosEfeitos() {
  return [...REGRAS.efeitosNormais, ...ficha.efeitos];
}

function textoDosDados(m) {
  const partes = [];
  if (m.formula) partes.push(m.formula);
  if (m.fixo) partes.push(`${m.fixo > 0 ? '+' : '−'}${Math.abs(m.fixo)} fixo`);
  if (m.complementar) partes.push(`+${m.complementar} complementar`);
  return partes.join(' ');
}

function desenharMagias() {
  $('#lista-magias').innerHTML = ficha.magias.map(m => {
    const tipos = REGRAS.tiposDeMagia.filter(t => m.tipos.includes(t.id)).map(t => t.nome);
    const efeitos = todosEfeitos().filter(e => m.efeitos.includes(e.id));
    const dados = textoDosDados(m);
    const linhas = [
      ['Visual', m.visual], ['Efeito', m.efeito], ['Restrição', m.restricao]
    ].filter(([, t]) => t.trim());
    return `
      <article class="carta papel" data-id="${m.id}">
        <h4>${esc(m.nome)}</h4>
        ${tipos.length ? `<p class="carta-tipo">${tipos.length > 1 ? 'Composta: ' : ''}${tipos.join(' e ')}</p>` : ''}
        ${dados ? `<p class="carta-dados">${esc(dados)}</p>` : ''}
        ${linhas.length ? `<dl>${linhas.map(([n, t]) => `<dt>${n}</dt><dd>${esc(t)}</dd>`).join('')}</dl>` : ''}
        ${efeitos.length ? `<ul class="etiquetas">${efeitos.map(e => `<li title="${esc(e.descricao)}">${esc(e.nome)}</li>`).join('')}</ul>` : ''}
        ${m.custo || m.limite ? `<p class="carta-uso">
          ${m.custo ? `<span>${m.custo} de mana</span>` : ''}
          ${m.limite ? `<span>${m.limite - m.usados} de ${m.limite} usos por ${m.periodo}</span>` : ''}
          ${m.usados ? '<button type="button" class="link" data-acao="recarregar">Recarregar</button>' : ''}</p>` : ''}
        <div class="carta-acoes">
          <button type="button" class="botao botao-cheio" data-acao="conjurar">Conjurar</button>
          ${m.formula ? '<button type="button" class="botao" data-acao="so-rolar">Só rolar</button>' : ''}
          <button type="button" class="link" data-acao="editar-magia">Editar</button>
          <button type="button" class="link" data-acao="apagar-magia">Apagar</button>
        </div>
      </article>`;
  }).join('') || '<p class="vazio">Nenhuma magia ainda.</p>';
}

function desenharEfeitos() {
  $('#lista-efeitos-proprios').innerHTML = ficha.efeitos.map(e => `
    <article class="carta papel" data-id="${e.id}">
      <h4>${esc(e.nome)}</h4>
      ${e.duracao ? `<p class="carta-tipo">Dura ${esc(e.duracao)}</p>` : ''}
      ${e.descricao ? `<p class="texto">${esc(e.descricao)}</p>` : ''}
      <div class="carta-acoes">
        <button type="button" class="link" data-acao="editar-efeito">Editar</button>
        <button type="button" class="link" data-acao="apagar-efeito">Apagar</button>
      </div>
    </article>`).join('') || '<p class="vazio">Nenhum efeito próprio ainda.</p>';
}

function criarMagiasFixo() {
  $('#lista-efeitos-normais').innerHTML = REGRAS.efeitosNormais
    .map(e => `<div><dt>${e.nome}</dt><dd>${e.descricao}</dd></div>`).join('');
  $('#form-tipos').innerHTML = REGRAS.tiposDeMagia
    .map(t => `<label title="${t.info}"><input type="checkbox" name="tipos" value="${t.id}"><span>${t.nome}</span></label>`).join('');
  $('#form-periodo').innerHTML = REGRAS.periodos.map(p => `<option>${p}</option>`).join('');
}

function desenharFormEfeitos(marcados) {
  $('#form-efeitos').innerHTML = todosEfeitos().map(e => `
    <label title="${esc(e.descricao)}"><input type="checkbox" name="efeitos" value="${e.id}" ${marcados.includes(e.id) ? 'checked' : ''}><span>${esc(e.nome)}</span></label>`).join('');
}

const marcadosNoForm = nome => $$(`#form-magia [name="${nome}"]:checked`).map(c => c.value);

function abrirFormMagia(m) {
  const form = $('#form-magia');
  form.reset();
  magiaEditada = m ? m.id : null;
  $('#t-dlg-magia').textContent = m ? 'Editar magia' : 'Criar magia';
  if (m) {
    for (const c of ['nome', 'visual', 'efeito', 'formula', 'fixo', 'complementar', 'custo', 'limite', 'periodo', 'restricao']) {
      form.elements[c].value = m[c];
    }
    $$('#form-tipos input').forEach(c => { c.checked = m.tipos.includes(c.value); });
  }
  desenharFormEfeitos(m ? m.efeitos : []);
  atualizarPrevia();
  $('#dlg-magia').showModal();
  $('#dlg-magia').scrollTop = 0;
}

function atualizarPrevia() {
  const f = $('#form-magia').elements;
  const previa = $('#previa-dados');
  try {
    const r = limitesDaRolagem(f.formula.value, numeroDoCampo(f.fixo), numeroDoCampo(f.complementar));
    f.formula.setCustomValidity('');
    previa.textContent = r.temDados
      ? `O resultado vai de ${r.minimo} a ${r.maximo}. O fixo passa do máximo do dado, o complementar não.`
      : 'Deixe vazio se a magia não rola dados.';
  } catch (erro) {
    f.formula.setCustomValidity(erro.message);
    previa.textContent = erro.message;
  }
}

function salvarMagia() {
  const f = $('#form-magia').elements;
  const antiga = ficha.magias.find(m => m.id === magiaEditada);
  const limite = numeroDoCampo(f.limite);
  const magia = {
    id: antiga ? antiga.id : novoId(),
    nome: f.nome.value.trim(),
    tipos: marcadosNoForm('tipos'),
    visual: f.visual.value,
    efeito: f.efeito.value,
    efeitos: marcadosNoForm('efeitos'),
    formula: f.formula.value.trim(),
    fixo: numeroDoCampo(f.fixo),
    complementar: numeroDoCampo(f.complementar),
    custo: numeroDoCampo(f.custo),
    limite,
    usados: antiga ? Math.min(antiga.usados, limite) : 0,
    periodo: f.periodo.value,
    restricao: f.restricao.value.trim()
  };
  if (antiga) ficha.magias[ficha.magias.indexOf(antiga)] = magia;
  else ficha.magias.push(magia);
  desenharMagias();
  mudou();
}

function abrirFormEfeito(e) {
  const form = $('#form-efeito');
  form.reset();
  efeitoEditado = e ? e.id : null;
  $('#t-dlg-efeito').textContent = e ? 'Editar efeito' : 'Criar efeito';
  if (e) for (const c of ['nome', 'descricao', 'duracao']) form.elements[c].value = e[c];
  $('#dlg-efeito').showModal();
}

function salvarEfeito() {
  const f = $('#form-efeito').elements;
  const dados = { nome: f.nome.value.trim(), descricao: f.descricao.value.trim(), duracao: f.duracao.value.trim() };
  const antigo = ficha.efeitos.find(e => e.id === efeitoEditado);
  if (antigo) {
    Object.assign(antigo, dados);
  } else {
    const novo = { id: novoId(), ...dados };
    ficha.efeitos.push(novo);
    // Criado de dentro da magia: já entra marcado nela.
    if ($('#dlg-magia').open) desenharFormEfeitos([...marcadosNoForm('efeitos'), novo.id]);
  }
  desenharEfeitos();
  desenharMagias();
  mudou();
}

/* ---------- Rolagens ---------- */

function mostrarResultado(titulo, total, frase, conta) {
  const caixa = $('#resultado');
  caixa.innerHTML = `
    ${orbe()}
    <div>
      <p class="resultado-titulo">${esc(titulo)}</p>
      <p class="resultado-total">${esc(total)}</p>
      ${frase ? `<p class="resultado-frase">${esc(frase)}</p>` : ''}
      ${conta ? `<p class="resultado-conta">${esc(conta)}</p>` : ''}
    </div>
    <button type="button" class="passo" data-acao="fechar-resultado" aria-label="Fechar resultado">×</button>`;
  caixa.hidden = false;
}

function testarAtributo(id) {
  const atributo = REGRAS.atributos.find(a => a.id === id);
  const valor = ficha.atributos[id];
  const teste = REGRAS.testes[valor];
  const dado = rolarDado(20);
  const [, frase] = teste.faixas.find(([ate]) => dado <= ate);
  mostrarResultado(`Teste de ${atributo.nome}`, dado, frase, `1d20 com ${atributo.nome} ${valor}: ${teste.nome}`);
}

function rolarMagia(m) {
  if (!m.formula) {
    mostrarResultado('Magia conjurada', m.nome, '', '');
    return;
  }
  const r = rolarFormula(m.formula, m.fixo, m.complementar);
  const conta = r.grupos.map(g => `${g.qtd}d${g.lados} [${g.valores.join(', ')}]`);
  if (r.complementar && r.grupos.length) {
    conta.push(`${r.complementarUsado} complementar${r.complementarUsado < r.complementar ? ` (de ${r.complementar}, parou no teto ${r.teto})` : ''}`);
  }
  let texto = conta.join(' + ');
  if (r.fixo) texto += ` ${r.fixo > 0 ? '+' : '−'} ${Math.abs(r.fixo)} fixo`;
  mostrarResultado(m.nome, r.total, '', texto);
}

function conjurar(m) {
  const mana = ficha.status.mana;
  if (m.limite && m.usados >= m.limite) {
    avisar(`${m.nome} já gastou todos os usos deste ${m.periodo === 'sessão' ? 'período' : m.periodo}.`);
    return;
  }
  if (m.custo > mana.atual) {
    avisar(`Falta mana: ${m.nome} custa ${m.custo} e você tem ${mana.atual}.`);
    return;
  }
  if (m.custo || m.limite) {
    mana.atual -= m.custo;
    if (m.limite) m.usados++;
    desenharRecursos();
    desenharMagias();
    $(`#lista-magias [data-id="${m.id}"] [data-acao="conjurar"]`).focus({ preventScroll: true });
    mudou();
  }
  rolarMagia(m);
}

/* ---------- Ações dos botões ---------- */

const magiaDo = b => ficha.magias.find(m => m.id === b.closest('[data-id]').dataset.id);
const efeitoDo = b => ficha.efeitos.find(e => e.id === b.closest('[data-id]').dataset.id);

const acoes = {
  nova() { if (podeDescartar()) trocarFicha(fichaNova(), false); },
  abrir() { $('#arquivo-ficha').click(); },
  baixar() {
    baixarFicha(ficha);
    pendente = false;
    salvarRascunhoAgora();
  },
  retrato() { $('#arquivo-retrato').click(); },
  'tirar-retrato'() { ficha.retrato = ''; desenharRetrato(); $('#retrato').focus(); mudou(); },

  'mudar-atributo'(b) {
    if (b.getAttribute('aria-disabled') === 'true') return;
    ficha.atributos[b.closest('.atributo').dataset.atributo] += Number(b.dataset.valor);
    desenharAtributos();
    mudou();
  },
  'testar-atributo'(b) { testarAtributo(b.closest('.atributo').dataset.atributo); },

  tema(b) { usarTema(b.dataset.tema); },
  pagina(b) { mostrarPagina(b.dataset.pagina, true); },

  'aba-lore'(b) {
    $$('[data-acao="aba-lore"]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#lore-historia').hidden = b.dataset.aba !== 'historia';
    $('#lore-personalidade').hidden = b.dataset.aba !== 'personalidade';
  },
  'novo-capitulo'() {
    const c = { id: novoId(), titulo: `Capítulo ${ficha.lore.capitulos.length + 1}`, texto: '' };
    ficha.lore.capitulos.push(c);
    capituloAberto = c.id;
    escrevendo = true;
    desenharCapitulos();
    desenharCapitulo();
    $('#cap-titulo').select();
    mudou();
  },
  'abrir-capitulo'(b) {
    capituloAberto = b.dataset.id;
    escrevendo = !capituloAtual().texto;
    desenharCapitulos();
    desenharCapitulo();
    $('#lista-capitulos [aria-current]').focus();
  },
  'alternar-escrita'() {
    escrevendo = !escrevendo;
    desenharCapitulo();
    if (escrevendo) $('#cap-texto').focus();
    else $('[data-acao="alternar-escrita"]').focus();
  },
  'mover-capitulo'(b) {
    const caps = ficha.lore.capitulos;
    const de = caps.indexOf(capituloAtual());
    const para = de + Number(b.dataset.valor);
    [caps[de], caps[para]] = [caps[para], caps[de]];
    desenharCapitulos();
    desenharCapitulo();
    ($(`[data-acao="mover-capitulo"][data-valor="${b.dataset.valor}"]:not(:disabled)`) || $('[data-acao="alternar-escrita"]')).focus();
    mudou();
  },
  'apagar-capitulo'() {
    const c = capituloAtual();
    if (!confirm(`Apagar "${c.titulo || 'Sem título'}"?`)) return;
    const caps = ficha.lore.capitulos;
    const i = caps.indexOf(c);
    caps.splice(i, 1);
    capituloAberto = (caps[i] || caps[i - 1])?.id ?? null;
    escrevendo = false;
    desenharCapitulos();
    desenharCapitulo();
    mudou();
  },

  info(b) {
    fecharDicas(b);
    b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
  },
  ajustar(b) {
    const caixa = b.closest('.status');
    const r = ficha.status[caixa.dataset.status];
    const quanto = numeroDoCampo(caixa.querySelector('[data-quanto]'), 1);
    r.atual = Math.min(r.max, Math.max(0, r.atual + quanto * Number(b.dataset.valor)));
    desenharRecursos();
    mudou();
  },
  'novo-round'() {
    const s = ficha.status;
    const manteve = s.posturaAbalada;
    if (!manteve) s.postura.atual = s.postura.max;
    s.posturaAbalada = false;
    ficha.magias.forEach(m => { if (m.periodo === 'round') m.usados = 0; });
    desenharRecursos();
    desenharMagias();
    mudou();
    avisar(manteve ? 'Novo round. A postura não resetou.' : 'Novo round. A postura voltou ao início.');
  },
  'nova-resistencia'() {
    ficha.status.resistencias.push({ id: novoId(), tipo: '', valor: 0 });
    desenharResistencias();
    $('#resistencias > :last-child input').focus();
    mudou();
  },
  'apagar-resistencia'(b) {
    const id = b.closest('[data-id]').dataset.id;
    ficha.status.resistencias = ficha.status.resistencias.filter(r => r.id !== id);
    desenharResistencias();
    $('[data-acao="nova-resistencia"]').focus();
    mudou();
  },

  'aba-magias'(b) {
    $('#pagina-magias').dataset.aba = b.dataset.aba;
    $$('[data-acao="aba-magias"]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#corpo-magias').hidden = b.dataset.aba !== 'magias';
    $('#corpo-efeitos').hidden = b.dataset.aba !== 'efeitos';
  },
  'nova-magia'() { abrirFormMagia(null); },
  'editar-magia'(b) { abrirFormMagia(magiaDo(b)); },
  'apagar-magia'(b) {
    const m = magiaDo(b);
    if (!confirm(`Apagar a magia "${m.nome}"?`)) return;
    ficha.magias = ficha.magias.filter(x => x !== m);
    desenharMagias();
    mudou();
  },
  recarregar(b) { magiaDo(b).usados = 0; desenharMagias(); mudou(); },
  conjurar(b) { conjurar(magiaDo(b)); },
  'so-rolar'(b) { rolarMagia(magiaDo(b)); },

  'novo-efeito'() { abrirFormEfeito(null); },
  'editar-efeito'(b) { abrirFormEfeito(efeitoDo(b)); },
  'apagar-efeito'(b) {
    const e = efeitoDo(b);
    if (!confirm(`Apagar o efeito "${e.nome}"? Ele também sai das magias que o usam.`)) return;
    ficha.efeitos = ficha.efeitos.filter(x => x !== e);
    ficha.magias.forEach(m => { m.efeitos = m.efeitos.filter(id => id !== e.id); });
    desenharEfeitos();
    desenharMagias();
    mudou();
  },

  'fechar-dialogo'(b) { b.closest('dialog').close(); },
  'fechar-resultado'() { $('#resultado').hidden = true; }
};

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao || botao.dataset.acao !== 'info') fecharDicas();
  if (botao) acoes[botao.dataset.acao](botao);
});

document.addEventListener('keydown', evento => { if (evento.key === 'Escape') fecharDicas(); });

/* ---------- Digitação ---------- */

document.addEventListener('input', ({ target: c }) => {
  if (c.dataset.campo && c.type !== 'number') {
    por(c.dataset.campo, c.value);
    if (c.dataset.campo === 'nome') mostrarTitulo();
    mudou();
  } else if (c.id === 'cap-titulo') {
    capituloAtual().titulo = c.value;
    desenharCapitulos();
    mudou();
  } else if (c.id === 'cap-texto') {
    capituloAtual().texto = c.value;
    mudou();
  } else if (c.dataset.resistencia === 'tipo') {
    ficha.status.resistencias.find(r => r.id === c.closest('[data-id]').dataset.id).tipo = c.value;
    mudou();
  } else if (c.closest('#form-magia')) {
    atualizarPrevia();
  }
});

// Números só valem quando a pessoa termina de digitar, para "15" não passar por "1".
document.addEventListener('change', ({ target: c }) => {
  if (c.dataset.campo && c.type === 'number') {
    por(c.dataset.campo, numeroDoCampo(c, pegar(c.dataset.campo)));
    c.value = pegar(c.dataset.campo);
    desenharAtributos();
    mudou();
  } else if (c.dataset.recurso) {
    const r = ficha.status[c.closest('.status').dataset.status];
    if (c.dataset.recurso === 'max') {
      const cheio = r.atual === r.max;
      r.max = numeroDoCampo(c, r.max);
      r.atual = cheio ? r.max : Math.min(r.atual, r.max);
    } else {
      r.atual = Math.min(numeroDoCampo(c, r.atual), r.max);
    }
    desenharRecursos();
    mudou();
  } else if (c.dataset.resistencia === 'valor') {
    const r = ficha.status.resistencias.find(x => x.id === c.closest('[data-id]').dataset.id);
    r.valor = numeroDoCampo(c, r.valor);
    c.value = r.valor;
    mudou();
  } else if (c.id === 'postura-abalada') {
    ficha.status.posturaAbalada = c.checked;
    mudou();
  } else if (c.id === 'arquivo-ficha' || c.id === 'arquivo-retrato') {
    const arquivo = c.files[0];
    c.value = '';
    if (arquivo) (c.id === 'arquivo-ficha' ? abrirArquivo : usarRetrato)(arquivo);
  }
});

$('#form-magia').addEventListener('submit', salvarMagia);
$('#form-efeito').addEventListener('submit', salvarEfeito);

// Soltar um .json em qualquer lugar da página abre a ficha.
document.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  abrirArquivo(e.dataTransfer.files[0]);
});

window.addEventListener('pagehide', salvarRascunhoAgora);
window.addEventListener('beforeunload', e => { if (pendente && !rascunhoOk) e.preventDefault(); });

/* ---------- Início ---------- */

function mostrarTitulo() {
  document.title = ficha.nome.trim() ? `${ficha.nome.trim()} · Ficha de RPG` : 'Ficha de RPG';
}

function desenharTudo() {
  preencherCampos();
  mostrarTitulo();
  desenharRetrato();
  desenharAtributos();
  desenharCapitulos();
  desenharCapitulo();
  desenharRecursos();
  desenharResistencias();
  desenharMagias();
  desenharEfeitos();
  mostrarSituacao();
}

criarTemas();
criarAtributos();
criarPersonalidade();
criarStatus();
criarMagiasFixo();
capituloAberto = ficha.lore.capitulos[0]?.id ?? null;
mostrarPagina('lore', false);
desenharTudo();
