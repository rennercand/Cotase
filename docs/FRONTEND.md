# Cotase: diretório de conexões locais

## Prioridade confirmada em 30/11/2026

Conectar quem procura produtos a fornecedores da região. O catálogo deve apresentar produtos, cidade, preços quando conhecidos e o canal público de contato. Busca automatizada de fornecedores e cadastro pelo WhatsApp são próximos trabalhos; não estão implementados neste redesign. Comparação de custos, frete, compras públicas e monetização são recursos secundários. Esta direção substitui o posicionamento anterior de comparador como pilar central.

## Origem do código

O site publicado na Vercel não correspondia à branch main. Os arquivos públicos da versão dpl_DE2GXS8R5UeV2mTPdYQ2EFYUagoC foram recuperados antes das alterações. O diretório, comparadores, dados e páginas de frete e agricultura familiar foram preservados. Nenhum contato ou preço novo foi inventado. O snapshot anterior pode ser usado para rollback na Vercel.

## Onde editar

- `cotacao-web/index.html`: textos e estrutura da página inicial.
- `cotacao-web/diretorio.css`: aparência do diretório, cores e regras para celular.
- `cotacao-web/comercio-ui.mjs`: busca, filtros, cartões e favoritos locais.
- `cotacao-web/data/comercio-local.json`: fornecedores, cidades, produtos e links públicos.
- `cotacao-web/data/precos-regionais.json`: registros de preços, com validade mantida em sete dias.
- `cotacao-web/data/anuncios.json`: anúncios recentes, com validação de idade mantida.
- `cotacao-web/style.css`: estilos compartilhados pelas ferramentas existentes.

Para adicionar um fornecedor, siga o formato dos registros em comercio-local.json. Use ID único e URL HTTPS pública confirmada. `contactUrl` é opcional; sem contato conhecido, o cartão abre o catálogo ou anúncio e informa isso no botão. `checkedOn` só deve mudar quando as fontes forem de fato conferidas.

Não publique dados de prospecção interna. Não transforme registro antigo de preço em promessa de disponibilidade. O campo `city` significa localização do fornecedor, não garantia de entrega.

## Execução local

`python -m http.server 8000 --bind 127.0.0.1 --directory cotacao-web`

Abra http://127.0.0.1:8000. Não há instalação npm nem etapa de build. Os favoritos usam localStorage e pertencem ao navegador, sem conta ou sincronização. Quando o armazenamento está indisponível, continuam funcionando apenas durante a sessão.

## Verificação desta entrega

Verificados no navegador: busca por morango em Piedade; dois resultados; filtro de produtores; salvar fornecedor; filtrar salvos; persistência depois de recarregar; abertura e fechamento dos detalhes; estado vazio e limpeza de filtros. Layout inspecionado em 1365 px e 390 px, sem transbordamento horizontal em 390 px ou 320 px. Console sem erros durante esses fluxos. Os links de contato foram preservados; nenhuma mensagem foi enviada.

O deploy deve incluir somente os assets públicos da aplicação. Não enviar AGENTS.md, dados internos, documentação ou testes no pacote público.
