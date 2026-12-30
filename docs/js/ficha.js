// Formato da ficha: criar, conferir o que vem de um .json e guardar rascunho no navegador.

const FORMATO = 'ficha-rpg';
const CHAVE_RASCUNHO = 'ficha-rpg:rascunho';

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function fichaNova() {
  return conferirFicha({ formato: FORMATO });
}

// Recebe qualquer objeto e devolve uma ficha completa e segura: campo que falta ou
// está errado ganha o valor padrão, para um .json editado à mão não quebrar a página.
function conferirFicha(bruta) {
  if (!bruta || typeof bruta !== 'object' || bruta.formato !== FORMATO) {
    throw new Error('Este arquivo não é uma ficha criada aqui.');
  }

  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const lista = v => (Array.isArray(v) ? v.map(obj) : []);
  const texto = v => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
  const inteiro = (v, padrao, min, max) => {
    const n = v === '' || v === null || v === undefined ? NaN : Math.trunc(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao;
  };

  const usados = new Set();
  const id = v => {
    const bom = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !usados.has(v) ? v : novoId();
    usados.add(bom);
    return bom;
  };

  const status = obj(bruta.status);
  const lore = obj(bruta.lore);
  const atributos = obj(bruta.atributos);

  const ficha = {
    formato: FORMATO,
    versao: 1,
    nome: texto(bruta.nome),
    idade: texto(bruta.idade),
    level: inteiro(bruta.level, 1, 0, 9999),
    retrato: /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(bruta.retrato) ? bruta.retrato : '',
    lore: {
      capitulos: lista(lore.capitulos).map(c => ({ id: id(c.id), titulo: texto(c.titulo), texto: texto(c.texto) })),
      personalidade: {}
    },
    status: {},
    atributos: { pontos: inteiro(atributos.pontos, REGRAS.pontosDeAtributo, 0, 20) },
    efeitos: lista(bruta.efeitos).map(e => ({
      id: id(e.id), nome: texto(e.nome), descricao: texto(e.descricao), duracao: texto(e.duracao)
    })),
    magias: []
  };

  for (const p of REGRAS.personalidade) {
    ficha.lore.personalidade[p.id] = texto(obj(lore.personalidade)[p.id]);
  }
  for (const s of REGRAS.status) {
    if (s.recurso) {
      const r = obj(status[s.id]);
      const max = inteiro(r.max, REGRAS.recursoInicial, 0, 99999);
      ficha.status[s.id] = { atual: inteiro(r.atual, max, 0, max), max };
    } else {
      ficha.status[s.id] = inteiro(status[s.id], 0, -9999, 99999);
    }
  }
  ficha.status.posturaAbalada = status.posturaAbalada === true;
  ficha.status.resistencias = lista(status.resistencias).map(r => ({
    id: id(r.id), tipo: texto(r.tipo), valor: inteiro(r.valor, 0, -9999, 99999)
  }));
  for (const a of REGRAS.atributos) {
    ficha.atributos[a.id] = inteiro(atributos[a.id], 0, 0, REGRAS.atributoMaximo);
  }

  const efeitosQueExistem = new Set([...REGRAS.efeitosNormais, ...ficha.efeitos].map(e => e.id));
  const tiposQueExistem = new Set(REGRAS.tiposDeMagia.map(t => t.id));
  const escolhidos = (v, existem) => (Array.isArray(v) ? [...new Set(v)].filter(x => existem.has(x)) : []);

  ficha.magias = lista(bruta.magias).map(m => {
    let formula = texto(m.formula);
    try { lerFormula(formula); } catch { formula = ''; }
    const limite = inteiro(m.limite, 0, 0, 999);
    return {
      id: id(m.id),
      nome: texto(m.nome),
      tipos: escolhidos(m.tipos, tiposQueExistem),
      visual: texto(m.visual),
      efeito: texto(m.efeito),
      efeitos: escolhidos(m.efeitos, efeitosQueExistem),
      formula,
      fixo: inteiro(m.fixo, 0, -999, 999),
      complementar: inteiro(m.complementar, 0, 0, 999),
      custo: inteiro(m.custo, 0, 0, 9999),
      limite,
      usados: inteiro(m.usados, 0, 0, limite),
      periodo: REGRAS.periodos.includes(m.periodo) ? m.periodo : REGRAS.periodos[0],
      restricao: texto(m.restricao)
    };
  });

  return ficha;
}

function nomeDoArquivo(ficha) {
  const nome = ficha.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `ficha-${nome || 'sem-nome'}.json`;
}

function baixarFicha(ficha) {
  const blob = new Blob([JSON.stringify(ficha, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = nomeDoArquivo(ficha);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

// O rascunho evita perder a ficha se a aba fechar. O arquivo oficial continua sendo o .json.
function guardarRascunho(ficha, pendente) {
  try {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ ficha, pendente }));
    return true;
  } catch {
    return false;
  }
}

function lerRascunho() {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO));
    return r ? { ficha: conferirFicha(r.ficha), pendente: r.pendente === true } : null;
  } catch {
    return null;
  }
}
