// Regras do sistema. Para mudar textos, atributos ou efeitos, edite só este arquivo.
const REGRAS = {
  pontosDeAtributo: 5,
  atributoMaximo: 4,

  atributos: [
    { id: 'inteligencia', nome: 'Inteligência' },
    { id: 'reflexo', nome: 'Reflexo' },
    { id: 'destreza', nome: 'Destreza' },
    { id: 'forca', nome: 'Força' },
    { id: 'presenca', nome: 'Presença' }
  ],

  // Teste de atributo no d20. Cada faixa é [até este número, resultado].
  // A posição na lista é o valor do atributo (0 a 4).
  testes: [
    { nome: 'você é ruim, melhore', faixas: [[1, 'Falha crítica'], [8, 'Falha'], [13, 'Não acontece nada'], [16, 'Acontece o que é para acontecer'], [19, 'Acontece algo a mais'], [20, 'Crítico: seu dano dobra']] },
    { nome: 'normal', faixas: [[1, 'Falha crítica'], [5, 'Falha'], [10, 'Não acontece nada'], [15, 'Acontece o que é para acontecer'], [19, 'Acontece algo a mais'], [20, 'Crítico: seu dano dobra']] },
    { nome: 'curso profissionalizante', faixas: [[1, 'Falha crítica'], [3, 'Falha'], [8, 'Não acontece nada'], [12, 'Acontece o que é para acontecer'], [19, 'Acontece algo a mais'], [20, 'Crítico: seu dano dobra']] },
    { nome: 'nasceu com talento', faixas: [[1, 'Falha crítica'], [3, 'Falha'], [6, 'Não acontece nada'], [10, 'Acontece o que é para acontecer'], [19, 'Acontece algo a mais'], [20, 'Crítico: seu dano dobra']] },
    { nome: 'nasceu virado pra lua', faixas: [[1, 'Falha crítica'], [2, 'Não acontece nada'], [5, 'Acontece o que é para acontecer'], [18, 'Acontece algo a mais'], [19, 'Crítico: seu dano dobra'], [20, 'Super crítico']] }
  ],

  // recurso: true = tem valor atual e máximo. A ordem define as duas fileiras de 3.
  status: [
    { id: 'vida', nome: 'Vida', recurso: true, zerado: 'Morto', info: 'Simples: ao zerar, você morre.' },
    { id: 'postura', nome: 'Postura', recurso: true, zerado: 'Vulnerável ou desmaiado', info: 'Todo round a postura reseta e volta ao valor do início, a menos que você tenha sofrido um ataque, se sacrificado ou esteja sob alguma condição externa. Quando zera, você fica vulnerável ou desmaiado.' },
    { id: 'mana', nome: 'Mana', recurso: true, zerado: 'Sem mana', info: 'A energia que possibilita todas as magias.' },
    { id: 'forca', nome: 'Força', info: 'Refere-se a todas as valências físicas: força, golpes e etc.' },
    { id: 'velocidade', nome: 'Velocidade', info: 'Refere-se a todas as ações que você precise fazer rápido: correr, esquivar, iniciativa e etc.' },
    { id: 'resistencia', nome: 'Resistência', info: 'Não é a resistência física, que se encaixa em força, e sim a resistência a algum tipo de dano: dano de fogo e etc.' }
  ],
  recursoInicial: 10,

  personalidade: [
    { id: 'tracos', nome: 'Traços', dica: 'Como as pessoas descrevem você' },
    { id: 'gosta', nome: 'Gosta de', dica: 'Comidas, lugares, manias' },
    { id: 'naoGosta', nome: 'Não gosta de', dica: 'O que tira você do sério' },
    { id: 'objetivos', nome: 'Objetivos', dica: 'O que você quer conquistar' },
    { id: 'medos', nome: 'Medos', dica: 'O que faz você recuar' },
    { id: 'jeito', nome: 'Jeito de falar', dica: 'Bordões, sotaque, tom' }
  ],

  tiposDeMagia: [
    { id: 'invocacao', nome: 'Invocação', info: 'A magia começa dentro da pessoa e vai para fora.' },
    { id: 'evocacao', nome: 'Evocação', info: 'A magia já começa de fora.' },
    { id: 'selos', nome: 'Selos', info: 'Serve para selar magias e marcas dentro da quarta dimensão.' }
  ],

  periodos: ['round', 'combate', 'dia', 'sessão'],

  efeitosNormais: [
    { id: 'n-queimando', nome: 'Queimando', descricao: 'Sofre dano de fogo no começo de cada round.' },
    { id: 'n-sangrando', nome: 'Sangrando', descricao: 'Perde vida a cada round até ser tratado.' },
    { id: 'n-envenenado', nome: 'Envenenado', descricao: 'Sofre dano de veneno e fica enfraquecido.' },
    { id: 'n-congelado', nome: 'Congelado', descricao: 'Não consegue se mover.' },
    { id: 'n-atordoado', nome: 'Atordoado', descricao: 'Perde a próxima ação.' },
    { id: 'n-lento', nome: 'Lento', descricao: 'A velocidade cai pela metade.' },
    { id: 'n-cego', nome: 'Cego', descricao: 'Não enxerga os alvos.' },
    { id: 'n-vulneravel', nome: 'Vulnerável', descricao: 'Está com a guarda aberta, como quando a postura zera.' },
    { id: 'n-desmaiado', nome: 'Desmaiado', descricao: 'Fica inconsciente.' }
  ]
};
