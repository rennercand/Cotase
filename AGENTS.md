# Cotase

> Direção atual (30/11/2026): o pilar central é conectar compradores e fornecedores, com busca, produtos, preços disponíveis e contato. Comparação e frete são secundários. Veja docs/FRONTEND.md na raiz do repositório; essa direção prevalece sobre as prioridades anteriores abaixo.

Leia CONTEXTO_CODEX.md e os AGENTS.md de cada módulo. Não alterar CandTech nem outros repositórios. Manter dados fictícios sinalizados, fontes autorizadas, segredos fora do Git. Testar cada alteração. Priorizar a validação do CSV real e não automatizar a publicação até conferir licença e esquema. O site estático é um MVP, não um marketplace completo.

O módulo cotase-leads é interno: leia seu AGENTS.md, FONTES_LEADS.md e ESTRATEGIA_LEADS.md. Não publicar dados de prospecção nem automatizar mensagens. Validar leiaute real e termos antes de usar fontes externas.

Prioridade atual: comparação de custo efetivo (docs/PRODUTO.md); rede de fornecedores é suporte. Seguir docs/ROADMAP.md, docs/TESTES.md e docs/SEGURANCA.md. Antes de ampliar escopo, validar oferta real e executar testes. Não publicar dados de demo como reais. Carga e pentest só em local/staging autorizado. Não declarar testes aprovados sem execução.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.

