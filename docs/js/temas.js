// Temas de cor. As cores de cada um ficam em css/estilo.css, em :root[data-tema="..."].
// Carrega no <head> para a página já abrir no tema certo, sem piscar.

const CHAVE_TEMA = 'ficha-rpg:tema';
const TEMAS = [
  { id: 'original', nome: 'Original', cores: ['#00a2e8', '#3f48cc', '#a349a4'] },
  { id: 'terracota', nome: 'Terracota', cores: ['#b54e2d', '#edd4b6', '#10263e'] },
  { id: 'tempestade', nome: 'Tempestade', cores: ['#fdd48e', '#0e1e37', '#2f7077'] },
  { id: 'abismo', nome: 'Abismo azul', cores: ['#0d110f', '#204a7a', '#3569a3'] }
];

function lerTema() {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    return TEMAS.some(t => t.id === salvo) ? salvo : 'original';
  } catch {
    return 'original';
  }
}

function usarTema(id) {
  document.documentElement.dataset.tema = id;
  try { localStorage.setItem(CHAVE_TEMA, id); } catch { /* sem armazenamento: vale só até fechar */ }
  marcarTema();
}

function marcarTema() {
  document.querySelectorAll('[data-acao="tema"]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.tema === document.documentElement.dataset.tema);
  });
}

function criarTemas() {
  document.querySelector('#temas').innerHTML = TEMAS.map(({ id, nome, cores: [a, b, c] }) => `
    <button type="button" class="tema" data-acao="tema" data-tema="${id}" title="Tema ${nome}" aria-label="Tema ${nome}">
      <i style="background:linear-gradient(90deg, ${a} 33.3%, ${b} 33.3% 66.6%, ${c} 66.6%)"></i>
    </button>`).join('');
  marcarTema();
}

document.documentElement.dataset.tema = lerTema();
