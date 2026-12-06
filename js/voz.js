// Tela "Voz do site": escolher, testar e ajustar a voz alemã (grátis, do próprio aparelho).
import { h, icone, toast, aoSair } from './ui.js';
import { listarVozes, definirVoz, vozAtual, vozEscolhida, definirRitmo, ritmoAtual, RITMOS, falar, temAudio, aoMudarVozes } from './audio.js';

const EXEMPLO = 'Guten Morgen! Ich heiße Anna und komme aus Berlin. Wie geht es dir heute?';

function sistema() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return {
    ios,
    mac: /Macintosh/.test(ua) && !ios,
    android: /Android/.test(ua),
    edge: /Edg\//.test(ua),
    chrome: /Chrome\//.test(ua) && !/Edg\//.test(ua),
    safari: /Safari\//.test(ua) && !/Chrome\/|Chromium|Edg\//.test(ua),
  };
}

export function telaVoz(view) {
  const lista = h('div', { class: 'lista-vozes' });
  const auto = h('button', { class: 'btn fantasma peq', type: 'button', style: 'margin-top:10px' }, 'Escolher automaticamente');
  const so = sistema();

  function desenhar() {
    const vozes = listarVozes();
    const atual = vozAtual();
    auto.style.display = vozEscolhida() ? '' : 'none';
    if (!temAudio()) { lista.replaceChildren(h('p', { class: 'sub' }, 'Este navegador não tem voz sintetizada.')); return; }
    if (!vozes.length) {
      lista.replaceChildren(h('p', { class: 'sub' }, 'Nenhuma voz alemã encontrada neste aparelho. Veja abaixo como instalar uma (é grátis).'));
      return;
    }
    lista.replaceChildren(...vozes.map(x => {
      const tocar = h('button', { class: 'btn-icone', type: 'button', title: 'Testar', 'aria-label': 'Testar ' + x.nome }, icone('som', 18));
      tocar.onclick = (e) => { e.stopPropagation(); falar(EXEMPLO, { voz: x.voz, botao: tocar }); };
      const linha = h('button', { class: 'voz-linha' + (x.uri === atual ? ' ativa' : ''), type: 'button' },
        h('span', { class: 'voz-marca' }, x.uri === atual ? '●' : '○'),
        h('span', { class: 'voz-nome' }, x.nome, h('span', { class: 'pequeno sub' }, ' ' + x.regiao)),
        h('span', { class: 'tag' + (x.pontos >= 20 ? ' forte' : '') }, x.rotulo),
        tocar);
      linha.onclick = () => { definirVoz(x.uri); desenhar(); falar(EXEMPLO, { voz: x.voz }); toast(`Voz escolhida: ${x.nome}`); };
      return linha;
    }));
  }

  const ritmos = h('div', { class: 'linha-botoes' });
  function desenharRitmos() {
    ritmos.replaceChildren(...RITMOS.map(r => {
      const b = h('button', { class: 'btn peq ' + (ritmoAtual() === r.valor ? '' : 'fantasma'), type: 'button' }, r.nome);
      b.onclick = () => { definirRitmo(r.valor); desenharRitmos(); falar(EXEMPLO); };
      return b;
    }));
  }

  auto.onclick = () => { definirVoz(null); desenhar(); toast('Voltou para a escolha automática'); };
  desenhar(); desenharRitmos();
  aoSair(aoMudarVozes(desenhar));

  const melhor = listarVozes()[0];
  const semBoa = !melhor || melhor.pontos < 20;

  const passos = [];
  if (so.mac) passos.push(h('div', { class: 'painel' },
    h('h3', {}, 'No Mac (recomendado: Safari)'),
    h('ol', { class: 'passos' },
      h('li', {}, 'Abra ', h('b', {}, 'Ajustes do Sistema → Acessibilidade → Conteúdo Falado'), '.'),
      h('li', {}, 'Em ', h('b', {}, 'Voz do Sistema'), ', clique em ', h('b', {}, 'Gerenciar Vozes…'), '.'),
      h('li', {}, 'Procure ', h('b', {}, 'Alemão'), ' e baixe ', h('b', {}, 'Anna (Premium)'), ' ou ', h('b', {}, 'Petra / Helena / Markus / Yannick (Premium ou Melhorada)'), '.'),
      h('li', {}, 'Feche e abra o navegador de novo. Volte aqui e escolha a voz nova.')),
    h('p', { class: 'pequeno sub', style: 'margin:0' }, 'No Safari as vozes Premium aparecem com certeza. No Chrome do Mac às vezes não aparecem: use o Safari ou o Edge.')));
  if (so.ios) passos.push(h('div', { class: 'painel' },
    h('h3', {}, 'No iPhone / iPad'),
    h('ol', { class: 'passos' },
      h('li', {}, 'Abra ', h('b', {}, 'Ajustes → Acessibilidade → Conteúdo Falado → Vozes'), '.'),
      h('li', {}, 'Toque em ', h('b', {}, 'Alemão'), ' e baixe ', h('b', {}, 'Anna (Premium)'), ' ou outra Premium/Melhorada.'),
      h('li', {}, 'Feche o Safari por completo e abra o site de novo.'))));
  if (so.android) passos.push(h('div', { class: 'painel' },
    h('h3', {}, 'No Android'),
    h('ol', { class: 'passos' },
      h('li', {}, 'Abra ', h('b', {}, 'Configurações → Acessibilidade → Saída de conversão de texto em voz'), '.'),
      h('li', {}, 'No mecanismo do Google, baixe os dados de voz do ', h('b', {}, 'alemão (Alemanha)'), ' e escolha uma voz de alta qualidade.'))));
  passos.push(h('div', { class: 'painel' },
    h('h3', {}, 'A voz mais natural de todas: navegador Microsoft Edge'),
    h('p', {}, 'O Edge (grátis, para Mac, Windows, iPhone e Android) traz vozes neurais da Microsoft, como ', h('b', {}, 'Katja, Amala, Conrad, Killian e Seraphina'), '. Elas soam quase humanas. Basta abrir este site no Edge e escolher uma voz marcada como ', h('b', {}, 'Natural'), '.'),
    h('p', { class: 'pequeno sub', style: 'margin:0' }, 'Essas vozes precisam de internet. No iPhone o Edge usa as vozes da Apple, então lá vale baixar a Premium.')));

  view.append(
    h('a', { class: 'btn fantasma peq', href: '#/progresso', style: 'margin-bottom:16px' }, icone('voltar', 16), 'Voltar'),
    h('div', { class: 'eyebrow' }, 'Áudio'),
    h('h1', {}, 'Voz do site'),
    h('p', { class: 'sub' }, 'O site usa as vozes grátis do seu aparelho. Algumas são robóticas, outras são muito naturais. Toque no alto-falante para ouvir e na linha para escolher.'),
    semBoa ? h('div', { class: 'painel aviso' }, h('b', {}, 'Dica: '), 'neste aparelho só há vozes básicas. Instalar uma voz Premium ou usar o Edge melhora muito a pronúncia e o ritmo das frases (passo a passo abaixo).') : null,
    h('div', { class: 'secao' }, h('h2', {}, 'Vozes alemãs neste aparelho'), lista,
      auto),
    h('div', { class: 'secao' }, h('h2', {}, 'Ritmo da fala'),
      h('p', { class: 'pequeno sub' }, '"Natural" é o ritmo de uma conversa calma. O botão "lento" das frases continua mais devagar.'), ritmos),
    h('div', { class: 'secao' }, h('h2', {}, 'Como ter uma voz mais natural (grátis)'), ...passos),
  );
}
