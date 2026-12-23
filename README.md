# Research Observatory

Painel que reúne publicações recentes de física teórica do arXiv, do INSPIRE-HEP
e do Crossref e as ordena por afinidade com um perfil de pesquisa.

## Ver o site no seu computador

Instale o [Node.js](https://nodejs.org/) 22.13 ou mais novo. Na pasta do
projeto, rode uma vez:

```bash
npm ci
```

Depois, sempre que quiser ver o site:

```bash
npm run dev
```

Abra <http://localhost:3000>. A página se atualiza sozinha quando você salva um
arquivo. Para parar, pressione Ctrl+C.

## Onde fica cada coisa

| Para mudar | Edite |
|---|---|
| Buscas, linhas de pesquisa, termos e pesos | `lib/content.ts` |
| Referências iniciais | `lib/content.ts` |
| Título, textos e filtros das páginas | `app/page.tsx` |
| Nomes no menu | `components/views.ts` |
| Cores | `app/styles/variables.css` |

## Mudar o perfil de pesquisa

Em `lib/content.ts`:

- `searchPhrases` e `crossrefQueries` definem o que é buscado nas bases.
- `topics` define as linhas de pesquisa. Cada termo encontrado em um trabalho
  soma o `weight` (peso) da linha, e o triplo se estiver no título.

Escreva os termos em inglês, em minúsculas e no singular. O plural já é
encontrado, e listar os dois contaria em dobro.

## Antes de publicar uma mudança

```bash
npm run build
```

Se o comando terminar sem erros, o site está pronto para ser enviado.

O site consulta as bases a cada visita, então precisa de uma hospedagem que rode
Node.js. O GitHub Pages não serve. Não é preciso senha nem chave de acesso.

A biblioteca e as preferências ficam só no navegador de cada pessoa.
