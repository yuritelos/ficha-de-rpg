// Motor de rolagem: notação XdY, bônus fixo e bônus complementar.

function rolarDado(lados) {
  return 1 + Math.floor(Math.random() * lados);
}

// "2d12 + 1d20 + 4" -> { grupos: [{qtd: 2, lados: 12}, {qtd: 1, lados: 20}], fixo: 4 }
// Texto vazio devolve uma fórmula sem dados. Texto inválido lança um erro com a explicação.
function lerFormula(texto) {
  const limpo = String(texto || '').toLowerCase().replace(/\s+/g, '');
  const formula = { grupos: [], fixo: 0 };
  if (!limpo) return formula;

  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(limpo)) {
    throw new Error('Use o formato XdY, por exemplo 1d20 ou 2d12 + 1d20.');
  }
  for (const termo of limpo.match(/[+-]?[^+-]+/g)) {
    const negativo = termo.startsWith('-');
    const corpo = termo.replace(/^[+-]/, '');
    if (!corpo.includes('d')) {
      formula.fixo += (negativo ? -1 : 1) * Number(corpo);
      continue;
    }
    if (negativo) throw new Error('Dados não podem ser subtraídos.');
    const [q, l] = corpo.split('d');
    const qtd = q === '' ? 1 : Number(q);
    const lados = Number(l);
    if (qtd < 1 || qtd > 100) throw new Error('Role de 1 a 100 dados por vez.');
    if (lados < 2 || lados > 1000) throw new Error('O dado precisa ter de 2 a 1000 lados.');
    formula.grupos.push({ qtd, lados });
  }
  return formula;
}

// O complementar soma até o teto dos dados; o fixo soma depois e pode passar do teto.
function aplicarBonus(soma, teto, complementar, fixo) {
  return Math.min(soma + complementar, teto) + fixo;
}

function limitesDaRolagem(texto, fixo, complementar) {
  const f = lerFormula(texto);
  const menor = f.grupos.reduce((t, g) => t + g.qtd, 0);
  const teto = f.grupos.reduce((t, g) => t + g.qtd * g.lados, 0);
  return {
    temDados: f.grupos.length > 0,
    minimo: aplicarBonus(menor, teto, complementar, fixo + f.fixo),
    maximo: aplicarBonus(teto, teto, complementar, fixo + f.fixo)
  };
}

function rolarFormula(texto, fixo, complementar) {
  const f = lerFormula(texto);
  const grupos = f.grupos.map(g => ({
    ...g,
    valores: Array.from({ length: g.qtd }, () => rolarDado(g.lados))
  }));
  const soma = grupos.reduce((t, g) => t + g.valores.reduce((a, b) => a + b, 0), 0);
  const teto = grupos.reduce((t, g) => t + g.qtd * g.lados, 0);
  const fixoTotal = fixo + f.fixo;
  return {
    grupos, soma, teto,
    fixo: fixoTotal,
    complementarUsado: Math.min(complementar, teto - soma),
    complementar,
    total: aplicarBonus(soma, teto, complementar, fixoTotal)
  };
}
