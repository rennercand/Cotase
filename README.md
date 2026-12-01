# Cotase

Conecta quem procura produtos a quem fornece em Ibiúna, Piedade, São Roque e Mairinque. O diretório mostra fornecedores, produtos, preços disponíveis e contatos públicos. Projeto independente da CandTech.

## Site

Site estático em cotacao-web. Busca por produto e cidade, filtros de produtores/lojas, contatos em destaque e favoritos locais. Comparação de cotações, frete e compras públicas são recursos secundários.

Execute: python -m http.server 8000 --bind 127.0.0.1 --directory cotacao-web

Abra http://127.0.0.1:8000. Para editar textos, visual e catálogo, consulte [FRONTEND](docs/FRONTEND.md). O projeto Vercel é cotase, com domínio https://cotase.vercel.app. A versão publicada anterior foi recuperada e incorporada ao código do diretório; detalhes em FRONTEND.md.

## Próximos passos

Bot para localizar fornecedores e WhatsApp para consultas, cadastro e atualização de produtos. Esses fluxos ainda não estão ativos. O objetivo do piloto é facilitar conexões reais entre 10–20 participantes; comparação avançada e monetização ficam para depois.

## Módulos existentes

- cotacao-robo: importação Python de referências de mercado, ainda experimental para fonte real.
- cotase-leads: prospecção interna, com saídas privadas. Não publica listas nem envia mensagens.
- Os módulos e dados demonstrativos antigos são mantidos separadamente; não são usados como ofertas reais no diretório.

## Testes

node --test cotacao-web/tests/*.test.mjs

python -m unittest discover -s cotacao-robo -v

python -m unittest discover -s cotase-leads -v

Consulte [TESTES](docs/TESTES.md) e [SEGURANÇA](docs/SEGURANCA.md). Valide fontes, unidades e validade antes de publicar preços. Não alterar CandTech.
