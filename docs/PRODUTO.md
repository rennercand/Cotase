# Cotase — inteligência de compras B2B

> Direção atual (30/11/2026): o pilar central é conectar compradores e fornecedores, com busca, produtos, preços disponíveis e contato. Comparação e frete são secundários. Veja docs/FRONTEND.md na raiz do repositório; essa direção prevalece sobre as prioridades anteriores abaixo.


**Posicionamento:** A Cotase encontra a maneira mais econômica de abastecer seu negócio. Comparador de custo efetivo entre fornecedores, com rede comercial como consequência; não ERP, marketplace genérico ou dropshipping. Independente da CandTech.

## Hipótese a validar
Compradores regionais perdem tempo comparando ofertas heterogêneas e podem economizar incluindo frete, pedido mínimo e condições. A existência de concorrentes não prova saturação, mas não há evidência de lacuna ainda. Validar com 10 fornecedores, 15 compradores, 5 catálogos autorizados e 3–5 compras reais; medir tempo economizado, economia confirmada e recompra. Até R$100 de investimento inicial como referência de experimento. Começar hortifruti, farinha e embalagens no eixo São Roque–Mairinque–Ibiúna–Piedade.

## Regras de produto
- Referência de mercado (Conab etc.) NÃO é oferta disponível. Dados de compras públicas e índices também são tipos distintos.
- Oferta comercial: fornecedor, produto padronizado, especificação/variedade/qualidade, unidade e embalagem, valor, estoque, quantidade mínima e múltiplos, condição de pagamento, validade, destino atendido, frete, tributos/encargos, desconto e origem autorizada. Mostrar atualização e validade. Nunca converter caixa em kg sem fator comprovado.
- Custo total = quantidade de embalagens necessárias × preço por embalagem − desconto aplicável + frete + encargos/tributos não incluídos. Mostrar excedente comprado. Valor desconhecido não é zero; oferta incompleta em seção separada, sem selo de menor custo. Só comparar equivalentes e condições comerciais compatíveis. Empate explícito; patrocínio não interfere.
- No MVP estático o comprador informa quantidade inteira em unidade base; a comparação é por fornecedor individual e usa dados de demonstração separados. Preço em centavos inteiros. Não presume equivalência sem productId padronizado. Não suporta ainda pagamentos parcelados, conversão de unidade, preço escalonado, cotação vinculante, impostos por destino ou otimização de carrinho.
- Próxima etapa: lista de compras multi-item, custo por fornecedor e por pedido dividido, frete por cesta, pedido mínimo monetário, capacidade e descontos por volume; comparar soluções viáveis e sinalizar quando a busca for heurística. Usar cálculo servidor, revalidar antes de negociar.
- Alertas de preço, cadastro assistido e solicitação de orçamento; contato autorizado. O site pode funcionar com referências antes de ter ofertas, mas não apresentar comparações fictícias como reais.
- Monetização após validação: anúncio patrocinado identificado, CPC válido ou lead qualificado alternativo, destaque; busca orgânica grátis. Sem venda de dados pessoais, sem intermediação inicial.

## Métricas
Percentual de buscas com pelo menos duas ofertas válidas e comparáveis; idade das ofertas; economia confirmada após compra; tempo de cotação; retorno de compradores; conversão de demanda em proposta e compra; receita por anunciante e custo de aquisição. Não confundir leads potenciais com compradores reais.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.

