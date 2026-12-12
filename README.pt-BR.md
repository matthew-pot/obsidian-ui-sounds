[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh.md) | [한국어](README.ko.md) | [Español](README.es.md) | **Português (Brasil)**

# UI Sounds

Efeitos sonoros para as principais ações do Obsidian, assim como o Mac e o Windows tocam um som nos eventos do sistema.
O plugin traz seus próprios sons. Ele não usa os sons do sistema do seu computador.

| Ação | Ativada por padrão | Quando toca |
| --- | --- | --- |
| Criar | Sim | Ao criar uma nota ou pasta |
| Excluir | Sim | Ao mover uma nota ou pasta para a lixeira |
| Mover ou renomear | Sim | Ao arrastar um arquivo para outra pasta ou renomeá-lo |
| Concluir | Sim | Ao marcar uma caixa de seleção |
| Área de transferência | Sim | Ao copiar texto, um link ou uma referência de bloco |
| Inicialização | Sim | Ao abrir o cofre |
| Trocar de visualização | Não | Ao abrir uma nota ou trocar de aba |

Quando várias ações acontecem ao mesmo tempo (criar uma nota também a abre), só toca o som mais importante.
Prioridade: excluir, criar, mover ou renomear, concluir, área de transferência, trocar de visualização.

## Painel de sons

Clique no ícone de nota musical no canto inferior direito (na barra de status) para silenciar, mudar o volume, trocar o tema ou o som de cada ação sem abrir as configurações. Enquanto está silenciado, o ícone fica esmaecido e riscado.
Clique com o botão direito no ícone, ou use o botão de engrenagem do painel, para ir direto às configurações.
No celular, que não tem barra de status, use o comando **Abrir o painel de sons**. Também há um comando para silenciar ou reativar os sons.

## Configurações

- Silenciar tudo, volume geral e tema.
- Para cada ação: ligar ou desligar, som, ouvir, volume e um botão para voltar ao som do tema.
  Os sons que você escolher para uma ação continuam ao trocar de tema.
- Importe seus próprios áudios: MP3, WAV, M4A/AAC, FLAC ou WebM. Eles são convertidos para MP3, cortados em 3 segundos e salvos em uma pasta do cofre (`UI Sounds` por padrão), assim sincronizam com seus outros dispositivos.
  Arquivos AIFF e CAF não podem ser importados, incluindo os sons do sistema do macOS em `/System/Library/Sounds`. Converta-os primeiro para WAV, por exemplo:
  `afconvert -f WAVE -d LEI16 /System/Library/Sounds/Glass.aiff Glass.wav`
  Você é responsável por ter os direitos dos sons que importar.

## Temas

- Standard

## Idiomas

As configurações, o painel e os comandos seguem o idioma do Obsidian: inglês, japonês, chinês simplificado, chinês tradicional, coreano, francês, alemão, espanhol, português (Brasil), italiano, indonésio, turco, ucraniano, vietnamita e russo. Os demais idiomas aparecem em inglês.
As traduções, exceto inglês e japonês, são rascunhos feitos com IA. Sugestões são bem-vindas.

## Licenças

- O código está sob a licença MIT. **Ela não se aplica aos sons incluídos.**
- Os sons incluídos são do [Pixabay](https://pixabay.com/) e usados conforme a [Pixabay Content License](https://pixabay.com/service/license-summary/). Veja [sounds/CREDITS.md](sounds/CREDITS.md) para a fonte, o autor e a data de download de cada som.

## Desenvolvimento

```sh
npm install
npm run sounds -- "<pasta com os downloads originais>"   # converte os originais em sounds/ (macOS: usa afconvert)
npm run build
npm test
npm run lint
```

Os downloads originais não ficam neste repositório; só os arquivos convertidos de `sounds/`.
