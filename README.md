# System Design Studio

Uma aplicação local para praticar desafios de system design, desenhar soluções e exportá-las como diagramas Mermaid.

## Executar

É necessário Node.js 20.19 ou superior.

```sh
npm install
npm run dev
```

O Vite abre a aplicação no navegador e informa o endereço no terminal. Use `npm run build` para gerar a versão de produção e `npm test` para executar os testes.

A interface usa Tailwind CSS; os estilos específicos do React Flow e do Markdown ficam em `src/styles.css`.

Execute `npm run lint` para verificar o código com ESLint.

## Desafios e editor

- Adicione arquivos `.md` à pasta `challenges/`. O primeiro título de nível 1 é usado como título do desafio.
- Selecione um desafio e clique nos componentes da biblioteca para adicioná-los. Arraste os blocos e conecte o ponto da direita ao ponto da esquerda de outro bloco.
- Selecione um bloco ou conexão para alterar seu nome ou excluí-lo. Os blocos também têm propriedades editáveis com valores padrão, incluindo número de réplicas e características específicas de cada tipo. Desenhos salvos anteriormente recebem esses padrões automaticamente. O botão **Ver desafio** abre o enunciado.
- Cada bloco começa com limite estimado de 1.000 RPS por réplica e timeout de 1.000 ms; filas também têm limite inicial de 10.000 mensagens. São valores de referência editáveis, não limites aplicados pela aplicação.
- **Exportar Mermaid** mostra uma prévia e permite copiar o código ou baixar um arquivo `.mmd`. O Mermaid representa os componentes e conexões, não suas propriedades ou posições no canvas.
- O desenho é salvo automaticamente no armazenamento local do navegador, separado por nome de arquivo do desafio. Limpar os dados do navegador ou renomear o arquivo impede o acesso ao desenho salvo anteriormente.
